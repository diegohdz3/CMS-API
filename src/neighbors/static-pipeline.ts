import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import type { Document } from '../domain/types.ts';
import { ApiError } from '../utils/errors.ts';
import { RealtimePreviewRenderer } from './preview-server.ts';
import { generateUUIDv7 } from '../utils/uuidv7.ts';

export const STATIC_GENERATOR_URL =
  process.env.STATIC_GENERATOR_URL ||
  process.env.STATIC_WORKER_URL ||
  'http://127.0.0.1:8001';

export interface PipelineDispatchResult {
  job_id: string;
  build_id: string;
  accepted_async: boolean;
  snapshot_path: string;
  artifact_path: string;
  sha256_checksum: string;
  worker_url: string;
  triggered_at: string;
}

/**
 * Vecino Prioridad 2: Static Pages Generator (static_pages_generator, Puerto 8001)
 * Worker autónomo de compilación estática y repositorio de entrega de artefactos web:
 * - POST /api/v1/pages (Recibe instantánea inmutable -> 201 Created sincrónico o 202 Accepted asíncrono)
 * - GET /api/v1/pages/{id} (Estado del artefacto, checksum SHA-256, URL de salida)
 * - GET /api/v1/pages/{id}/content (Sirve HTML compilado con auto-recuperación transparente desde snapshot)
 * - GET /api/v1/pages/{id}/verify?auto_repair=true (Valida integridad criptográfica SHA-256 en disco)
 * - POST /api/v1/pages/{id}/rebuild (Fuerza recompilación limpia desde la instantánea inmutable)
 * - GET /api/v1/builds/{id} (Consulta progreso PENDING, PROCESSING, COMPLETED, FAILED)
 */
export class StaticCompilationPipeline {
  db: DatabaseSync;
  snapshotsDir: string;
  artifactsDir: string;

  constructor(db: DatabaseSync, snapshotsDir?: string) {
    this.db = db;
    this.snapshotsDir =
      snapshotsDir ||
      process.env.CMS_SNAPSHOTS_DIR ||
      path.resolve(import.meta.dirname, '../../snapshots');
    this.artifactsDir = path.join(this.snapshotsDir, 'artifacts');
  }

  private ensureDirs(): void {
    if (!fs.existsSync(this.snapshotsDir)) {
      fs.mkdirSync(this.snapshotsDir, { recursive: true });
    }
    if (!fs.existsSync(this.artifactsDir)) {
      fs.mkdirSync(this.artifactsDir, { recursive: true });
    }
  }

  private computeSha256(content: string): string {
    return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
  }

  private compileArtifactHtml(doc: Document): string {
    const rendered = RealtimePreviewRenderer.renderDocumentPreview(generateUUIDv7(), doc);
    return `<!doctype html>
<html lang="en" data-document-id="${doc.document_id}" data-slug="${doc.slug}" data-content-type="${doc.content_type}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${doc.title}</title>
  <meta name="generator" content="static_pages_generator + cms-core-api" />
</head>
<body style="margin:0;background:#08080c;color:#ececec;font-family:'JetBrains Mono',monospace;padding:32px;">
  ${rendered.rendered_preview_payload.html}
</body>
</html>`;
  }

