import type { DatabaseSync } from 'node:sqlite';
import { runInTransaction } from '../db/database.ts';
import { ApiError } from '../utils/errors.ts';
import { generateUUIDv7 } from '../utils/uuidv7.ts';
import {
  validateLayoutStructure,
  validateMetadataContract,
  validateTargetType,
  validateTemplateName,
} from '../utils/validation.ts';
import type { Template } from './types.ts';

interface RawTemplateRow {
  template_id: string;
  name: string;
  target_type: string;
  is_default: number;
  allow_published_edit: number;
  metadata_contract: string;
  layout_structure: string;
  created_at: string;
}

export class TemplateService {
  db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  private mapRow(row: RawTemplateRow): Template {
    return {
      template_id: row.template_id,
      name: row.name,
      target_type: row.target_type as Template['target_type'],
      is_default: row.is_default === 1,
      allow_published_edit: row.allow_published_edit === 1,
      metadata_contract: JSON.parse(row.metadata_contract),
      layout_structure: JSON.parse(row.layout_structure),
      created_at: row.created_at,
    };
  }

  getById(templateId: string): Template {
    const stmt = this.db.prepare('SELECT * FROM templates WHERE template_id = ?');
    const row = stmt.get(templateId) as RawTemplateRow | undefined;
    if (!row) {
      throw ApiError.notFound(`No existe la plantilla con template_id "${templateId}".`);
    }
    return this.mapRow(row);
  }

