import type { CanvasBlock, Document, ReviewFinding, ReviewReport } from '../domain/types.ts';
import { generateUUIDv7 } from '../utils/uuidv7.ts';

/**
 * Vecino Prioridad 1: Agente Experto de Revisión (Productor / Soporte)
 * Audita erratas tipográficas, bloques incompletos y estructura editorial de un Document en EN_REVISION.
 */
export class ExpertReviewAgent {
  /**
   * Analiza los bloques del lienzo y emite un dictamen ReviewReport estructurado.
   */
  static auditDocument(doc: Document): ReviewReport {
    const findings: ReviewFinding[] = [];

    // Reglas de auditoría ortográfica y estructural
    const commonTypos: Array<{ pattern: RegExp; fix: string }> = [
      { pattern: /\bhabia\b/i, fix: 'Falta tilde en "había".' },
      { pattern: /\bmas\s+importante\b/i, fix: 'Falta tilde diacrítica en "más importante".' },
      { pattern: /\bdesarollo\b/i, fix: 'Errata tipográfica: "desarollo" -> "desarrollo".' },
      { pattern: /\blading\b/i, fix: 'Posible errata en inglés: "lading" -> "landing".' },
      { pattern: /\baplicacion\b/i, fix: 'Falta tilde en "aplicación".' },
      { pattern: /\btecnica\b/i, fix: 'Falta tilde en "técnica".' },
      { pattern: /\bpagina\b/i, fix: 'Falta tilde en "página".' },
      { pattern: /\bTODO\b/, fix: 'Se detectó marcador "TODO" pendiente de completar antes de publicar.' },
      { pattern: /\bFIXME\b/, fix: 'Se detectó marcador "FIXME" sin resolver.' },
    ];

    doc.canvas_blocks.forEach((block: CanvasBlock, index: number) => {
      const lineNum = index + 1;
      const payload = block.content_payload ?? {};
      const serialized = JSON.stringify(payload);

      // 1. Verificar erratas tipográficas comunes
      for (const typo of commonTypos) {
        if (typo.pattern.test(serialized)) {
          findings.push({
            line: lineNum,
            block_id: block.block_id,
            severity: 'WARNING',
            issue: `Errata detectada en bloque #${lineNum} (${block.block_type}): ${typo.fix}`,
            suggestion: typo.fix,
          });
        }
      }

      // 2. Reglas estructurales por tipo de bloque
      if (block.block_type === 'CODE') {
        const code = typeof payload.code === 'string' ? payload.code.trim() : '';
        const language = typeof payload.language === 'string' ? payload.language.trim() : '';
        if (!language) {
          findings.push({
            line: lineNum,
            block_id: block.block_id,
            severity: 'WARNING',
            issue: `Bloque CODE en posición #${lineNum} no especifica atributo "language" para resaltado sintáctico.`,
            suggestion: 'Agrega "language" (ej. "typescript", "rust", "java", "sql").',
          });
        }
        if (code.length < 5) {
          findings.push({
            line: lineNum,
            block_id: block.block_id,
            severity: 'ERROR',
            issue: `Bloque CODE en posición #${lineNum} contiene un fragmento demasiado corto o vacío.`,
            suggestion: 'Incluye un ejemplo de código funcional.',
          });
        }
      }

      if (block.block_type === 'PARAGRAPH') {
        const text = typeof payload.text === 'string' ? payload.text.trim() : '';
        if (text.length > 0 && text.length < 25) {
          findings.push({
            line: lineNum,
            block_id: block.block_id,
            severity: 'SUGGESTION',
            issue: `Párrafo en bloque #${lineNum} es muy breve (${text.length} caracteres).`,
            suggestion: 'Desarrolla la idea técnica con mayor profundidad o combínalo con el bloque adyacente.',
          });
        }
      }

      if (block.block_type === 'HEADING') {
        const text = typeof payload.text === 'string' ? payload.text.trim() : '';
        if (text.endsWith('.')) {
          findings.push({
            line: lineNum,
            block_id: block.block_id,
            severity: 'SUGGESTION',
            issue: `Encabezado en bloque #${lineNum} termina en punto final ("${text}").`,
            suggestion: 'Por estilo editorial, evita el punto final en encabezados.',
          });
        }
      }
    });

    // 3. Verificar coherencia de inicio en DEV_BLOG
    if (
      doc.content_type === 'DEV_BLOG' &&
      doc.canvas_blocks.length > 0 &&
      !['HEADING', 'CASE_HERO'].includes(doc.canvas_blocks[0].block_type)
    ) {
      findings.push({
        line: 1,
        block_id: doc.canvas_blocks[0].block_id,
        severity: 'SUGGESTION',
        issue: 'El artículo de blog no inicia con un bloque CASE_HERO o HEADING principal.',
        suggestion: 'Inserta un bloque CASE_HERO o HEADING en order_index = 1 para mejorar la jerarquía visual.',
      });
    }

    return {
      report_id: generateUUIDv7(),
      findings,
      audited_at: new Date().toISOString(),
    };
  }
}
