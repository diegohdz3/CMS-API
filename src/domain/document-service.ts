import type { DatabaseSync } from 'node:sqlite';
import { runInTransaction } from '../db/database.ts';
import { AnalyticsNeighborService } from '../neighbors/analytics-service.ts';
import { ExpertReviewAgent } from '../neighbors/review-agent.ts';
import { StaticCompilationPipeline } from '../neighbors/static-pipeline.ts';
import { ApiError } from '../utils/errors.ts';
import { generateUUIDv7, isValidUUID } from '../utils/uuidv7.ts';
import {
  extractTextFromCanvasBlocks,
  normalizeAndValidateCanvasBlocks,
  validateMetadataValuesAgainstContract,
  validateSlug,
  validateTargetType,
  validateTitle,
} from '../utils/validation.ts';
import { TemplateService } from './template-service.ts';
import type {
  Document,
  DocumentStatus,
  FrozenTemplate,
  MetricSnapshot,
  ReviewFinding,
  ReviewReport,
  TargetType,
} from './types.ts';

interface RawDocumentRow {
  document_id: string;
  slug: string;
  title: string;
  content_type: string;
  status: string;
  template_id: string;
  frozen_template: string | null;
  metadata_values: string | null;
  canvas_blocks: string;
  latest_review: string | null;
  updated_at: string;
  published_at: string | null;
}

export class DocumentService {
  db: DatabaseSync;
  templateService: TemplateService;
  pipeline: StaticCompilationPipeline;

  constructor(db: DatabaseSync, snapshotsDir?: string) {
    this.db = db;
    this.templateService = new TemplateService(db);
    this.pipeline = new StaticCompilationPipeline(db, snapshotsDir);
  }

  private mapRow(row: RawDocumentRow): Document {
    return {
      document_id: row.document_id,
      slug: row.slug,
      title: row.title,
      content_type: row.content_type as TargetType,
      status: row.status as DocumentStatus,
      template_id: row.template_id,
      frozen_template: row.frozen_template ? JSON.parse(row.frozen_template) : null,
      metadata_values: row.metadata_values ? JSON.parse(row.metadata_values) : {},
      canvas_blocks: JSON.parse(row.canvas_blocks),
      latest_review: row.latest_review ? JSON.parse(row.latest_review) : null,
      updated_at: row.updated_at,
      published_at: row.published_at ?? null,
    };
  }

  /**
   * Endpoint 6: GET /api/v1/documents/{document_id}
   */
  getById(documentId: string): Document {
    const stmt = this.db.prepare('SELECT * FROM documents WHERE document_id = ?');
    const row = stmt.get(documentId) as RawDocumentRow | undefined;
    if (!row) {
      throw ApiError.notFound(`No existe el documento con document_id "${documentId}".`);
    }
    return this.mapRow(row);
  }

