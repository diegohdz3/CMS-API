import fs from 'node:fs';
import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import type { Duplex } from 'node:stream';
import { IdempotencyStore, TTL_1_HOUR_MS, TTL_24_HOURS_MS } from './db/idempotency.ts';
import { DocumentService } from './domain/document-service.ts';
import { TemplateService } from './domain/template-service.ts';
import { AnalyticsNeighborService } from './neighbors/analytics-service.ts';
import { RealtimePreviewRenderer } from './neighbors/preview-server.ts';
import { StaticCompilationPipeline } from './neighbors/static-pipeline.ts';
import { ApiError } from './utils/errors.ts';
import { generateUUIDv7 } from './utils/uuidv7.ts';
import { handleLivePreviewUpgrade } from './ws/live-preview-ws.ts';

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw ApiError.badRequest('El cuerpo de la petición debe ser un objeto JSON.');
    }
    return parsed as Record<string, unknown>;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw ApiError.badRequest('JSON malformado en el cuerpo de la petición.');
  }
}

function sendJson(
  res: ServerResponse,
  statusCode: number,
  body: unknown,
  extraHeaders?: Record<string, string>
): void {
  if (res.writableEnded) return;
  const headers: Record<string, string> = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Idempotency-Key, Authorization, X-Service-Key',
    'Access-Control-Allow-Private-Network': 'true',
    ...(extraHeaders ?? {}),
  };

  if (statusCode === 204) {
    res.writeHead(204, headers);
    res.end();
    return;
  }

  const payload = JSON.stringify(body);
  headers['Content-Type'] = 'application/json; charset=utf-8';
  headers['Content-Length'] = String(Buffer.byteLength(payload));
  res.writeHead(statusCode, headers);
  res.end(payload);
}

