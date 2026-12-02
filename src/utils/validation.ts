import {
  BLOCK_TYPES,
  METADATA_FIELD_TYPES,
  TARGET_TYPES,
  type BlockType,
  type CanvasBlock,
  type LayoutStructure,
  type MetadataContractRule,
  type MetadataFieldType,
  type TargetType,
} from '../domain/types.ts';
import { ApiError } from './errors.ts';
import { generateUUIDv7, isValidUUID } from './uuidv7.ts';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function validateTemplateName(name: unknown): string {
  if (typeof name !== 'string' || name.trim().length < 3 || name.trim().length > 120) {
    throw ApiError.unprocessable('El campo "name" debe ser un texto alfanumérico entre 3 y 120 caracteres.');
  }
  return name.trim();
}

export function validateTitle(title: unknown): string {
  if (typeof title !== 'string' || title.trim().length < 5 || title.trim().length > 200) {
    throw ApiError.unprocessable('El campo "title" es obligatorio y debe tener una longitud entre 5 y 200 caracteres.');
  }
  return title.trim();
}

export function validateSlug(slug: unknown): string {
  if (typeof slug !== 'string' || !SLUG_REGEX.test(slug.trim())) {
    throw ApiError.unprocessable(
      'El campo "slug" debe cumplir el formato kebab-case estricto: ^[a-z0-9]+(?:-[a-z0-9]+)*$'
    );
  }
  return slug.trim();
}

export function validateTargetType(value: unknown, fieldName: string = 'target_type'): TargetType {
  if (typeof value !== 'string' || !TARGET_TYPES.includes(value as TargetType)) {
    throw ApiError.unprocessable(
      `El campo "${fieldName}" debe ser uno de los valores permitidos: ${TARGET_TYPES.join(', ')}.`
    );
  }
  return value as TargetType;
}

export function validateMetadataContract(contract: unknown): MetadataContractRule[] {
  if (!Array.isArray(contract) || contract.length === 0) {
    throw ApiError.unprocessable('El atributo "metadata_contract" debe ser una lista no vacía [1..N] de reglas.');
  }

  const seenKeys = new Set<string>();
  const normalized: MetadataContractRule[] = [];

  for (let i = 0; i < contract.length; i++) {
    const item = contract[i];
    if (!item || typeof item !== 'object') {
      throw ApiError.unprocessable(`La regla en metadata_contract[${i}] debe ser un objeto válido.`);
    }
    const rule = item as Record<string, unknown>;
    const fieldKey = typeof rule.field_key === 'string' ? rule.field_key.trim() : '';
    if (!fieldKey || !/^[a-zA-Z0-9_]+$/.test(fieldKey)) {
      throw ApiError.unprocessable(
        `metadata_contract[${i}].field_key debe ser un identificador alfanumérico/underscore no vacío.`
      );
    }
    if (seenKeys.has(fieldKey)) {
      throw ApiError.unprocessable(`metadata_contract contiene una clave duplicada: "${fieldKey}".`);
    }
    seenKeys.add(fieldKey);

    const expectedType = rule.expected_type;
    if (typeof expectedType !== 'string' || !METADATA_FIELD_TYPES.includes(expectedType as MetadataFieldType)) {
      throw ApiError.unprocessable(
        `metadata_contract[${i}].expected_type debe ser uno de: ${METADATA_FIELD_TYPES.join(', ')}.`
      );
    }

    if (typeof rule.is_required !== 'boolean') {
      throw ApiError.unprocessable(`metadata_contract[${i}].is_required debe ser un valor booleano primitivo.`);
    }

    normalized.push({
      field_key: fieldKey,
      expected_type: expectedType as MetadataFieldType,
      is_required: rule.is_required,
      ...(typeof rule.description === 'string' ? { description: rule.description } : {}),
    });
  }

  return normalized;
}

export function validateLayoutStructure(layout: unknown): LayoutStructure {
  if (!layout || typeof layout !== 'object' || Array.isArray(layout)) {
    throw ApiError.unprocessable('El campo "layout_structure" debe ser un objeto JSON válido.');
  }
  const obj = layout as Record<string, unknown>;
  if (!Array.isArray(obj.regions) || obj.regions.length === 0 || !obj.regions.every((r) => typeof r === 'string' && r.trim().length > 0)) {
    throw ApiError.unprocessable('El objeto "layout_structure" debe incluir una lista no vacía de "regions" (strings).');
  }
  return obj as LayoutStructure;
}

