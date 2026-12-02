import type { CanvasBlock, Document, PreviewRenderedEvent } from '../domain/types.ts';

function escapeHtml(str: unknown): string {
  const s = String(str ?? '');
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Vecino Prioridad 2: Servidor de Previsualización en Tiempo Real (Soporte Tiempo Real)
 * Renderiza al instante deltas de canvas_blocks y metadata_values sin persistir estado,
 * replicando la estética visual del portafolio Astro de Diego Cortés Hernandez.
 */
export class RealtimePreviewRenderer {
  static renderBlock(block: CanvasBlock): string {
    const p = block.content_payload ?? {};
    const style = block.style_config ?? {};
    const align = typeof style.alignment === 'string' ? style.alignment : 'left';
    const padTop = typeof style.padding_top === 'number' ? `${style.padding_top}px` : '16px';

    switch (block.block_type) {
      case 'HERO_SECTION':
        return `
          <section class="pv-block pv-hero" style="text-align:${escapeHtml(align)};padding-top:${padTop}">
            <div class="pv-eyebrow">${escapeHtml(p.tagline_top || '/ it student & developer — A place to stay_')}</div>
            <h1 class="pv-hero-name">${escapeHtml(p.name || 'Diego Cortés Hernandez')}</h1>
            <div class="pv-hero-role">${escapeHtml(p.role || 'IT Student')}</div>
            <p class="pv-hero-quote">${escapeHtml(p.tagline || "All that you touch and All that you see — It's made by me")}</p>
            <div class="pv-hero-actions">
              <span class="pv-btn pv-btn-primary">${escapeHtml(p.primary_cta || 'View projects →')}</span>
              <span class="pv-btn pv-btn-ghost">${escapeHtml(p.secondary_cta || 'Get in touch ↗')}</span>
            </div>
          </section>
        `;

      case 'ABOUT_SECTION': {
        const tools = Array.isArray(p.tools) ? p.tools : ['TypeScript', 'Astro', 'Java', 'Python', 'SQL', 'React'];
        return `
          <section class="pv-block pv-about">
            <div class="pv-eyebrow">${escapeHtml(p.eyebrow || '/ a little about me')}</div>
            <h2 class="pv-section-title">${escapeHtml(p.heading || 'Building ideas. Making them real.')}</h2>
            <p class="pv-prose">${escapeHtml(p.bio || '')}</p>
            <div class="pv-chips">
              ${tools.map((t) => `<span class="pv-chip">${escapeHtml(t)}</span>`).join('')}
            </div>
          </section>
        `;
      }

      case 'PROJECTS_SHOWCASE': {
        const items = Array.isArray(p.projects) ? (p.projects as Array<Record<string, unknown>>) : [];
        return `
          <section class="pv-block pv-projects">
            <div class="pv-eyebrow">/ selected work</div>
            <h2 class="pv-section-title">${escapeHtml(p.heading || 'Ideas, projects and code.')}</h2>
            <div class="pv-grid">
              ${items
                .map(
                  (proj) => `
                  <article class="pv-card">
                    <div class="pv-card-cat">${escapeHtml(proj.category || '/ project')}</div>
                    <h3 class="pv-card-title">${escapeHtml(proj.title || 'Untitled')}</h3>
                    <p class="pv-card-desc">${escapeHtml(proj.description || '')}</p>
                  </article>
                `
                )
                .join('')}
            </div>
          </section>
        `;
      }

      case 'CREDENTIALS_SECTION': {
        const certs = Array.isArray(p.certificates) ? (p.certificates as Array<Record<string, unknown>>) : [];
        return `
          <section class="pv-block pv-credentials">
            <div class="pv-eyebrow">/ credentials &amp; experience</div>
            <h2 class="pv-section-title">${escapeHtml(p.heading || 'Certs, experience & key learnings.')}</h2>
            <div class="pv-grid">
              ${certs
                .map(
                  (c) => `
                  <div class="pv-card pv-card-compact">
                    <span class="pv-badge">${escapeHtml(c.issuer || 'Academy')}</span>
                    <h4>${escapeHtml(c.title || '')}</h4>
                    <small>${escapeHtml(c.issued || '')}</small>
                  </div>
                `
                )
                .join('')}
            </div>
          </section>
        `;
      }

      case 'CONTACT_SECTION':
        return `
          <section class="pv-block pv-contact">
            <div class="pv-eyebrow">/ let's connect</div>
            <h2 class="pv-section-title">${escapeHtml(p.heading || "Let's build something together.")}</h2>
            <p class="pv-prose">${escapeHtml(p.lead || '')}</p>
            <div class="pv-meta-pill">Inbox: ${escapeHtml(p.email || '253420@it2id.upchiapas.edu.mx')}</div>
          </section>
        `;

      case 'CASE_HERO':
        return `
          <header class="pv-block pv-case-hero">
            <div class="pv-case-meta">
              <span>${escapeHtml(p.category || '/ full-stack')}</span>
              <span>•</span>
              <time>${escapeHtml(p.date || '2026')}</time>
            </div>
            <h1 class="pv-hero-name">${escapeHtml(p.title || '')} <em>${escapeHtml(p.subtitle || '')}</em></h1>
            <p class="pv-prose">${escapeHtml(p.lead || '')}</p>
          </header>
        `;

      case 'OVERVIEW_SECTION':
      case 'FACTS_GRID': {
        const facts = Array.isArray(p.facts) ? (p.facts as Array<Record<string, unknown>>) : [];
        return `
          <section class="pv-block">
            <div class="pv-eyebrow">${escapeHtml(p.eyebrow || '/ overview')}</div>
            <h2 class="pv-section-title">${escapeHtml(p.heading || '')}</h2>
            <p class="pv-prose">${escapeHtml(p.text || '')}</p>
            ${
              facts.length > 0
                ? `<div class="pv-facts-row">
                    ${facts
                      .map(
                        (f) => `<div class="pv-fact"><span>&gt; ${escapeHtml(f.key)}_</span><strong>${escapeHtml(f.val)}</strong></div>`
                      )
                      .join('')}
                  </div>`
                : ''
            }
          </section>
        `;
      }

      case 'TIMELINE_SECTION': {
        const phases = Array.isArray(p.phases) ? (p.phases as Array<Record<string, unknown>>) : [];
        return `
          <section class="pv-block">
            <div class="pv-eyebrow">/ timeline</div>
            <h2 class="pv-section-title">${escapeHtml(p.heading || 'The development process.')}</h2>
            <div class="pv-timeline">
              ${phases
                .map(
                  (ph) => `
                  <div class="pv-timeline-item">
                    <span class="pv-phase-tag">${escapeHtml(ph.phase || 'Phase')}</span>
                    <h4>${escapeHtml(ph.title || '')}</h4>
                    <p>${escapeHtml(ph.desc || '')}</p>
                  </div>
                `
                )
                .join('')}
            </div>
          </section>
        `;
      }

      case 'CHALLENGE_CARDS': {
        const cards = Array.isArray(p.cards) ? (p.cards as Array<Record<string, unknown>>) : [];
        return `
          <section class="pv-block">
            <div class="pv-eyebrow">/ challenges &amp; learnings</div>
            <h2 class="pv-section-title">${escapeHtml(p.heading || 'What I learned.')}</h2>
            <div class="pv-grid">
              ${cards
                .map(
                  (c) => `
                  <div class="pv-card">
                    <h4>${escapeHtml(c.title || '')}</h4>
                    <p>${escapeHtml(c.text || '')}</p>
                  </div>
                `
                )
                .join('')}
            </div>
          </section>
        `;
      }

      case 'HEADING': {
        const level = Number(p.level) === 1 ? 'h1' : Number(p.level) === 3 ? 'h3' : 'h2';
        return `<${level} class="pv-block pv-heading" style="text-align:${escapeHtml(align)};padding-top:${padTop}">${escapeHtml(p.text || '')}</${level}>`;
      }

      case 'PARAGRAPH':
        return `<p class="pv-block pv-prose" style="text-align:${escapeHtml(align)};padding-top:${padTop}">${escapeHtml(p.text || '')}</p>`;

      case 'CODE':
        return `
          <div class="pv-block pv-code-wrap" style="padding-top:${padTop}">
            <div class="pv-code-header">
              <span>${escapeHtml(p.language || 'plaintext')}</span>
              <span>block #${block.order_index}</span>
            </div>
            <pre class="pv-code"><code>${escapeHtml(p.code || '')}</code></pre>
          </div>
        `;

      default:
        return `
          <div class="pv-block pv-generic">
            <div class="pv-eyebrow">[${escapeHtml(block.block_type)} • #${block.order_index}]</div>
            <pre class="pv-code">${escapeHtml(JSON.stringify(p, null, 2))}</pre>
          </div>
        `;
    }
  }

  static renderDocumentPreview(
    sessionId: string,
    baseDoc: Document,
    deltaBlocks?: CanvasBlock[],
    deltaMetadata?: Record<string, unknown>
  ): PreviewRenderedEvent {
    const blocks = deltaBlocks && deltaBlocks.length > 0 ? deltaBlocks : baseDoc.canvas_blocks;
    const mergedMeta = {
      ...(baseDoc.metadata_values ?? {}),
      ...(deltaMetadata ?? {}),
    };

    const sortedBlocks = [...blocks].sort((a, b) => a.order_index - b.order_index);
    const bodyHtml = sortedBlocks.map((b) => RealtimePreviewRenderer.renderBlock(b)).join('\n');

    const metaPills = Object.entries(mergedMeta)
      .map(([k, v]) => `<span class="pv-meta-tag"><b>${escapeHtml(k)}:</b> ${escapeHtml(typeof v === 'object' ? JSON.stringify(v) : v)}</span>`)
      .join('');

    const html = `
      <div class="pv-canvas-root" data-content-type="${escapeHtml(baseDoc.content_type)}">
        <div class="pv-doc-banner">
          <div>
            <span class="pv-type-badge">${escapeHtml(baseDoc.content_type)}</span>
            <strong>${escapeHtml(baseDoc.title)}</strong>
            <code>/${escapeHtml(baseDoc.slug)}</code>
          </div>
          <span class="pv-status-badge pv-status-${escapeHtml(baseDoc.status)}">${escapeHtml(baseDoc.status)}</span>
        </div>
        ${metaPills ? `<div class="pv-meta-bar">${metaPills}</div>` : ''}
        <div class="pv-blocks-stream">
          ${bodyHtml}
        </div>
      </div>
    `;

    return {
      session_id: sessionId,
      rendered_preview_payload: {
        html,
        document_id: baseDoc.document_id,
        title: baseDoc.title,
        slug: baseDoc.slug,
        content_type: baseDoc.content_type,
        status: baseDoc.status,
        blocks_count: sortedBlocks.length,
        metadata_values: mergedMeta,
      },
      sync_timestamp: new Date().toISOString(),
    };
  }
}