export function createCmsServer(db: DatabaseSync, options?: { snapshotsDir?: string }): http.Server {
  const templateService = new TemplateService(db);
  const documentService = new DocumentService(db, options?.snapshotsDir);
  const idempotencyStore = new IdempotencyStore(db);
  const publicDir = path.resolve(import.meta.dirname, '../public');

  const server = http.createServer(async (req: IncomingMessage, res: ServerResponse) => {
    const method = (req.method || 'GET').toUpperCase();
    const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = parsedUrl.pathname.replace(/\/+$/, '') || '/';
    const query = Object.fromEntries(parsedUrl.searchParams.entries());

    // CORS Preflight
    if (method === 'OPTIONS') {
      sendJson(res, 204, null);
      return;
    }

    // Timeout operativo: 15s para métricas analíticas (#14), 10s para el resto
    const isMetricsRoute = pathname.endsWith('/metrics');
    const timeoutMs = isMetricsRoute ? 15_000 : 10_000;
    req.setTimeout(timeoutMs);
    res.setTimeout(timeoutMs, () => {
      if (!res.writableEnded) {
        sendJson(res, 504, {
          error: 'GATEWAY_TIMEOUT',
          message: `La operación excedió el tiempo límite de ${timeoutMs / 1000}s.`,
        });
      }
    });

    const idempotencyKey =
      typeof req.headers['idempotency-key'] === 'string'
        ? req.headers['idempotency-key']
        : undefined;

    try {
      // =========================================================================
      // SERVIR CONSOLA DE ADMINISTRACIÓN WEB (Frontend del CMS)
      // =========================================================================
      if (method === 'GET' && !pathname.startsWith('/api/')) {
        const fileMap: Record<string, { file: string; mime: string }> = {
          '/': { file: 'index.html', mime: 'text/html; charset=utf-8' },
          '/admin': { file: 'index.html', mime: 'text/html; charset=utf-8' },
          '/admin/index.html': { file: 'index.html', mime: 'text/html; charset=utf-8' },
          '/index.html': { file: 'index.html', mime: 'text/html; charset=utf-8' },
          '/styles.css': { file: 'styles.css', mime: 'text/css; charset=utf-8' },
          '/admin/styles.css': { file: 'styles.css', mime: 'text/css; charset=utf-8' },
          '/app.js': { file: 'app.js', mime: 'application/javascript; charset=utf-8' },
          '/admin/app.js': { file: 'app.js', mime: 'application/javascript; charset=utf-8' },
        };

        const target = fileMap[pathname];
        if (target) {
          const fullPath = path.join(publicDir, target.file);
          if (fs.existsSync(fullPath)) {
            const content = fs.readFileSync(fullPath);
            res.writeHead(200, {
              'Content-Type': target.mime,
              'Content-Length': content.length,
              'Cache-Control': 'no-store',
            });
            res.end(content);
            return;
          }
        }

        if (pathname.startsWith('/uploads/')) {
          const safeName = path.basename(decodeURIComponent(pathname.slice('/uploads/'.length)));
          const uploadsDir = process.env.CMS_UPLOADS_DIR || path.join(publicDir, 'uploads');
          const fullPath = path.join(uploadsDir, safeName);
          if (safeName && fs.existsSync(fullPath)) {
            const ext = path.extname(safeName).toLowerCase();
            const mimeMap: Record<string, string> = {
              '.png': 'image/png',
              '.jpg': 'image/jpeg',
              '.jpeg': 'image/jpeg',
              '.webp': 'image/webp',
              '.gif': 'image/gif',
              '.svg': 'image/svg+xml',
            };
            const content = fs.readFileSync(fullPath);
            res.writeHead(200, {
              'Content-Type': mimeMap[ext] || 'application/octet-stream',
              'Content-Length': content.length,
              'Cache-Control': 'public, max-age=3600',
            });
            res.end(content);
            return;
          }
        }
      }

      // Uploads Gallery API (Imágenes del CMS)
      if (pathname === '/api/v1/uploads') {
        const uploadsDir = process.env.CMS_UPLOADS_DIR || path.join(publicDir, 'uploads');
        fs.mkdirSync(uploadsDir, { recursive: true });

        if (method === 'GET') {
          const files = fs
            .readdirSync(uploadsDir)
            .filter((f) => /\.(png|jpe?g|webp|gif|svg)$/i.test(f))
            .map((name) => {
              const stat = fs.statSync(path.join(uploadsDir, name));
              return {
                name,
                url: `/uploads/${encodeURIComponent(name)}`,
                size: stat.size,
                updated_at: stat.mtime.toISOString(),
              };
            })
            .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
          sendJson(res, 200, { items: files });
          return;
        }

        if (method === 'POST') {
          const body = await readJsonBody(req);
          const rawName = typeof body.filename === 'string' ? body.filename : 'imagen.png';
          const dataUrl = typeof body.data_url === 'string' ? body.data_url : '';
          const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,([A-Za-z0-9+/=]+)$/i);
          if (!match) {
            throw ApiError.unprocessable('El archivo debe ser una imagen PNG, JPG, WEBP, GIF o SVG válida.');
          }
          const extMap: Record<string, string> = {
            png: '.png',
            jpeg: '.jpg',
            jpg: '.jpg',
            webp: '.webp',
            gif: '.gif',
            'svg+xml': '.svg',
          };
          const ext = extMap[match[1].toLowerCase()] || '.png';
          const base = path
            .basename(rawName, path.extname(rawName))
            .toLowerCase()
            .replace(/[^a-z0-9-_]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 48) || 'imagen';
          const finalName = `${base}-${Date.now().toString(36)}${ext}`;
          const buffer = Buffer.from(match[2], 'base64');
          if (buffer.byteLength > 5 * 1024 * 1024) {
            throw ApiError.unprocessable('La imagen supera el límite de 5 MB.');
          }
          fs.writeFileSync(path.join(uploadsDir, finalName), buffer);
          sendJson(res, 201, {
            name: finalName,
            url: `/uploads/${encodeURIComponent(finalName)}`,
            size: buffer.byteLength,
          });
          return;
        }
      }

      const uploadDeleteMatch = pathname.match(/^\/api\/v1\/uploads\/([^/]+)$/);
      if (method === 'DELETE' && uploadDeleteMatch) {
        const safeName = path.basename(decodeURIComponent(uploadDeleteMatch[1]));
        const uploadsDir = process.env.CMS_UPLOADS_DIR || path.join(publicDir, 'uploads');
        const targetFile = path.join(uploadsDir, safeName);
        if (fs.existsSync(targetFile)) {
          fs.unlinkSync(targetFile);
        }
        sendJson(res, 204, null);
        return;
      }

      // Health & Architecture Manifest endpoint
      if (method === 'GET' && pathname === '/api/v1/health') {
        sendJson(res, 200, {
          service: 'cms-core-api',
          status: 'UP',
          timestamp: new Date().toISOString(),
          limits: {
            serves_public_views: false,
            runs_internal_ssg_engine: false,
            stores_local_analytics: false,
          },
        });
        return;
      }

      // Pipeline Jobs history for Admin Console
      if (method === 'GET' && pathname === '/api/v1/pipeline-jobs') {
        sendJson(res, 200, {
          items: documentService.pipeline.listJobs(30),
        });
        return;
      }

      // Neighbor Ecosystem Health & Endpoints (metrics-collector-retriever :8000 & static_pages_generator :8001)
      if (method === 'GET' && pathname === '/api/v1/neighbors/status') {
        const [metricsHealth, staticHealth] = await Promise.all([
          AnalyticsNeighborService.checkHealth(),
          StaticCompilationPipeline.checkHealth(),
        ]);
        sendJson(res, 200, {
          cms_core_api: { status: 'UP', port: 4000 },
          metrics_collector: metricsHealth,
          static_pages_generator: staticHealth,
          frontends: {
            landing_cv: 'http://localhost:4321',
            dev_blog: 'http://localhost:4322',
          },
        });
        return;
      }

      // Real-Time Telemetry Collection & Live Overview (Landing Page + Dev Blog)
      if (method === 'POST' && (pathname === '/api/v1/telemetry/collect' || pathname === '/v1/collect')) {
        const body = await readJsonBody(req);
        const forwarded = req.headers['x-forwarded-for'];
        const clientIp =
          typeof forwarded === 'string'
            ? forwarded.split(',')[0].trim()
            : req.socket.remoteAddress || 'unknown';
        const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : '';
        const recorded = AnalyticsNeighborService.recordEvent(db, {
          event_id: typeof body.event_id === 'string' ? body.event_id : undefined,
          site_slug: String(body.site_slug || body.site || 'diego-dev-blog'),
          document_id: typeof body.document_id === 'string' ? body.document_id : undefined,
          doc_slug: typeof body.doc_slug === 'string' ? body.doc_slug : undefined,
          page_path: String(body.page_path || body.path || '/'),
          dwell_sec: Number(body.dwell_sec || 0),
          referrer: typeof body.referrer === 'string' ? body.referrer : undefined,
          client_ip: clientIp,
          user_agent: userAgent,
        });
        sendJson(res, 202, recorded);
        return;
      }

      if (method === 'GET' && pathname === '/api/v1/telemetry/realtime') {
        const overview = AnalyticsNeighborService.getRealtimeOverview(db);
        sendJson(res, 200, overview, { 'Cache-Control': 'no-store' });
        return;
      }

      // GraphQL Passthrough to metrics-collector-retriever (:8000/v1/query)
      if (method === 'POST' && pathname === '/api/v1/analytics/graphql') {
        const body = await readJsonBody(req);
        const gqlQuery = typeof body.query === 'string' ? body.query : '{ sites { slug completeness freshness_sec } }';
        const variables =
          body.variables && typeof body.variables === 'object'
            ? (body.variables as Record<string, unknown>)
            : undefined;
        const result = await AnalyticsNeighborService.queryGraphQL(gqlQuery, variables);
        sendJson(res, 200, result);
        return;
      }

      // =========================================================================
      // Static Pages Generator Worker Routes (static_pages_generator :8001 catalog)
      // =========================================================================
      const buildIdMatch = pathname.match(/^\/api\/v1\/builds\/([^/]+)$/);
      if (method === 'GET' && buildIdMatch) {
        const buildId = decodeURIComponent(buildIdMatch[1]);
        const buildStatus = documentService.pipeline.getBuildStatus(buildId);
        sendJson(res, 200, buildStatus);
        return;
      }

      const pageIdMatch = pathname.match(/^\/api\/v1\/pages\/([^/]+)$/);
      if (method === 'GET' && pageIdMatch) {
        const docId = decodeURIComponent(pageIdMatch[1]);
        const doc = documentService.getById(docId);
        const info = await documentService.pipeline.getArtifactInfo(doc);
        sendJson(res, 200, info);
        return;
      }

      const pageActionMatch = pathname.match(/^\/api\/v1\/pages\/([^/]+)\/([^/]+)$/);
      if (pageActionMatch) {
        const docId = decodeURIComponent(pageActionMatch[1]);
        const pageAction = pageActionMatch[2];
        const doc = documentService.getById(docId);

        if (method === 'GET' && pageAction === 'content') {
          const artifact = await documentService.pipeline.getArtifactContent(doc);
          res.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
            'X-Artifact-SHA256': artifact.sha256,
            'X-Auto-Recovered': String(artifact.auto_recovered),
          });
          res.end(artifact.html);
          return;
        }

        if (method === 'GET' && pageAction === 'verify') {
          const autoRepair = query.auto_repair !== 'false';
          const verification = await documentService.pipeline.verifyArtifactIntegrity(doc, autoRepair);
          sendJson(res, 200, verification);
          return;
        }

        if (method === 'POST' && pageAction === 'rebuild') {
          const rebuilt = await documentService.pipeline.rebuildArtifact(doc);
          sendJson(res, 200, rebuilt);
          return;
        }
      }

      // =========================================================================
      // 1. Creación de Plantilla: POST /api/v1/templates (Idempotency-Key 24h)
      // =========================================================================
      if (method === 'POST' && pathname === '/api/v1/templates') {
        const body = await readJsonBody(req);
        const scope = 'POST:/api/v1/templates';
        const cached = idempotencyStore.check(idempotencyKey, scope, body);
        if (cached) {
          sendJson(res, cached.status_code, cached.response_body, { 'X-Idempotent-Replay': 'true' });
          return;
        }

        const created = templateService.createTemplate(body);
        const responsePayload = {
          template_id: created.template_id,
          name: created.name,
          target_type: created.target_type,
          is_default: created.is_default,
          allow_published_edit: created.allow_published_edit,
          metadata_contract: created.metadata_contract,
          layout_structure: created.layout_structure,
          created_at: created.created_at,
        };
        idempotencyStore.save(idempotencyKey, scope, body, 201, responsePayload, TTL_24_HOURS_MS);
        sendJson(res, 201, responsePayload);
        return;
      }

      // =========================================================================
      // 2. Consulta y Listado de Plantillas: GET /api/v1/templates
      // =========================================================================
      if (method === 'GET' && pathname === '/api/v1/templates') {
        const result = templateService.listTemplates({
          target_type: query.target_type,
          cursor: query.cursor,
          limit: query.limit,
        });
        sendJson(res, 200, result);
        return;
      }

      // Match /api/v1/templates/{template_id}
      const templateIdMatch = pathname.match(/^\/api\/v1\/templates\/([^/]+)$/);
      if (templateIdMatch) {
        const templateId = decodeURIComponent(templateIdMatch[1]);

        if (method === 'GET') {
          const tpl = templateService.getById(templateId);
          sendJson(res, 200, tpl);
          return;
        }

        // =======================================================================
        // 3. Actualización de Plantilla: PUT /api/v1/templates/{template_id}
        // =======================================================================
        if (method === 'PUT') {
          const body = await readJsonBody(req);
          const updated = templateService.updateTemplate(templateId, body);
          sendJson(res, 200, {
            template_id: updated.template_id,
            name: updated.name,
            target_type: updated.target_type,
            is_default: updated.is_default,
            allow_published_edit: updated.allow_published_edit,
            metadata_contract: updated.metadata_contract,
            layout_structure: updated.layout_structure,
          });
          return;
        }

        // =======================================================================
        // 4. Eliminación de Plantilla con Reasignación Híbrida:
        //    DELETE /api/v1/templates/{template_id}
        // =======================================================================
        if (method === 'DELETE') {
          const body = await readJsonBody(req);
          const fallbackId =
            typeof body.fallback_template_id === 'string'
              ? body.fallback_template_id
              : query.fallback_template_id;
          const deleted = templateService.deleteTemplate(templateId, fallbackId);
          sendJson(res, 200, deleted);
          return;
        }
      }

      // =========================================================================
      // 5. Creación de Documento en Borrador: POST /api/v1/documents (Idempotency 24h)
      // =========================================================================
      if (method === 'POST' && pathname === '/api/v1/documents') {
        const body = await readJsonBody(req);
        const scope = 'POST:/api/v1/documents';
        const cached = idempotencyStore.check(idempotencyKey, scope, body);
        if (cached) {
          sendJson(res, cached.status_code, cached.response_body, { 'X-Idempotent-Replay': 'true' });
          return;
        }

        const created = documentService.createDocument(body);
        idempotencyStore.save(idempotencyKey, scope, body, 201, created, TTL_24_HOURS_MS);
        sendJson(res, 201, created);
        return;
      }

      // Listado de Documentos para la Consola de Administración: GET /api/v1/documents
      if (method === 'GET' && pathname === '/api/v1/documents') {
        const result = documentService.listDocuments({
          content_type: query.content_type,
          status: query.status,
          cursor: query.cursor,
          limit: query.limit,
        });
        sendJson(res, 200, result);
        return;
      }

      // Match /api/v1/documents/{document_id}
      const docIdMatch = pathname.match(/^\/api\/v1\/documents\/([^/]+)$/);
      if (docIdMatch) {
        const documentId = decodeURIComponent(docIdMatch[1]);

        // =======================================================================
        // 6. Obtención de Documento Individual: GET /api/v1/documents/{document_id}
        // =======================================================================
        if (method === 'GET') {
          const doc = documentService.getById(documentId);
          sendJson(res, 200, doc);
          return;
        }

        // =======================================================================
        // 7. Edición de Lienzo y Metadatos: PUT /api/v1/documents/{document_id}
        // =======================================================================
        if (method === 'PUT') {
          const body = await readJsonBody(req);
          const slowMs = Number(query.simulate_slow_pipeline_ms || body.simulate_slow_pipeline_ms || 0);
          const updated = documentService.updateDocument(documentId, body, {
            simulateSlowPipelineMs: slowMs,
          });
          sendJson(res, updated.statusCode, updated.body);
          return;
        }

        // =======================================================================
        // 13. Eliminación Física de Borrador: DELETE /api/v1/documents/{document_id}
        // =======================================================================
        if (method === 'DELETE') {
          documentService.deleteDraftDocument(documentId);
          sendJson(res, 204, null);
          return;
        }
      }

      // Match /api/v1/documents/{document_id}/{action}
      const docActionMatch = pathname.match(/^\/api\/v1\/documents\/([^/]+)\/([^/]+)$/);
      if (docActionMatch) {
        const documentId = decodeURIComponent(docActionMatch[1]);
        const action = docActionMatch[2];

        // =======================================================================
        // 8. Canal Único de Edición y Previsualización en Tiempo Real:
        //    GET /api/v1/documents/{document_id}/live-preview
        //    (Si se invoca por HTTP GET estándar sin Upgrade WebSocket, valida 404/409
        //     y entrega la instantánea de previsualización inicial)
        // =======================================================================
        if (method === 'GET' && action === 'live-preview') {
          const doc = documentService.validateForLivePreview(documentId);
          const preview = RealtimePreviewRenderer.renderDocumentPreview(generateUUIDv7(), doc);
          sendJson(res, 200, preview);
          return;
        }

        // =======================================================================
        // 9. Solicitud de Auditoría al Agente Experto:
        //    POST /api/v1/documents/{document_id}/submit-review (Idempotency 1h)
        // =======================================================================
        if (method === 'POST' && action === 'submit-review') {
          const body = await readJsonBody(req);
          const scope = `POST:/api/v1/documents/${documentId}/submit-review`;
          const cached = idempotencyStore.check(idempotencyKey, scope, body);
          if (cached) {
            sendJson(res, cached.status_code, cached.response_body, { 'X-Idempotent-Replay': 'true' });
            return;
          }

          const simulateColdStart =
            query.simulate_cold_start === 'true' || Boolean(body.simulate_cold_start);
          const result = documentService.submitForReview(documentId, {
            simulateColdStartAsync: simulateColdStart,
          });
          idempotencyStore.save(
            idempotencyKey,
            scope,
            body,
            result.statusCode,
            result.body,
            TTL_1_HOUR_MS
          );
          sendJson(res, result.statusCode, result.body);
          return;
        }

        // =======================================================================
        // 10. Recepción de Dictamen del Agente Experto (Callback):
        //     POST /api/v1/documents/{document_id}/review-report (Idempotency 24h)
        // =======================================================================
        if (method === 'POST' && action === 'review-report') {
          const body = await readJsonBody(req);
          const scope = `POST:/api/v1/documents/${documentId}/review-report`;
          const cached = idempotencyStore.check(idempotencyKey, scope, body);
          if (cached) {
            sendJson(res, cached.status_code, cached.response_body, { 'X-Idempotent-Replay': 'true' });
            return;
          }

          const reportResult = documentService.receiveReviewReport(documentId, body);
          idempotencyStore.save(idempotencyKey, scope, body, 200, reportResult, TTL_24_HOURS_MS);
          sendJson(res, 200, reportResult);
          return;
        }

        // =======================================================================
        // 11. Publicación de Documento y Disparo a Pipeline Estático:
        //     POST /api/v1/documents/{document_id}/publish (Idempotency 24h)
        // =======================================================================
        if (method === 'POST' && action === 'publish') {
          const body = await readJsonBody(req);
          const scope = `POST:/api/v1/documents/${documentId}/publish`;
          const cached = idempotencyStore.check(idempotencyKey, scope, body);
          if (cached) {
            sendJson(res, cached.status_code, cached.response_body, { 'X-Idempotent-Replay': 'true' });
            return;
          }

          const slowMs = Number(query.simulate_slow_pipeline_ms || body.simulate_slow_pipeline_ms || 0);
          const published = documentService.publishDocument(documentId, body, {
            simulateSlowPipelineMs: slowMs,
          });
          idempotencyStore.save(
            idempotencyKey,
            scope,
            body,
            published.statusCode,
            published.body,
            TTL_24_HOURS_MS
          );
          sendJson(res, published.statusCode, published.body);
          return;
        }

        // =======================================================================
        // 12. Archivado Definitivo de Publicación:
        //     POST /api/v1/documents/{document_id}/archive (Idempotency 24h)
        // =======================================================================
        if (method === 'POST' && action === 'archive') {
          const body = await readJsonBody(req);
          const scope = `POST:/api/v1/documents/${documentId}/archive`;
          const cached = idempotencyStore.check(idempotencyKey, scope, body);
          if (cached) {
            sendJson(res, cached.status_code, cached.response_body, { 'X-Idempotent-Replay': 'true' });
            return;
          }

          const archived = documentService.archiveDocument(documentId);
          idempotencyStore.save(idempotencyKey, scope, body, 200, archived, TTL_24_HOURS_MS);
          sendJson(res, 200, archived);
          return;
        }

        // =======================================================================
        // 14. Pasamanos en Tiempo Real de Métricas Analíticas:
        //     GET /api/v1/documents/{document_id}/metrics (Timeout 15s)
        // =======================================================================
        if (method === 'GET' && action === 'metrics') {
          const metrics = await documentService.getDocumentMetricsAsync(documentId, {
            date_from: query.date_from,
            date_to: query.date_to,
            simulate_timeout: query.simulate_timeout,
          });
          sendJson(res, 200, metrics);
          return;
        }
      }

      sendJson(res, 404, {
        error: 'ROUTE_NOT_FOUND',
        message: `Ruta no encontrada: ${method} ${pathname}`,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        sendJson(res, err.statusCode, {
          error: err.errorCode,
          message: err.message,
          ...(err.details ? { details: err.details } : {}),
        });
        return;
      }

      console.error('[cms-core-api] Unhandled error:', err);
      sendJson(res, 500, {
        error: 'INTERNAL_SERVER_ERROR',
        message: err instanceof Error ? err.message : 'Error interno del servidor.',
      });
    }
  });

  // ===========================================================================
  // 8. Upgrade a WebSocket Bidireccional (101 Switching Protocols):
  //    GET /api/v1/documents/{document_id}/live-preview
  // ===========================================================================
  server.on('upgrade', (req: IncomingMessage, socket: Duplex) => {
    const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = parsedUrl.pathname.replace(/\/+$/, '');
    const match = pathname.match(/^\/api\/v1\/documents\/([^/]+)\/live-preview$/);

    if (!match) {
      socket.write('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }

    const documentId = decodeURIComponent(match[1]);
    handleLivePreviewUpgrade(req, socket, documentId, documentService);
  });

  return server;
}