export function normalizeAndValidateCanvasBlocks(blocks: unknown): CanvasBlock[] {
  if (!Array.isArray(blocks) || blocks.length === 0) {
    throw ApiError.unprocessable('El atributo "canvas_blocks" debe ser una lista no vacía [1..N] de bloques.');
  }

  const normalized: CanvasBlock[] = blocks.map((raw, idx) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw ApiError.unprocessable(`El bloque en canvas_blocks[${idx}] debe ser un objeto válido.`);
    }
    const b = raw as Record<string, unknown>;
    const blockType = b.block_type;
    if (typeof blockType !== 'string' || !BLOCK_TYPES.includes(blockType as BlockType)) {
      throw ApiError.unprocessable(
        `canvas_blocks[${idx}].block_type ("${String(blockType)}") no es válido. Permitidos: ${BLOCK_TYPES.join(', ')}.`
      );
    }

    const orderIndex = b.order_index !== undefined ? Number(b.order_index) : idx + 1;
    if (!Number.isInteger(orderIndex) || orderIndex < 1) {
      throw ApiError.unprocessable(`canvas_blocks[${idx}].order_index debe ser un entero positivo (>= 1).`);
    }

    if (!b.content_payload || typeof b.content_payload !== 'object' || Array.isArray(b.content_payload)) {
      throw ApiError.unprocessable(`canvas_blocks[${idx}].content_payload debe ser un objeto JSON válido.`);
    }

    let styleConfig: Record<string, unknown> | undefined = undefined;
    if (b.style_config !== undefined && b.style_config !== null) {
      if (typeof b.style_config !== 'object' || Array.isArray(b.style_config)) {
        throw ApiError.unprocessable(`canvas_blocks[${idx}].style_config debe ser un objeto JSON opcional.`);
      }
      styleConfig = b.style_config as Record<string, unknown>;
    }

    const blockId =
      typeof b.block_id === 'string' && isValidUUID(b.block_id) ? b.block_id : generateUUIDv7();

    return {
      block_id: blockId,
      block_type: blockType as BlockType,
      order_index: orderIndex,
      content_payload: b.content_payload as Record<string, unknown>,
      ...(styleConfig ? { style_config: styleConfig } : {}),
    };
  });

  // Sort by order_index and ensure sequential positive indices 1..N
  normalized.sort((a, b) => a.order_index - b.order_index);
  normalized.forEach((block, i) => {
    block.order_index = i + 1;
  });

  return normalized;
}

/**
 * Extracts all readable textual content from canvas_blocks to verify non-empty text
 * when submitting a document to the Expert Review Agent (Endpoint #9).
 */
export function extractTextFromCanvasBlocks(blocks: CanvasBlock[]): string {
  const chunks: string[] = [];

  function walk(val: unknown): void {
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed.length > 0) chunks.push(trimmed);
    } else if (Array.isArray(val)) {
      for (const item of val) walk(item);
    } else if (val && typeof val === 'object') {
      for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
        // Ignore pure technical styling/image path keys when checking textual prose
        if (['image', 'img', 'url', 'href', 'icon', 'language', 'id'].includes(k)) continue;
        walk(v);
      }
    }
  }

  for (const block of blocks) {
    walk(block.content_payload);
  }

  return chunks.join(' ').trim();
}

/**
 * Validates metadata_values against a Template or FrozenTemplate metadata_contract.
 * If enforceRequired is true (e.g. during Publish or editing a PUBLICADO document),
 * 100% of rules with is_required == true must be present and valid.
 */
export function validateMetadataValuesAgainstContract(
  metadataValues: Record<string, unknown> | null | undefined,
  contract: MetadataContractRule[],
  enforceRequired: boolean
): Record<string, unknown> {
  const values = metadataValues ?? {};
  if (typeof values !== 'object' || Array.isArray(values)) {
    throw ApiError.unprocessable('El campo "metadata_values" debe ser un objeto JSON clave-valor.');
  }

  const missingRequired: string[] = [];
  const typeErrors: string[] = [];

  for (const rule of contract) {
    const val = values[rule.field_key];
    const isMissing =
      val === undefined ||
      val === null ||
      (typeof val === 'string' && val.trim().length === 0);

    if (isMissing) {
      if (enforceRequired && rule.is_required) {
        missingRequired.push(rule.field_key);
      }
      continue;
    }

    // Validate expected_type
    switch (rule.expected_type) {
      case 'STRING':
        if (typeof val !== 'string' || val.trim().length === 0) {
          typeErrors.push(`"${rule.field_key}" debe ser de tipo STRING no vacío.`);
        }
        break;
      case 'INT':
        if (typeof val !== 'number' || !Number.isInteger(val)) {
          typeErrors.push(`"${rule.field_key}" debe ser de tipo INT (entero).`);
        }
        break;
      case 'BOOLEAN':
        if (typeof val !== 'boolean') {
          typeErrors.push(`"${rule.field_key}" debe ser de tipo BOOLEAN.`);
        }
        break;
      case 'ARRAY':
        if (!Array.isArray(val)) {
          typeErrors.push(`"${rule.field_key}" debe ser de tipo ARRAY.`);
        }
        break;
      case 'OBJECT':
        if (typeof val !== 'object' || Array.isArray(val)) {
          typeErrors.push(`"${rule.field_key}" debe ser de tipo OBJECT.`);
        }
        break;
    }
  }

  if (missingRequired.length > 0 || typeErrors.length > 0) {
    const messages: string[] = [];
    if (missingRequired.length > 0) {
      messages.push(`Faltan campos obligatorios del metadata_contract: [${missingRequired.join(', ')}].`);
    }
    if (typeErrors.length > 0) {
      messages.push(`Errores de tipo en metadata_values: ${typeErrors.join(' ')}`);
    }
    throw ApiError.unprocessable(messages.join(' '), {
      missing_required_fields: missingRequired,
      type_errors: typeErrors,
    });
  }

  return values;
}