  dispatchCompilation(
    doc: Document,
    triggerReason: 'INITIAL_PUBLISH' | 'PUBLISHED_MUTATION' | 'MANUAL_REBUILD',
    simulateSlowPipelineMs: number = 0
  ): PipelineDispatchResult {
    this.ensureDirs();

    const jobId = generateUUIDv7();
    const triggeredAt = new Date().toISOString();
    const safeSlug = doc.slug.replace(/[^a-z0-9-_]/gi, '_');
    const snapshotPath = path.join(this.snapshotsDir, `${safeSlug}.snapshot.json`);
    const artifactPath = path.join(this.artifactsDir, `${doc.document_id}.html`);

    const acceptedAsync = simulateSlowPipelineMs > 10000;

    // 1. Compile HTML artifact and compute SHA-256 cryptographic checksum
    const compiledHtml = this.compileArtifactHtml(doc);
    const sha256Checksum = this.computeSha256(compiledHtml);
    fs.writeFileSync(artifactPath, compiledHtml, 'utf-8');

    // 2. Write immutable snapshot JSON with SHA-256 integrity metadata
    const snapshotPayload = {
      job_id: jobId,
      build_id: jobId,
      trigger_reason: triggerReason,
      exported_at: triggeredAt,
      sha256_checksum: sha256Checksum,
      artifact_path: artifactPath,
      worker_url: STATIC_GENERATOR_URL,
      document: {
        document_id: doc.document_id,
        slug: doc.slug,
        title: doc.title,
        content_type: doc.content_type,
        status: doc.status,
        template_id: doc.template_id,
        frozen_template: doc.frozen_template,
        metadata_values: doc.metadata_values,
        canvas_blocks: doc.canvas_blocks,
        published_at: doc.published_at,
        updated_at: doc.updated_at,
      },
    };

    fs.writeFileSync(snapshotPath, JSON.stringify(snapshotPayload, null, 2), 'utf-8');

    // Sincronizar también snapshots publicados del Dev Blog dentro de dev-blog/cms/snapshots si existe
    if (doc.content_type === 'DEV_BLOG' && doc.status === 'PUBLICADO') {
      const devBlogSnapDir = path.resolve(this.snapshotsDir, '../../dev-blog/cms/snapshots');
      if (fs.existsSync(devBlogSnapDir)) {
        fs.writeFileSync(path.join(devBlogSnapDir, `${safeSlug}.snapshot.json`), JSON.stringify(snapshotPayload, null, 2), 'utf-8');
      }
    }

    this.updateManifest();

    const initialStatus = acceptedAsync ? 'PROCESSING_BACKGROUND' : 'COMPLETED';

    this.db
      .prepare(
        `INSERT INTO pipeline_jobs (job_id, document_id, slug, trigger_reason, status, snapshot_path, triggered_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        jobId,
        doc.document_id,
        doc.slug,
        triggerReason,
        initialStatus,
        snapshotPath,
        triggeredAt
      );

    // 3. Fire-and-forget dispatch to external Python `static_pages_generator` (:8001/api/v1/pages) if running
    void this.forwardToStaticGeneratorWorker(snapshotPayload);

    return {
      job_id: jobId,
      build_id: jobId,
      accepted_async: acceptedAsync,
      snapshot_path: snapshotPath,
      artifact_path: artifactPath,
      sha256_checksum: sha256Checksum,
      worker_url: STATIC_GENERATOR_URL,
      triggered_at: triggeredAt,
    };
  }

  private async forwardToStaticGeneratorWorker(snapshotPayload: Record<string, unknown>): Promise<void> {
    try {
      const doc = snapshotPayload.document as Record<string, unknown>;
      await fetch(`${STATIC_GENERATOR_URL}/api/v1/pages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: doc.document_id,
          document_id: doc.document_id,
          slug: doc.slug,
          title: doc.title,
          content_type: doc.content_type,
          engine: 'astro',
          frozen_template: doc.frozen_template,
          metadata_values: doc.metadata_values,
          canvas_blocks: doc.canvas_blocks,
        }),
        signal: AbortSignal.timeout(4000),
      });
    } catch {
      // Non-fatal when local Python worker on :8001 is not running
    }
  }

  /**
   * GET /api/v1/pages/{id} — Retorna estado del artefacto, checksum SHA-256, URL de salida y metadata
   */
  async getArtifactInfo(doc: Document): Promise<Record<string, unknown>> {
    this.ensureDirs();
    const safeSlug = doc.slug.replace(/[^a-z0-9-_]/gi, '_');
    const snapshotPath = path.join(this.snapshotsDir, `${safeSlug}.snapshot.json`);
    const artifactPath = path.join(this.artifactsDir, `${doc.document_id}.html`);

    // Try remote :8001 first
    try {
      const res = await fetch(`${STATIC_GENERATOR_URL}/api/v1/pages/${encodeURIComponent(doc.document_id)}`, {
        method: 'GET',
        signal: AbortSignal.timeout(1500),
      });
      if (res.ok) {
        const remote = (await res.json()) as Record<string, unknown>;
        return { ...remote, provider: 'static_pages_generator (:8001 live)' };
      }
    } catch {
      // Fallback to local artifact store
    }

    if (!fs.existsSync(artifactPath)) {
      if (doc.status === 'PUBLICADO' || doc.status === 'ARCHIVADO') {
        this.dispatchCompilation(doc, 'MANUAL_REBUILD');
      } else {
        throw ApiError.notFound(`El documento "${doc.document_id}" aún no tiene un artefacto compilado.`);
      }
    }

    const html = fs.readFileSync(artifactPath, 'utf-8');
    const sha256 = this.computeSha256(html);

    return {
      id: doc.document_id,
      document_id: doc.document_id,
      slug: doc.slug,
      status: 'COMPLETED',
      engine: 'astro',
      sha256_checksum: sha256,
      snapshot_exists: fs.existsSync(snapshotPath),
      artifact_exists: fs.existsSync(artifactPath),
      content_url: `/api/v1/pages/${doc.document_id}/content`,
      verify_url: `/api/v1/pages/${doc.document_id}/verify`,
      rebuild_url: `/api/v1/pages/${doc.document_id}/rebuild`,
      provider: 'cms-local-artifact-store (compatible con :8001)',
      updated_at: doc.updated_at,
    };
  }

  /**
   * GET /api/v1/pages/{id}/content — Sirve el HTML compilado.
   * Si el archivo físico falta en disco, ejecuta auto-recuperación transparente desde el snapshot.
   */
  async getArtifactContent(doc: Document): Promise<{ html: string; auto_recovered: boolean; sha256: string }> {
    this.ensureDirs();

    try {
      const res = await fetch(`${STATIC_GENERATOR_URL}/api/v1/pages/${encodeURIComponent(doc.document_id)}/content`, {
        method: 'GET',
        signal: AbortSignal.timeout(1500),
      });
      if (res.ok) {
        const html = await res.text();
        return {
          html,
          auto_recovered: false,
          sha256: this.computeSha256(html),
        };
      }
    } catch {
      // Fallback to local artifact with transparent auto-recovery
    }

    const artifactPath = path.join(this.artifactsDir, `${doc.document_id}.html`);
    let autoRecovered = false;
    if (!fs.existsSync(artifactPath)) {
      this.dispatchCompilation(doc, 'MANUAL_REBUILD');
      autoRecovered = true;
    }

    const html = fs.readFileSync(artifactPath, 'utf-8');
    return {
      html,
      auto_recovered: autoRecovered,
      sha256: this.computeSha256(html),
    };
  }

  /**
   * GET /api/v1/pages/{id}/verify?auto_repair=true — Valida integridad criptográfica SHA-256
   */
  async verifyArtifactIntegrity(
    doc: Document,
    autoRepair = true
  ): Promise<{
    document_id: string;
    slug: string;
    valid: boolean;
    repaired: boolean;
    expected_sha256: string;
    actual_sha256: string | null;
    verified_at: string;
    provider: string;
  }> {
    this.ensureDirs();

    try {
      const res = await fetch(
        `${STATIC_GENERATOR_URL}/api/v1/pages/${encodeURIComponent(doc.document_id)}/verify?auto_repair=${autoRepair}`,
        { method: 'GET', signal: AbortSignal.timeout(1500) }
      );
      if (res.ok) {
        const remote = (await res.json()) as Record<string, unknown>;
        return {
          document_id: doc.document_id,
          slug: doc.slug,
          valid: Boolean(remote.valid ?? true),
          repaired: Boolean(remote.repaired ?? false),
          expected_sha256: String(remote.expected_sha256 || remote.sha256 || ''),
          actual_sha256: String(remote.actual_sha256 || remote.sha256 || ''),
          verified_at: new Date().toISOString(),
          provider: 'static_pages_generator (:8001 live)',
        };
      }
    } catch {
      // Local SHA-256 verification & auto-repair
    }

    const safeSlug = doc.slug.replace(/[^a-z0-9-_]/gi, '_');
    const snapshotPath = path.join(this.snapshotsDir, `${safeSlug}.snapshot.json`);
    const artifactPath = path.join(this.artifactsDir, `${doc.document_id}.html`);

    let expectedSha256 = '';
    if (fs.existsSync(snapshotPath)) {
      try {
        const snap = JSON.parse(fs.readFileSync(snapshotPath, 'utf-8')) as { sha256_checksum?: string };
        expectedSha256 = snap.sha256_checksum || '';
      } catch {
        expectedSha256 = '';
      }
    }

    let actualSha256: string | null = null;
    if (fs.existsSync(artifactPath)) {
      actualSha256 = this.computeSha256(fs.readFileSync(artifactPath, 'utf-8'));
    }

    const isValid = Boolean(expectedSha256 && actualSha256 && expectedSha256 === actualSha256);
    let repaired = false;

    if (!isValid && autoRepair) {
      const rebuilt = this.dispatchCompilation(doc, 'MANUAL_REBUILD');
      expectedSha256 = rebuilt.sha256_checksum;
      actualSha256 = rebuilt.sha256_checksum;
      repaired = true;
    }

    return {
      document_id: doc.document_id,
      slug: doc.slug,
      valid: isValid || repaired,
      repaired,
      expected_sha256: expectedSha256,
      actual_sha256: actualSha256,
      verified_at: new Date().toISOString(),
      provider: 'cms-local-sha256-verifier (compatible con :8001)',
    };
  }

  /**
   * POST /api/v1/pages/{id}/rebuild — Fuerza recompilación limpia desde el snapshot
   */
  async rebuildArtifact(doc: Document): Promise<PipelineDispatchResult> {
    try {
      await fetch(`${STATIC_GENERATOR_URL}/api/v1/pages/${encodeURIComponent(doc.document_id)}/rebuild`, {
        method: 'POST',
        signal: AbortSignal.timeout(2000),
      });
    } catch {
      // Continue with local rebuild as well
    }
    return this.dispatchCompilation(doc, 'MANUAL_REBUILD');
  }

  /**
   * GET /api/v1/builds/{id} — Consulta progreso de un trabajo de compilación
   */
  getBuildStatus(buildId: string): Record<string, unknown> {
    const row = this.db
      .prepare('SELECT * FROM pipeline_jobs WHERE job_id = ?')
      .get(buildId) as Record<string, unknown> | undefined;
    if (!row) {
      throw ApiError.notFound(`No se encontró el trabajo de compilación "${buildId}".`);
    }
    return {
      build_id: row.job_id,
      document_id: row.document_id,
      slug: row.slug,
      trigger_reason: row.trigger_reason,
      status: row.status === 'PROCESSING_BACKGROUND' ? 'PROCESSING' : row.status,
      snapshot_path: row.snapshot_path,
      triggered_at: row.triggered_at,
    };
  }

  /**
   * Verifica salud de `static_pages_generator` en `GET :8001/health`
   */
  static async checkHealth(): Promise<{
    service: string;
    url: string;
    online: boolean;
    status: string;
    endpoints: Record<string, string>;
  }> {
    let online = false;
    try {
      const res = await fetch(`${STATIC_GENERATOR_URL}/health`, {
        method: 'GET',
        signal: AbortSignal.timeout(1200),
      });
      online = res.ok;
    } catch {
      online = false;
    }

    return {
      service: 'static_pages_generator',
      url: STATIC_GENERATOR_URL,
      online,
      status: online ? 'CONNECTED (:8001)' : 'STANDBY (Local Snapshot + SHA-256 Auto-Repair)',
      endpoints: {
        compile_pages: `${STATIC_GENERATOR_URL}/api/v1/pages`,
        page_status: `${STATIC_GENERATOR_URL}/api/v1/pages/{id}`,
        page_content: `${STATIC_GENERATOR_URL}/api/v1/pages/{id}/content`,
        page_verify: `${STATIC_GENERATOR_URL}/api/v1/pages/{id}/verify?auto_repair=true`,
        page_rebuild: `${STATIC_GENERATOR_URL}/api/v1/pages/{id}/rebuild`,
        build_status: `${STATIC_GENERATOR_URL}/api/v1/builds/{id}`,
        swagger_docs: `${STATIC_GENERATOR_URL}/docs`,
        health: `${STATIC_GENERATOR_URL}/health`,
      },
    };
  }

  private updateManifest(): void {
    try {
      const rows = this.db
        .prepare(
          `SELECT document_id, slug, title, content_type, status, published_at, updated_at
           FROM documents
           WHERE status = 'PUBLICADO'
           ORDER BY published_at DESC`
        )
        .all();

      const manifestPath = path.join(this.snapshotsDir, 'published-manifest.json');
      fs.writeFileSync(
        manifestPath,
        JSON.stringify(
          {
            generated_at: new Date().toISOString(),
            published_count: rows.length,
            documents: rows,
          },
          null,
          2
        ),
        'utf-8'
      );
    } catch {
      // Non-fatal if manifest cannot be written in memory test mode
    }
  }

  listJobs(limit: number = 25): unknown[] {
    const jobs = this.db
      .prepare('SELECT * FROM pipeline_jobs ORDER BY triggered_at DESC LIMIT ?')
      .all(limit) as Array<Record<string, unknown>>;

    return jobs.map((job) => {
      let sha256 = '';
      const snapPath = typeof job.snapshot_path === 'string' ? job.snapshot_path : '';
      if (snapPath && fs.existsSync(snapPath)) {
        try {
          const parsed = JSON.parse(fs.readFileSync(snapPath, 'utf-8')) as { sha256_checksum?: string };
          sha256 = parsed.sha256_checksum || '';
        } catch {
          sha256 = '';
        }
      }
      return {
        ...job,
        sha256_checksum: sha256,
      };
    });
  }
}