  findById(templateId: string): Template | null {
    const stmt = this.db.prepare('SELECT * FROM templates WHERE template_id = ?');
    const row = stmt.get(templateId) as RawTemplateRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  /**
   * Endpoint 1: POST /api/v1/templates
   */
  createTemplate(input: Record<string, unknown>): Template {
    const name = validateTemplateName(input.name);
    const targetType = validateTargetType(input.target_type, 'target_type');

    if (typeof input.allow_published_edit !== 'boolean') {
      throw ApiError.unprocessable('El campo "allow_published_edit" es obligatorio y debe ser booleano.');
    }
    const allowPublishedEdit = input.allow_published_edit;

    if (input.is_default !== undefined && typeof input.is_default !== 'boolean') {
      throw ApiError.unprocessable('El campo "is_default" debe ser booleano.');
    }

    const metadataContract = validateMetadataContract(input.metadata_contract);
    const layoutStructure = validateLayoutStructure(input.layout_structure);

    return runInTransaction(this.db, () => {
      // Check unique name (409 Conflict)
      const existingName = this.db
        .prepare('SELECT template_id FROM templates WHERE LOWER(name) = LOWER(?)')
        .get(name) as { template_id: string } | undefined;
      if (existingName) {
        throw ApiError.conflict(`Ya existe una plantilla registrada con el nombre "${name}".`);
      }

      // Invariante 2: Exactamente una plantilla en el sistema debe poseer is_default == true
      const countRow = this.db.prepare('SELECT COUNT(*) as total FROM templates').get() as { total: number };
      const totalTemplates = countRow.total;

      const requestedDefault = typeof input.is_default === 'boolean' ? input.is_default : false;
      const shouldBeDefault = totalTemplates === 0 ? true : requestedDefault;

      if (shouldBeDefault) {
        this.db.prepare('UPDATE templates SET is_default = 0 WHERE is_default = 1').run();
      }

      const templateId = generateUUIDv7();
      const createdAt = new Date().toISOString();

      this.db
        .prepare(
          `INSERT INTO templates
            (template_id, name, target_type, is_default, allow_published_edit, metadata_contract, layout_structure, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          templateId,
          name,
          targetType,
          shouldBeDefault ? 1 : 0,
          allowPublishedEdit ? 1 : 0,
          JSON.stringify(metadataContract),
          JSON.stringify(layoutStructure),
          createdAt
        );

      return {
        template_id: templateId,
        name,
        target_type: targetType,
        is_default: shouldBeDefault,
        allow_published_edit: allowPublishedEdit,
        metadata_contract: metadataContract,
        layout_structure: layoutStructure,
        created_at: createdAt,
      };
    });
  }

  /**
   * Endpoint 2: GET /api/v1/templates
   * Cursor-based pagination + optional ?target_type filter
   */
  listTemplates(query: { target_type?: string; cursor?: string; limit?: string | number }): {
    items: Template[];
    next_cursor: string | null;
  } {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (query.target_type) {
      const validType = validateTargetType(query.target_type, 'target_type');
      conditions.push('target_type = ?');
      params.push(validType);
    }

    if (query.cursor) {
      conditions.push('template_id > ?');
      params.push(query.cursor);
    }

    let limit = 20;
    if (query.limit !== undefined) {
      const parsed = Number(query.limit);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
        throw ApiError.unprocessable('El parámetro "limit" debe ser un entero entre 1 y 100.');
      }
      limit = parsed;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT * FROM templates
      ${whereClause}
      ORDER BY template_id ASC
      LIMIT ?
    `;

    const rows = this.db.prepare(sql).all(...params, limit + 1) as unknown as RawTemplateRow[];
    const hasMore = rows.length > limit;
    const slice = hasMore ? rows.slice(0, limit) : rows;
    const items = slice.map((r) => this.mapRow(r));
    const nextCursor = hasMore && items.length > 0 ? items[items.length - 1].template_id : null;

    return {
      items,
      next_cursor: nextCursor,
    };
  }

  /**
   * Endpoint 3: PUT /api/v1/templates/{template_id}
   */
  updateTemplate(templateId: string, input: Record<string, unknown>): Template {
    return runInTransaction(this.db, () => {
      const current = this.getById(templateId);

      // Regla: 409 si se intenta cambiar target_type o allow_published_edit (atributos inmutables @)
      if (input.target_type !== undefined && input.target_type !== current.target_type) {
        throw ApiError.conflict(
          'El atributo "target_type" es inmutable (@) tras crearse la plantilla y no puede modificarse.'
        );
      }
      if (
        input.allow_published_edit !== undefined &&
        input.allow_published_edit !== current.allow_published_edit
      ) {
        throw ApiError.conflict(
          'El atributo "allow_published_edit" es inmutable (@) tras crearse la plantilla y no puede modificarse.'
        );
      }

      const name = input.name !== undefined ? validateTemplateName(input.name) : current.name;

      // Check name collision with other templates
      const duplicateName = this.db
        .prepare('SELECT template_id FROM templates WHERE LOWER(name) = LOWER(?) AND template_id != ?')
        .get(name, templateId) as { template_id: string } | undefined;
      if (duplicateName) {
        throw ApiError.conflict(`Ya existe otra plantilla con el nombre "${name}".`);
      }

      if (input.is_default !== undefined && typeof input.is_default !== 'boolean') {
        throw ApiError.unprocessable('El campo "is_default" debe ser un valor booleano.');
      }
      const nextIsDefault = input.is_default !== undefined ? input.is_default : current.is_default;

      // Regla: 422 si se envía is_default == false siendo la única plantilla por defecto activa
      if (current.is_default && nextIsDefault === false) {
        throw ApiError.unprocessable(
          'No se puede desactivar "is_default" (false) en la única plantilla por defecto activa (Invariante 2). Asigne otra plantilla como predeterminada primero.'
        );
      }

      const metadataContract =
        input.metadata_contract !== undefined
          ? validateMetadataContract(input.metadata_contract)
          : current.metadata_contract;
      const layoutStructure =
        input.layout_structure !== undefined
          ? validateLayoutStructure(input.layout_structure)
          : current.layout_structure;

      if (!current.is_default && nextIsDefault) {
        this.db.prepare('UPDATE templates SET is_default = 0 WHERE is_default = 1').run();
      }

      this.db
        .prepare(
          `UPDATE templates
           SET name = ?, is_default = ?, metadata_contract = ?, layout_structure = ?
           WHERE template_id = ?`
        )
        .run(
          name,
          nextIsDefault ? 1 : 0,
          JSON.stringify(metadataContract),
          JSON.stringify(layoutStructure),
          templateId
        );

      return this.getById(templateId);
    });
  }

  /**
   * Endpoint 4: DELETE /api/v1/templates/{template_id}
   * Eliminación de Plantilla con Reasignación Híbrida
   */
  deleteTemplate(
    templateId: string,
    fallbackTemplateId?: string
  ): {
    deleted_template_id: string;
    reassigned_drafts_count: number;
    active_fallback_template_id: string;
  } {
    return runInTransaction(this.db, () => {
      const target = this.getById(templateId);

      // Invariante 1: 409 si es la última plantilla existente en el sistema
      const countRow = this.db.prepare('SELECT COUNT(*) as total FROM templates').get() as { total: number };
      if (countRow.total <= 1) {
        throw ApiError.conflict(
          'Operación bloqueada (Invariante 1): En todo momento debe existir al menos 1 plantilla registrada en el sistema.'
        );
      }

      // Obtener la plantilla disponible más reciente (distinta de la que se elimina)
      const mostRecentRow = this.db
        .prepare(
          `SELECT * FROM templates
           WHERE template_id != ?
           ORDER BY created_at DESC, template_id DESC
           LIMIT 1`
        )
        .get(templateId) as RawTemplateRow | undefined;

      if (!mostRecentRow) {
        throw ApiError.conflict('No existe una plantilla alternativa disponible para realizar la reasignación.');
      }

      let chosenFallbackId = mostRecentRow.template_id;

      // Validar fallback_template_id si fue enviado
      if (fallbackTemplateId !== undefined && fallbackTemplateId !== null && String(fallbackTemplateId).trim() !== '') {
        const cleanFallback = String(fallbackTemplateId).trim();
        if (cleanFallback === templateId) {
          throw ApiError.unprocessable('El "fallback_template_id" no puede ser la misma plantilla que se está eliminando.');
        }
        const existsFallback = this.findById(cleanFallback);
        if (!existsFallback) {
          throw ApiError.unprocessable(
            `La plantilla de respaldo especificada en fallback_template_id ("${cleanFallback}") no existe.`
          );
        }
        chosenFallbackId = existsFallback.template_id;
      }

      // Regla: Si no se envía fallback_template_id o si la plantilla eliminada era la plantilla por defecto,
      // reasigna automáticamente hacia la disponible (o fallback) y garantiza is_default = true.
      if (target.is_default) {
        // Si la plantilla eliminada era la plantilla por defecto, transferir is_default = true
        // Según especificación: si la plantilla eliminada era por defecto o no se envió fallback,
        // la plantilla de relevo recibe la bandera is_default = true.
        const newDefaultId =
          fallbackTemplateId && fallbackTemplateId.trim() !== ''
            ? chosenFallbackId
            : mostRecentRow.template_id;
        chosenFallbackId = newDefaultId;

        this.db.prepare('UPDATE templates SET is_default = 0').run();
        this.db.prepare('UPDATE templates SET is_default = 1 WHERE template_id = ?').run(chosenFallbackId);
      }

      // Reasignar todos los documentos en BORRADOR o EN_REVISION asociados a la plantilla eliminada
      const reassignResult = this.db
        .prepare(
          `UPDATE documents
           SET template_id = ?, updated_at = ?
           WHERE template_id = ? AND status IN ('BORRADOR', 'EN_REVISION')`
        )
        .run(chosenFallbackId, new Date().toISOString(), templateId);

      // Eliminar la plantilla
      this.db.prepare('DELETE FROM templates WHERE template_id = ?').run(templateId);

      // Verificación defensiva de Invariante 2: asegurar que exista exactamente 1 is_default = 1
      const defaultRow = this.db
        .prepare('SELECT template_id FROM templates WHERE is_default = 1 LIMIT 1')
        .get() as { template_id: string } | undefined;
      if (!defaultRow) {
        this.db
          .prepare('UPDATE templates SET is_default = 1 WHERE template_id = ?')
          .run(chosenFallbackId);
      }

      return {
        deleted_template_id: templateId,
        reassigned_drafts_count: Number(reassignResult.changes ?? 0),
        active_fallback_template_id: chosenFallbackId,
      };
    });
  }
}
