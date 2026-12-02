import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createCmsServer } from '../src/app.ts';
import { createDatabase } from '../src/db/database.ts';
import { generateUUIDv7, isValidUUIDv7 } from '../src/utils/uuidv7.ts';

describe('cms-core-api — Suite Completa de 14 Endpoints e Invariantes de Dominio', () => {
  let baseUrl = '';
  let wsBaseUrl = '';
  let server: ReturnType<typeof createCmsServer>;
  let tmpSnapshotsDir = '';

  let landingTemplateId = '';
  let blogTemplateId = '';
  let blogDocId = '';
  let landingDocId = '';

  before(async () => {
    tmpSnapshotsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cms-snapshots-'));
    const db = createDatabase(':memory:');
    server = createCmsServer(db, { snapshotsDir: tmpSnapshotsDir });

    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
          wsBaseUrl = `ws://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    try {
      fs.rmSync(tmpSnapshotsDir, { recursive: true, force: true });
    } catch {
      // ignore cleanup errors
    }
  });

  it('0. Generador UUIDv7 cumple estándar RFC 9562 de 36 caracteres', () => {
    const id1 = generateUUIDv7();
    const id2 = generateUUIDv7();
    assert.equal(id1.length, 36);
    assert.equal(isValidUUIDv7(id1), true);
    assert.equal(isValidUUIDv7(id2), true);
    assert.notEqual(id1, id2);
  });

  it('1. Endpoint #1 (POST /api/v1/templates): Crea plantillas con Idempotency-Key y valida 409 / 422', async () => {
    const idemKey = generateUUIDv7();
    const payload = {
      name: 'Plantilla CV Ejecutivo Modular',
      target_type: 'LANDING_CV',
      is_default: true,
      allow_published_edit: true,
      metadata_contract: [
        { field_key: 'seo_title', expected_type: 'STRING', is_required: true },
        { field_key: 'primary_email', expected_type: 'STRING', is_required: true },
      ],
      layout_structure: { regions: ['header', 'main_canvas', 'footer'] },
    };

    const res1 = await fetch(`${baseUrl}/api/v1/templates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idemKey },
      body: JSON.stringify(payload),
    });
    assert.equal(res1.status, 201);
    const data1 = (await res1.json()) as Record<string, unknown>;
    assert.equal(isValidUUIDv7(data1.template_id), true);
    assert.equal(data1.is_default, true);
    landingTemplateId = String(data1.template_id);

    // Replay con la misma Idempotency-Key devuelve el mismo template_id sin error
    const resReplay = await fetch(`${baseUrl}/api/v1/templates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idemKey },
      body: JSON.stringify(payload),
    });
    assert.equal(resReplay.status, 201);
    assert.equal(resReplay.headers.get('x-idempotent-replay'), 'true');
    const dataReplay = (await resReplay.json()) as Record<string, unknown>;
    assert.equal(dataReplay.template_id, landingTemplateId);

    // 409 si name ya existe con otra llave
    const res409 = await fetch(`${baseUrl}/api/v1/templates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': generateUUIDv7() },
      body: JSON.stringify(payload),
    });
    assert.equal(res409.status, 409);

    // 422 si metadata_contract está vacío
    const res422 = await fetch(`${baseUrl}/api/v1/templates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        name: 'Plantilla Invalida',
        metadata_contract: [],
      }),
    });
    assert.equal(res422.status, 422);
  });

  it('2. Invariante 1 de Template: Bloquea con 409 la eliminación de la última plantilla del sistema', async () => {
    const resDel = await fetch(`${baseUrl}/api/v1/templates/${landingTemplateId}`, {
      method: 'DELETE',
    });
    assert.equal(resDel.status, 409);
  });

  it('3. Endpoint #2 y #3 (GET y PUT /api/v1/templates): Paginación por cursor e inmutabilidad de target_type y allow_published_edit', async () => {
    // Crear segunda plantilla (DEV_BLOG, allow_published_edit: false)
    const resBlog = await fetch(`${baseUrl}/api/v1/templates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Plantilla Bitacora Tecnica',
        target_type: 'DEV_BLOG',
        is_default: false,
        allow_published_edit: false,
        metadata_contract: [
          { field_key: 'reading_time', expected_type: 'INT', is_required: true },
          { field_key: 'canonical_tag', expected_type: 'STRING', is_required: false },
        ],
        layout_structure: { regions: ['header', 'main_canvas', 'footer'] },
      }),
    });
    assert.equal(resBlog.status, 201);
    const blogTpl = (await resBlog.json()) as Record<string, unknown>;
    blogTemplateId = String(blogTpl.template_id);

    // Listado con paginación por cursor (limit=1)
    const listPage1 = await fetch(`${baseUrl}/api/v1/templates?limit=1`);
    assert.equal(listPage1.status, 200);
    const page1Data = (await listPage1.json()) as { items: unknown[]; next_cursor: string | null };
    assert.equal(page1Data.items.length, 1);
    assert.ok(page1Data.next_cursor);

    // Endpoint #3: 409 al intentar cambiar target_type o allow_published_edit (@)
    const res409Target = await fetch(`${baseUrl}/api/v1/templates/${blogTemplateId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Plantilla Bitacora Tecnica',
        target_type: 'LANDING_CV',
        is_default: false,
        metadata_contract: [{ field_key: 'reading_time', expected_type: 'INT', is_required: true }],
        layout_structure: { regions: ['header', 'main_canvas'] },
      }),
    });
    assert.equal(res409Target.status, 409);

    // Endpoint #3: 422 si se envía is_default == false en la única plantilla por defecto activa
    const res422Default = await fetch(`${baseUrl}/api/v1/templates/${landingTemplateId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Plantilla CV Ejecutivo Modular',
        is_default: false,
        metadata_contract: [{ field_key: 'seo_title', expected_type: 'STRING', is_required: true }],
        layout_structure: { regions: ['header', 'main_canvas'] },
      }),
    });
    assert.equal(res422Default.status, 422);
  });

  it('4. Endpoint #5 y #6 (POST y GET /api/v1/documents): Creación en BORRADOR y validaciones 409 / 422', async () => {
    // 422 si target_type de plantilla no coincide con content_type
    const resMismatch = await fetch(`${baseUrl}/api/v1/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Documento con plantilla incompatible',
        slug: 'doc-incompatible',
        content_type: 'DEV_BLOG',
        template_id: landingTemplateId,
        canvas_blocks: [
          { block_type: 'PARAGRAPH', order_index: 1, content_payload: { text: 'Contenido de prueba' } },
        ],
      }),
    });
    assert.equal(resMismatch.status, 422);

    // Crear documento DEV_BLOG válido en BORRADOR
    const resCreateBlog = await fetch(`${baseUrl}/api/v1/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': generateUUIDv7() },
      body: JSON.stringify({
        title: 'Arquitectura de Sistemas Distribuidos',
        slug: 'arquitectura-sistemas-distribuidos',
        content_type: 'DEV_BLOG',
        template_id: blogTemplateId,
        metadata_values: {}, // Aún sin reading_time para probar bloqueo en publish luego
        canvas_blocks: [
          {
            block_type: 'HEADING',
            order_index: 1,
            content_payload: { level: 1, text: 'Arquitectura de Sistemas Distribuidos' },
          },
          {
            block_type: 'PARAGRAPH',
            order_index: 2,
            content_payload: {
              text: 'En el desarollo de esta aplicacion habia retos de consenso distribuido.',
            },
          },
        ],
      }),
    });
    assert.equal(resCreateBlog.status, 201);
    const createdBlog = (await resCreateBlog.json()) as Record<string, unknown>;
    assert.equal(createdBlog.status, 'BORRADOR');
    blogDocId = String(createdBlog.document_id);

    // 409 si slug ya está registrado
    const resDupSlug = await fetch(`${baseUrl}/api/v1/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Otro titulo con mismo slug',
        slug: 'arquitectura-sistemas-distribuidos',
        content_type: 'DEV_BLOG',
        template_id: blogTemplateId,
        canvas_blocks: [
          { block_type: 'PARAGRAPH', order_index: 1, content_payload: { text: 'Texto válido' } },
        ],
      }),
    });
    assert.equal(resDupSlug.status, 409);

    // Endpoint #6: GET individual
    const resGet = await fetch(`${baseUrl}/api/v1/documents/${blogDocId}`);
    assert.equal(resGet.status, 200);
    const gotDoc = (await resGet.json()) as Record<string, unknown>;
    assert.equal(gotDoc.slug, 'arquitectura-sistemas-distribuidos');
  });

  it('5. Endpoint #8 (GET /api/v1/documents/{id}/live-preview): Upgrade 101 a WebSocket Bidireccional y sincronización de deltas', async () => {
    const messages: Array<Record<string, unknown>> = [];

    await new Promise<void>((resolve, reject) => {
      const ws = new WebSocket(`${wsBaseUrl}/api/v1/documents/${blogDocId}/live-preview`);
      const timeout = setTimeout(() => {
        ws.close();
        reject(new Error('Timeout esperando respuesta del WebSocket de Live Preview'));
      }, 5000);

      ws.addEventListener('message', (ev) => {
        const parsed = JSON.parse(String(ev.data)) as Record<string, unknown>;
        messages.push(parsed);

        if (messages.length === 1) {
          // Enviar evento delta desde cliente
          ws.send(
            JSON.stringify({
              session_id: parsed.session_id,
              delta_canvas_blocks: [
                {
                  block_type: 'CODE',
                  order_index: 1,
                  content_payload: { code: 'fn main() {}', language: 'rust' },
                },
              ],
              delta_metadata_values: { reading_time: 12 },
            })
          );
        } else if (messages.length === 2) {
          clearTimeout(timeout);
          ws.close();
          resolve();
        }
      });

      ws.addEventListener('error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });
    });

    assert.equal(messages.length, 2);
    assert.equal(isValidUUIDv7(messages[0].session_id), true);
    const secondPayload = messages[1].rendered_preview_payload as Record<string, unknown>;
    assert.ok(String(secondPayload.html).includes('fn main() {}'));
  });

  it('6. Endpoints #9, #10 y #7: Revisión del Agente Experto, Callback de Dictamen y retorno a BORRADOR al editar (Invariante 6)', async () => {
    // Endpoint #9: POST /submit-review
    const resSubmit = await fetch(`${baseUrl}/api/v1/documents/${blogDocId}/submit-review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': generateUUIDv7() },
      body: JSON.stringify({}),
    });
    assert.equal(resSubmit.status, 200);
    const submitData = (await resSubmit.json()) as {
      status: string;
      latest_review: { findings: unknown[] };
    };
    assert.equal(submitData.status, 'EN_REVISION');
    assert.ok(submitData.latest_review.findings.length > 0);

    // Endpoint #10: POST /review-report (Callback del Agente Experto)
    const reportId = generateUUIDv7();
    const resCallback = await fetch(`${baseUrl}/api/v1/documents/${blogDocId}/review-report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': generateUUIDv7() },
      body: JSON.stringify({
        report_id: reportId,
        audited_at: new Date().toISOString(),
        findings: [{ line: 2, issue: 'Errata tipográfica detectada por el Agente Experto' }],
      }),
    });
    assert.equal(resCallback.status, 200);
    const callbackData = (await resCallback.json()) as Record<string, unknown>;
    assert.equal(callbackData.report_id, reportId);

    // Invariante 6: Si el documento estaba EN_REVISION y el autor ejecuta PUT #7 para corregir hallazgos,
    // su estado retorna automáticamente a BORRADOR
    const resEdit = await fetch(`${baseUrl}/api/v1/documents/${blogDocId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Arquitectura de Sistemas Distribuidos (Corregido)',
        slug: 'arquitectura-sistemas-distribuidos',
        metadata_values: {}, // Aún sin reading_time
        canvas_blocks: [
          {
            block_type: 'HEADING',
            order_index: 1,
            content_payload: { level: 1, text: 'Arquitectura de Sistemas Distribuidos' },
          },
          {
            block_type: 'PARAGRAPH',
            order_index: 2,
            content_payload: {
              text: 'En el desarrollo de esta aplicación había retos de consenso distribuido.',
            },
          },
        ],
      }),
    });
    assert.equal(resEdit.status, 200);
    const editData = (await resEdit.json()) as Record<string, unknown>;
    assert.equal(editData.status, 'BORRADOR');
  });

  it('7. Endpoint #11 (POST /publish) e Invariantes 4 y 5: Validación 100% de metadata_contract, congelación de frozen_template e inmutabilidad si allow_published_edit == false', async () => {
    // Intentar publicar sin el campo obligatorio reading_time -> 422
    const resPub422 = await fetch(`${baseUrl}/api/v1/documents/${blogDocId}/publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ override_review_warnings: true }),
    });
    assert.equal(resPub422.status, 422);

    // Completar metadata_values con reading_time: 8
    await fetch(`${baseUrl}/api/v1/documents/${blogDocId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Arquitectura de Sistemas Distribuidos',
        slug: 'arquitectura-sistemas-distribuidos',
        metadata_values: { reading_time: 8, canonical_tag: 'sistemas' },
        canvas_blocks: [
          {
            block_type: 'HEADING',
            order_index: 1,
            content_payload: { level: 1, text: 'Arquitectura de Sistemas Distribuidos' },
          },
        ],
      }),
    });

    // Publicar ahora con éxito -> 200
    const resPub200 = await fetch(`${baseUrl}/api/v1/documents/${blogDocId}/publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': generateUUIDv7() },
      body: JSON.stringify({ override_review_warnings: true }),
    });
    assert.equal(resPub200.status, 200);
    const pubData = (await resPub200.json()) as {
      status: string;
      frozen_template: { allow_published_edit: boolean };
    };
    assert.equal(pubData.status, 'PUBLICADO');
    assert.equal(pubData.frozen_template.allow_published_edit, false);

    // Invariante 5: Como allow_published_edit == false (DEV_BLOG), intentar editar con PUT devuelve 409
    const resEditLocked = await fetch(`${baseUrl}/api/v1/documents/${blogDocId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Intento de mutacion ilegal',
        slug: 'arquitectura-sistemas-distribuidos',
        metadata_values: { reading_time: 10 },
        canvas_blocks: [
          { block_type: 'PARAGRAPH', order_index: 1, content_payload: { text: 'Nuevo texto' } },
        ],
      }),
    });
    assert.equal(resEditLocked.status, 409);

    // Invariante 3: Prohibición absoluta de DELETE físico en estado PUBLICADO -> 409
    const resDeletePublished = await fetch(`${baseUrl}/api/v1/documents/${blogDocId}`, {
      method: 'DELETE',
    });
    assert.equal(resDeletePublished.status, 409);
  });

  it('8. Invariante 5 en LANDING_CV (allow_published_edit == true): Permite edición en estado PUBLICADO y re-dispara compilación estática', async () => {
    const resCreateLanding = await fetch(`${baseUrl}/api/v1/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Diego Cortés Hernandez — Landing CV',
        slug: 'diego-cortes-landing',
        content_type: 'LANDING_CV',
        template_id: landingTemplateId,
        metadata_values: {
          seo_title: 'Diego Cortés Portfolio',
          primary_email: '253420@it2id.upchiapas.edu.mx',
        },
        canvas_blocks: [
          {
            block_type: 'HERO_SECTION',
            order_index: 1,
            content_payload: { name: 'Diego Cortés Hernandez', role: 'IT Student' },
          },
        ],
      }),
    });
    assert.equal(resCreateLanding.status, 201);
    const createdLanding = (await resCreateLanding.json()) as Record<string, unknown>;
    landingDocId = String(createdLanding.document_id);

    // Publicar Landing CV
    const resPub = await fetch(`${baseUrl}/api/v1/documents/${landingDocId}/publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ override_review_warnings: true }),
    });
    assert.equal(resPub.status, 200);

    // Editar Landing CV ya PUBLICADA -> 200 con recompilation_triggered == true
    const resHotEdit = await fetch(`${baseUrl}/api/v1/documents/${landingDocId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Diego Cortés Hernandez — Full-Stack & Frontend Portfolio',
        slug: 'diego-cortes-landing',
        metadata_values: {
          seo_title: 'Diego Cortés Updated Portfolio',
          primary_email: '253420@it2id.upchiapas.edu.mx',
        },
        canvas_blocks: [
          {
            block_type: 'HERO_SECTION',
            order_index: 1,
            content_payload: { name: 'Diego Cortés Hernandez', role: 'Full-Stack Developer' },
          },
        ],
      }),
    });
    assert.equal(resHotEdit.status, 200);
    const hotEditData = (await resHotEdit.json()) as Record<string, unknown>;
    assert.equal(hotEditData.status, 'PUBLICADO');
    assert.equal(hotEditData.recompilation_triggered, true);

    // Si en estado PUBLICADO se incumple el contrato de frozen_template -> 422
    const resInvalidMeta = await fetch(`${baseUrl}/api/v1/documents/${landingDocId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Diego Cortés Hernandez',
        slug: 'diego-cortes-landing',
        metadata_values: { seo_title: '' }, // falta primary_email
        canvas_blocks: [
          {
            block_type: 'HERO_SECTION',
            order_index: 1,
            content_payload: { name: 'Diego Cortés Hernandez' },
          },
        ],
      }),
    });
    assert.equal(resInvalidMeta.status, 422);
  });

  it('9. Endpoint #14 (GET /metrics), Endpoint #12 (POST /archive) y Endpoint #13 (DELETE borrador)', async () => {
    // Endpoint #14: Métricas en tiempo real sobre documento PUBLICADO -> 200
    const resMetrics = await fetch(
      `${baseUrl}/api/v1/documents/${blogDocId}/metrics?date_from=2026-10-01&date_to=2026-11-04`
    );
    assert.equal(resMetrics.status, 200);
    const metricsData = (await resMetrics.json()) as Record<string, unknown>;
    assert.equal(metricsData.document_id, blogDocId);
    assert.equal(isValidUUIDv7(metricsData.metric_reference_id), true);
    assert.equal(typeof metricsData.views_total, 'number');

    // Endpoint #14: 504 si el servicio analítico vecino no responde a tiempo
    const res504 = await fetch(
      `${baseUrl}/api/v1/documents/${blogDocId}/metrics?simulate_timeout=true`
    );
    assert.equal(res504.status, 504);

    // Endpoint #12: POST /archive sobre documento PUBLICADO -> 200 ARCHIVADO
    const resArchive = await fetch(`${baseUrl}/api/v1/documents/${blogDocId}/archive`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': generateUUIDv7() },
      body: JSON.stringify({}),
    });
    assert.equal(resArchive.status, 200);
    const archiveData = (await resArchive.json()) as Record<string, unknown>;
    assert.equal(archiveData.status, 'ARCHIVADO');

    // Invariante 2: En estado ARCHIVADO ningún atributo es editable -> 409
    const resEditArchived = await fetch(`${baseUrl}/api/v1/documents/${blogDocId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Intento editar archivado',
        slug: 'arquitectura-sistemas-distribuidos',
        canvas_blocks: [{ block_type: 'PARAGRAPH', order_index: 1, content_payload: { text: 'x' } }],
      }),
    });
    assert.equal(resEditArchived.status, 409);

    // Crear un borrador temporal y eliminarlo físicamente con Endpoint #13 (DELETE -> 204)
    const resDraft = await fetch(`${baseUrl}/api/v1/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Borrador Efimero de Prueba',
        slug: 'borrador-efimero-prueba',
        content_type: 'DEV_BLOG',
        template_id: blogTemplateId,
        canvas_blocks: [
          { block_type: 'PARAGRAPH', order_index: 1, content_payload: { text: 'Temporal' } },
        ],
      }),
    });
    const draftData = (await resDraft.json()) as { document_id: string };

    // 409 al consultar métricas de un BORRADOR
    const resMetricsDraft = await fetch(
      `${baseUrl}/api/v1/documents/${draftData.document_id}/metrics`
    );
    assert.equal(resMetricsDraft.status, 409);

    // 204 al eliminar borrador
    const resDelDraft = await fetch(`${baseUrl}/api/v1/documents/${draftData.document_id}`, {
      method: 'DELETE',
    });
    assert.equal(resDelDraft.status, 204);
  });

  it('10. Endpoint #4 (DELETE /api/v1/templates/{id}): Eliminación con Reasignación Híbrida de borradores y transferencia de is_default', async () => {
    // Crear un borrador asociado a landingTemplateId (que actualmente es is_default == true)
    const resDraft = await fetch(`${baseUrl}/api/v1/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Borrador Landing Secundaria',
        slug: 'borrador-landing-secundaria',
        content_type: 'LANDING_CV',
        template_id: landingTemplateId,
        canvas_blocks: [
          { block_type: 'HERO_SECTION', order_index: 1, content_payload: { name: 'Diego' } },
        ],
      }),
    });
    assert.equal(resDraft.status, 201);
    const draftLanding = (await resDraft.json()) as { document_id: string };

    // Eliminar landingTemplateId (la plantilla por defecto) sin enviar fallback_template_id
    const resDelTpl = await fetch(`${baseUrl}/api/v1/templates/${landingTemplateId}`, {
      method: 'DELETE',
    });
    assert.equal(resDelTpl.status, 200);
    const delSummary = (await resDelTpl.json()) as {
      deleted_template_id: string;
      reassigned_drafts_count: number;
      active_fallback_template_id: string;
    };
    assert.equal(delSummary.deleted_template_id, landingTemplateId);
    assert.equal(delSummary.reassigned_drafts_count, 1);
    assert.equal(delSummary.active_fallback_template_id, blogTemplateId);

    // Verificar que el borrador fue reasignado a blogTemplateId y que blogTemplateId ahora tiene is_default == true
    const resCheckDoc = await fetch(`${baseUrl}/api/v1/documents/${draftLanding.document_id}`);
    const checkDoc = (await resCheckDoc.json()) as { template_id: string };
    assert.equal(checkDoc.template_id, blogTemplateId);

    const resCheckTpl = await fetch(`${baseUrl}/api/v1/templates/${blogTemplateId}`);
    const checkTpl = (await resCheckTpl.json()) as { is_default: boolean };
    assert.equal(checkTpl.is_default, true);
  });
});