  /**
   * Listado para la Consola de Administración Web
   * GET /api/v1/documents
   */
  listDocuments(query: {
    content_type?: string;
    status?: string;
    cursor?: string;
    limit?: string | number;
  }): { items: Document[]; next_cursor: string | null } {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (query.content_type) {
      const validType = validateTargetType(query.content_type, 'content_type');
      conditions.push('content_type = ?');
      params.push(validType);
    }

    if (query.status) {
      conditions.push('status = ?');
      params.push(query.status);
    }

    if (query.cursor) {
      conditions.push('document_id > ?');
      params.push(query.cursor);
    }

    let limit = 30;
    if (query.limit !== undefined) {
      const parsed = Number(query.limit);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
        throw ApiError.unprocessable('El parámetro "limit" debe ser un entero entre 1 y 100.');
      }
      limit = parsed;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM documents ${whereClause} ORDER BY updated_at DESC, document_id ASC LIMIT ?`)
      .all(...params, limit + 1) as unknown as RawDocumentRow[];

    const hasMore = rows.length > limit;
    const slice = hasMore ? rows.slice(0, limit) : rows;
    const items = slice.map((r) => this.mapRow(r));
    const nextCursor = hasMore && items.length > 0 ? items[items.length - 1].document_id : null;

    return { items, next_cursor: nextCursor };
  }

  /**
   * Endpoint 5: POST /api/v1/documents
   * Creación de Documento en Borrador
   */
  createDocument(input: Record<string, unknown>): {
    document_id: string;
    status: DocumentStatus;
    slug: string;
    title: string;
    content_type: TargetType;
    template_id: string;
    updated_at: string;
  } {
    const title = validateTitle(input.title);
    const slug = validateSlug(input.slug);
    const contentType = validateTargetType(input.content_type, 'content_type');

    if (typeof input.template_id !== 'string' || !input.template_id.trim()) {
      throw ApiError.unprocessable('El campo "template_id" es obligatorio.');
    }
    const templateId = input.template_id.trim();

    const canvasBlocks = normalizeAndValidateCanvasBlocks(input.canvas_blocks);

    return runInTransaction(this.db, () => {
      // Regla: 409 si slug ya está registrado
      const existingSlug = this.db
        .prepare('SELECT document_id FROM documents WHERE slug = ?')
        .get(slug) as { document_id: string } | undefined;
      if (existingSlug) {
        throw ApiError.conflict(`El slug "${slug}" ya se encuentra registrado por otro documento.`);
      }

      // Regla: 422 si template_id no existe o su target_type no coincide con content_type
      const template = this.templateService.findById(templateId);
      if (!template) {
        throw ApiError.unprocessable(`La plantilla indicada en template_id ("${templateId}") no existe.`);
      }
      if (template.target_type !== contentType) {
        throw ApiError.unprocessable(
          `Incompatibilidad de tipo: el "target_type" de la plantilla (${template.target_type}) no coincide con el "content_type" del documento (${contentType}).`
        );
      }

      // En BORRADOR se validan los tipos de los metadata_values provistos, sin exigir el 100% de obligatorios aún
      const metadataValues = validateMetadataValuesAgainstContract(
        (input.metadata_values as Record<string, unknown> | undefined) ?? {},
        template.metadata_contract,
        false
      );

      const documentId = generateUUIDv7();
      const now = new Date().toISOString();
      const status: DocumentStatus = 'BORRADOR';

      this.db
        .prepare(
          `INSERT INTO documents
            (document_id, slug, title, content_type, status, template_id, frozen_template, metadata_values, canvas_blocks, latest_review, updated_at, published_at)
           VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?, NULL, ?, NULL)`
        )
        .run(
          documentId,
          slug,
          title,
          contentType,
          status,
          templateId,
          JSON.stringify(metadataValues),
          JSON.stringify(canvasBlocks),
          now
        );

      return {
        document_id: documentId,
        status,
        slug,
        title,
        content_type: contentType,
        template_id: templateId,
        updated_at: now,
      };
    });
  }

  /**
   * Endpoint 7: PUT /api/v1/documents/{document_id}
   * Edición de Lienzo y Metadatos de Documento
   */
  updateDocument(
    documentId: string,
    input: Record<string, unknown>,
    options?: { simulateSlowPipelineMs?: number }
  ): {
    statusCode: 200 | 202;
    body: {
      document_id: string;
      status: DocumentStatus;
      updated_at: string;
      recompilation_triggered: boolean;
    };
  } {
    const result = runInTransaction(this.db, () => {
      const current = this.getById(documentId);

      // Invariante 2: 409 si status == ARCHIVADO
      if (current.status === 'ARCHIVADO') {
        throw ApiError.conflict(
          'Operación bloqueada (Invariante 2): En estado ARCHIVADO ningún atributo de la entidad es editable (@) y el estado es terminal.'
        );
      }

      // Inmutabilidad de content_type (@)
      if (input.content_type !== undefined && input.content_type !== current.content_type) {
        throw ApiError.conflict('El atributo "content_type" es inmutable (@) tras crearse el documento.');
      }

      // Invariante 5: 409 si status == PUBLICADO y frozen_template.allow_published_edit == false
      if (current.status === 'PUBLICADO') {
        if (!current.frozen_template || current.frozen_template.allow_published_edit === false) {
          throw ApiError.conflict(
            'Operación bloqueada (Invariante 5): Este documento PUBLICADO posee frozen_template.allow_published_edit == false y es inmutable.'
          );
        }
      }

      const nextTitle = input.title !== undefined ? validateTitle(input.title) : current.title;
      const nextSlug = input.slug !== undefined ? validateSlug(input.slug) : current.slug;

      if (nextSlug !== current.slug) {
        const duplicateSlug = this.db
          .prepare('SELECT document_id FROM documents WHERE slug = ? AND document_id != ?')
          .get(nextSlug, documentId) as { document_id: string } | undefined;
        if (duplicateSlug) {
          throw ApiError.conflict(`El slug "${nextSlug}" ya está registrado por otro documento.`);
        }
      }

      let nextTemplateId = current.template_id;
      if (input.template_id !== undefined && input.template_id !== current.template_id) {
        if (current.status === 'PUBLICADO') {
          throw ApiError.conflict(
            'Un documento en estado PUBLICADO está acoplado a su frozen_template y no puede cambiar de template_id.'
          );
        }
        const candidateTemplate = this.templateService.findById(String(input.template_id));
        if (!candidateTemplate) {
          throw ApiError.unprocessable(`La plantilla "${String(input.template_id)}" no existe.`);
        }
        if (candidateTemplate.target_type !== current.content_type) {
          throw ApiError.unprocessable(
            `El target_type de la plantilla (${candidateTemplate.target_type}) no coincide con el content_type del documento (${current.content_type}).`
          );
        }
        nextTemplateId = candidateTemplate.template_id;
      }

      const nextCanvasBlocks =
        input.canvas_blocks !== undefined
          ? normalizeAndValidateCanvasBlocks(input.canvas_blocks)
          : current.canvas_blocks;

      // Validar metadata_values
      const incomingMetadata =
        input.metadata_values !== undefined
          ? (input.metadata_values as Record<string, unknown>)
          : (current.metadata_values ?? {});

      if (current.status === 'PUBLICADO') {
        // Regla: 422 si status == PUBLICADO y los nuevos metadata_values incumplen el contrato de frozen_template
        validateMetadataValuesAgainstContract(
          incomingMetadata,
          current.frozen_template!.metadata_contract,
          true
        );
      } else {
        const activeTemplate = this.templateService.findById(nextTemplateId);
        if (activeTemplate) {
          validateMetadataValuesAgainstContract(
            incomingMetadata,
            activeTemplate.metadata_contract,
            false
          );
        }
      }

      // Invariante 6: Si el documento estaba EN_REVISION y el autor ejecuta esta edición para corregir hallazgos,
      // su estado retorna a BORRADOR.
      const nextStatus: DocumentStatus =
        current.status === 'EN_REVISION' ? 'BORRADOR' : current.status;

      const now = new Date().toISOString();

      this.db
        .prepare(
          `UPDATE documents
           SET title = ?, slug = ?, template_id = ?, metadata_values = ?, canvas_blocks = ?, status = ?, updated_at = ?
           WHERE document_id = ?`
        )
        .run(
          nextTitle,
          nextSlug,
          nextTemplateId,
          JSON.stringify(incomingMetadata),
          JSON.stringify(nextCanvasBlocks),
          nextStatus,
          now,
          documentId
        );

      return this.getById(documentId);
    });

    let recompilationTriggered = false;
    let statusCode: 200 | 202 = 200;

    // Invariante 5: si está en PUBLICADO con allow_published_edit == true, re-dispara hacia el pipeline estático
    if (result.status === 'PUBLICADO' && result.frozen_template?.allow_published_edit === true) {
      recompilationTriggered = true;
      const dispatch = this.pipeline.dispatchCompilation(
        result,
        'PUBLISHED_MUTATION',
        options?.simulateSlowPipelineMs ?? 0
      );
      if (dispatch.accepted_async) {
        statusCode = 202;
      }
    }

    return {
      statusCode,
      body: {
        document_id: result.document_id,
        status: result.status,
        updated_at: result.updated_at,
        recompilation_triggered: recompilationTriggered,
      },
    };
  }

  /**
   * Valida si un documento permite abrir un canal de Live Preview (Endpoint 8).
   * Reglas: 409 si status == ARCHIVADO; 409 si status == PUBLICADO y frozen_template.allow_published_edit == false.
   */
  validateForLivePreview(documentId: string): Document {
    const doc = this.getById(documentId);
    if (doc.status === 'ARCHIVADO') {
      throw ApiError.conflict(
        'No se puede iniciar una sesión de previsualización en vivo sobre un documento en estado ARCHIVADO.'
      );
    }
    if (doc.status === 'PUBLICADO' && doc.frozen_template?.allow_published_edit === false) {
      throw ApiError.conflict(
        'No se puede iniciar edición/previsualización en vivo sobre un documento PUBLICADO con allow_published_edit == false.'
      );
    }
    return doc;
  }

  /**
   * Endpoint 9: POST /api/v1/documents/{document_id}/submit-review
   * Solicitud de Auditoría al Agente Experto
   */
  submitForReview(
    documentId: string,
    options?: { simulateColdStartAsync?: boolean }
  ): {
    statusCode: 200 | 202;
    body: {
      document_id: string;
      status: DocumentStatus;
      latest_review?: ReviewReport | null;
    };
  } {
    return runInTransaction(this.db, () => {
      const doc = this.getById(documentId);

      // Regla: 409 si status es distinto de BORRADOR (Invariante 1: PUBLICADO jamás regresa a EN_REVISION)
      if (doc.status !== 'BORRADOR') {
        throw ApiError.conflict(
          `Solo los documentos en estado BORRADOR pueden enviarse a revisión. Estado actual: ${doc.status}.`
        );
      }

      // Regla: 422 si canvas_blocks carece de contenido textual
      const extractedText = extractTextFromCanvasBlocks(doc.canvas_blocks);
      if (extractedText.length < 3) {
        throw ApiError.unprocessable(
          'El atributo "canvas_blocks" carece de contenido textual suficiente para ser auditado por el Agente Experto.'
        );
      }

      const now = new Date().toISOString();
      const nextStatus: DocumentStatus = 'EN_REVISION';

      // Si el agente experto tarda más por arranque en frío -> 202 (procesa y entregará vía Callback #10)
      if (options?.simulateColdStartAsync) {
        this.db
          .prepare('UPDATE documents SET status = ?, updated_at = ? WHERE document_id = ?')
          .run(nextStatus, now, documentId);

        return {
          statusCode: 202 as const,
          body: {
            document_id: documentId,
            status: nextStatus,
            latest_review: doc.latest_review ?? null,
          },
        };
      }

      // Ejecución directa con el Agente Experto de Revisión
      const report = ExpertReviewAgent.auditDocument(doc);

      this.db
        .prepare(
          'UPDATE documents SET status = ?, latest_review = ?, updated_at = ? WHERE document_id = ?'
        )
        .run(nextStatus, JSON.stringify(report), now, documentId);

      return {
        statusCode: 200 as const,
        body: {
          document_id: documentId,
          status: nextStatus,
          latest_review: report,
        },
      };
    });
  }

  /**
   * Endpoint 10: POST /api/v1/documents/{document_id}/review-report
   * Recepción de Dictamen del Agente Experto (Callback)
   */
  receiveReviewReport(
    documentId: string,
    input: Record<string, unknown>
  ): {
    document_id: string;
    status: DocumentStatus;
    report_id: string;
    updated_at: string;
  } {
    return runInTransaction(this.db, () => {
      const doc = this.getById(documentId);

      // Regla: 409 si el documento no se encuentra en estado EN_REVISION
      if (doc.status !== 'EN_REVISION') {
        throw ApiError.conflict(
          `El callback de dictamen solo es válido para documentos en estado EN_REVISION. Estado actual: ${doc.status}.`
        );
      }

      const reportId =
        typeof input.report_id === 'string' && isValidUUID(input.report_id)
          ? input.report_id
          : generateUUIDv7();

      if (!Array.isArray(input.findings)) {
        throw ApiError.unprocessable('El atributo "findings" es obligatorio y debe ser un arreglo.');
      }

      const findings: ReviewFinding[] = input.findings.map((f, idx) => {
        if (!f || typeof f !== 'object') {
          throw ApiError.unprocessable(`findings[${idx}] debe ser un objeto válido.`);
        }
        const item = f as Record<string, unknown>;
        if (typeof item.issue !== 'string' || !item.issue.trim()) {
          throw ApiError.unprocessable(`findings[${idx}].issue es obligatorio.`);
        }
        return {
          ...(typeof item.line === 'number' ? { line: item.line } : {}),
          ...(typeof item.block_id === 'string' ? { block_id: item.block_id } : {}),
          ...(typeof item.severity === 'string'
            ? { severity: item.severity as ReviewFinding['severity'] }
            : {}),
          issue: item.issue.trim(),
          ...(typeof item.suggestion === 'string' ? { suggestion: item.suggestion } : {}),
        };
      });

      const auditedAt =
        typeof input.audited_at === 'string' && input.audited_at.trim()
          ? input.audited_at.trim()
          : new Date().toISOString();

      const reviewReport: ReviewReport = {
        report_id: reportId,
        findings,
        audited_at: auditedAt,
      };

      const now = new Date().toISOString();
      this.db
        .prepare('UPDATE documents SET latest_review = ?, updated_at = ? WHERE document_id = ?')
        .run(JSON.stringify(reviewReport), now, documentId);

      return {
        document_id: documentId,
        status: 'EN_REVISION',
        report_id: reportId,
        updated_at: now,
      };
    });
  }

  /**
   * Endpoint 11: POST /api/v1/documents/{document_id}/publish
   * Publicación de Documento y Disparo a Pipeline Estático
   */
  publishDocument(
    documentId: string,
    input: Record<string, unknown>,
    options?: { simulateSlowPipelineMs?: number }
  ): {
    statusCode: 200 | 202;
    body: {
      document_id: string;
      status: DocumentStatus;
      frozen_template: FrozenTemplate;
      published_at: string;
    };
  } {
    const publishedDoc = runInTransaction(this.db, () => {
      const doc = this.getById(documentId);

      // Regla: 409 si status no es BORRADOR ni EN_REVISION
      if (doc.status !== 'BORRADOR' && doc.status !== 'EN_REVISION') {
        throw ApiError.conflict(
          `Solo los documentos en estado BORRADOR o EN_REVISION pueden publicarse. Estado actual: ${doc.status}.`
        );
      }

      const template = this.templateService.findById(doc.template_id);
      if (!template) {
        throw ApiError.unprocessable(
          `La plantilla asociada (${doc.template_id}) no existe. Asigne una plantilla válida antes de publicar.`
        );
      }

      // Regla: 422 si metadata_values no satisface el 100% de los campos obligatorios en metadata_contract
      validateMetadataValuesAgainstContract(doc.metadata_values ?? {}, template.metadata_contract, true);

      // Invariante 6 + override_review_warnings:
      // Si existen observaciones en latest_review.findings y override_review_warnings no es true -> 422
      const overrideWarnings = Boolean(input.override_review_warnings);
      const hasFindings = (doc.latest_review?.findings?.length ?? 0) > 0;
      if (hasFindings && !overrideWarnings) {
        throw ApiError.unprocessable(
          'El documento posee observaciones pendientes en latest_review.findings. Envíe "override_review_warnings": true para confirmar su publicación directa (Invariante 6).'
        );
      }

      const now = new Date().toISOString();

      // Invariante 4: Al transitar al estado PUBLICADO, el sistema copia layout_structure,
      // metadata_contract y allow_published_edit de la plantilla actual dentro de frozen_template,
      // desacoplando al documento de futuras alteraciones o eliminaciones de la entidad Template original.
      const frozenTemplate: FrozenTemplate = {
        template_id: template.template_id,
        name: template.name,
        allow_published_edit: template.allow_published_edit,
        metadata_contract: structuredClone(template.metadata_contract),
        layout_structure: structuredClone(template.layout_structure),
        frozen_at: now,
      };

      this.db
        .prepare(
          `UPDATE documents
           SET status = 'PUBLICADO', frozen_template = ?, published_at = ?, updated_at = ?
           WHERE document_id = ?`
        )
        .run(JSON.stringify(frozenTemplate), now, now, documentId);

      return this.getById(documentId);
    });

    // Disparo al Pipeline de Compilación Estática
    const dispatch = this.pipeline.dispatchCompilation(
      publishedDoc,
      'INITIAL_PUBLISH',
      options?.simulateSlowPipelineMs ?? 0
    );

    return {
      statusCode: dispatch.accepted_async ? 202 : 200,
      body: {
        document_id: publishedDoc.document_id,
        status: 'PUBLICADO',
        frozen_template: publishedDoc.frozen_template!,
        published_at: publishedDoc.published_at!,
      },
    };
  }

  /**
   * Endpoint 12: POST /api/v1/documents/{document_id}/archive
   * Archivado Definitivo de Publicación
   */
  archiveDocument(documentId: string): {
    document_id: string;
    status: DocumentStatus;
    updated_at: string;
  } {
    return runInTransaction(this.db, () => {
      const doc = this.getById(documentId);

      // Regla: 409 si status != PUBLICADO (los borradores se eliminan con DELETE,
      // las publicaciones solo se archivan y el estado ARCHIVADO es inmutable)
      if (doc.status !== 'PUBLICADO') {
        throw ApiError.conflict(
          `Solo los documentos en estado PUBLICADO pueden archivarse (los borradores se eliminan con DELETE y el estado ARCHIVADO es inmutable). Estado actual: ${doc.status}.`
        );
      }

      const now = new Date().toISOString();
      this.db
        .prepare("UPDATE documents SET status = 'ARCHIVADO', updated_at = ? WHERE document_id = ?")
        .run(now, documentId);

      return {
        document_id: documentId,
        status: 'ARCHIVADO',
        updated_at: now,
      };
    });
  }

  /**
   * Endpoint 13: DELETE /api/v1/documents/{document_id}
   * Eliminación Física de Borrador
   */
  deleteDraftDocument(documentId: string): void {
    runInTransaction(this.db, () => {
      const doc = this.getById(documentId);

      // Invariante 3: 409 si status == PUBLICADO o status == ARCHIVADO
      if (doc.status === 'PUBLICADO' || doc.status === 'ARCHIVADO') {
        throw ApiError.conflict(
          `Prohibición absoluta de borrado físico (Invariante 3): No se puede eliminar un documento en estado ${doc.status}.`
        );
      }

      this.db.prepare('DELETE FROM documents WHERE document_id = ?').run(documentId);
    });
  }

  /**
   * Endpoint 14: GET /api/v1/documents/{document_id}/metrics
   * Pasamanos en Tiempo Real de Métricas Analíticas
   */
  getDocumentMetrics(
    documentId: string,
    query: { date_from?: string; date_to?: string; simulate_timeout?: string }
  ): MetricSnapshot {
    const doc = this.getById(documentId);

    // Regla: 409 si status es BORRADOR o EN_REVISION (solo documentos que han sido publicados poseen rastreo analítico)
    if (doc.status === 'BORRADOR' || doc.status === 'EN_REVISION') {
      throw ApiError.conflict(
        `El documento se encuentra en estado ${doc.status}. Solo los documentos que han alcanzado el estado PUBLICADO o ARCHIVADO poseen rastreo analítico.`
      );
    }

    return AnalyticsNeighborService.queryLocalRealMetrics(this.db, doc, query);
  }

  /**
   * Endpoint 14 (Async Live Passthrough to metrics-collector-retriever :8000 or Real SQLite Telemetry):
   * GET /api/v1/documents/{document_id}/metrics
   */
  async getDocumentMetricsAsync(
    documentId: string,
    query: { date_from?: string; date_to?: string; simulate_timeout?: string }
  ): Promise<MetricSnapshot> {
    const doc = this.getById(documentId);

    if (doc.status === 'BORRADOR' || doc.status === 'EN_REVISION') {
      throw ApiError.conflict(
        `El documento se encuentra en estado ${doc.status}. Solo los documentos que han alcanzado el estado PUBLICADO o ARCHIVADO poseen rastreo analítico.`
      );
    }

    return AnalyticsNeighborService.queryRealtimeMetricsAsync(this.db, doc, query);
  }
}
