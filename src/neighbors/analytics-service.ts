import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { Document, MetricSnapshot, PostLifecycleStage } from '../domain/types.ts';
import { ApiError } from '../utils/errors.ts';
import { generateUUIDv7 } from '../utils/uuidv7.ts';

export const METRICS_COLLECTOR_URL =
  process.env.METRICS_COLLECTOR_URL ||
  process.env.METRICS_SERVICE_URL ||
  'http://127.0.0.1:8000';

const IP_HASH_SALT = process.env.IP_HASH_SALT || 'diego-cms-privacy-salt-v1';

const BOT_UA_REGEX =
  /(bot|crawler|spider|slurp|bingpreview|gptbot|chatgpt|claudebot|anthropic|perplexity|oai-searchbot|google-extended|bytespider|curl|python-requests|httpclient|lighthouse|headlesschrome)/i;

export interface EnrichedMetricSnapshot extends MetricSnapshot {
  provider?: string;
  collector_url?: string;
  site_slug?: string;
  ai_agents_detected?: number;
  bot_traffic_bp?: number;
}

export interface TelemetryCollectInput {
  event_id?: string;
  site_slug: string;
  document_id?: string;
  doc_slug?: string;
  page_path: string;
  dwell_sec?: number;
  referrer?: string;
  client_ip?: string;
  user_agent?: string;
}

export interface RealtimeOverview {
  total_views: number;
  unique_visitors: number;
  active_visitors_5m: number;
  avg_dwell_time_sec: number;
  bots_detected: number;
  by_site: {
    landing: { views: number; unique_visitors: number };
    blog: { views: number; unique_visitors: number };
  };
  top_pages: Array<{
    site_slug: string;
    page_path: string;
    doc_slug: string | null;
    views: number;
    unique_visitors: number;
    avg_dwell_sec: number;
    last_visit: string;
  }>;
  recent_events: Array<{
    event_id: string;
    site_slug: string;
    page_path: string;
    doc_slug: string | null;
    dwell_sec: number;
    is_bot: boolean;
    referrer: string | null;
    created_at: string;
  }>;
  updated_at: string;
}

/**
 * Servicio de Analítica en Tiempo Real (SQLite persistente + pasamanos opcional a metrics-collector-retriever :8000).
 * Cero cifras inventadas: toda métrica proviene de visitas reales registradas desde la Landing Page y el Dev Blog.
 */
export class AnalyticsNeighborService {
  /**
   * Anonimiza visitante sin cookies usando hash SHA-256 (IP + User-Agent + fecha diaria + salt).
   */
  private static hashVisitor(ip: string, ua: string, dayIso: string): string {
    return crypto
      .createHash('sha256')
      .update(`${ip}|${ua}|${dayIso}|${IP_HASH_SALT}`)
      .digest('hex')
      .slice(0, 24);
  }

  /**
   * Registra una visita real o actualiza el tiempo de permanencia (dwell_sec) de una visita activa.
   */
  static recordEvent(
    db: DatabaseSync,
    input: TelemetryCollectInput
  ): { event_id: string; recorded: boolean; document_id: string | null } {
    const now = new Date();
    const nowIso = now.toISOString();
    const dayIso = nowIso.slice(0, 10);

    const rawSite = String(input.site_slug || '').trim().toLowerCase();
    const siteSlug = rawSite.includes('landing') ? 'diego-landing-cv' : 'diego-dev-blog';
    const pagePath = String(input.page_path || '/').trim().slice(0, 260) || '/';
    const dwellSec = Math.max(0, Math.min(7200, Math.round(Number(input.dwell_sec || 0))));
    const ua = String(input.user_agent || '');
    const ip = String(input.client_ip || 'unknown');
    const isBot = BOT_UA_REGEX.test(ua) ? 1 : 0;
    const referrer = input.referrer ? String(input.referrer).slice(0, 300) : null;
    const visitorHash = this.hashVisitor(ip, ua, dayIso);

    // Si es un heartbeat / actualización de dwell_sec de un event_id ya registrado, solo actualizar dwell_sec
    const incomingEventId =
      typeof input.event_id === 'string' && input.event_id.trim().length >= 8
        ? input.event_id.trim().slice(0, 64)
        : null;

    if (incomingEventId) {
      const existing = db
        .prepare('SELECT event_id, document_id, dwell_sec FROM analytics_events WHERE event_id = ?')
        .get(incomingEventId) as { event_id: string; document_id: string | null; dwell_sec: number } | undefined;

      if (existing) {
        const nextDwell = Math.max(existing.dwell_sec, dwellSec);
        db.prepare('UPDATE analytics_events SET dwell_sec = ? WHERE event_id = ?').run(
          nextDwell,
          incomingEventId
        );
        return { event_id: incomingEventId, recorded: true, document_id: existing.document_id };
      }
    }

    // Resolver document_id y doc_slug a partir del slug o la ruta visitada
    let resolvedDocId: string | null = input.document_id ? String(input.document_id).trim() : null;
    let resolvedSlug: string | null = input.doc_slug ? String(input.doc_slug).trim() : null;

    if (!resolvedSlug && pagePath.startsWith('/blog/')) {
      const seg = pagePath.replace(/^\/blog\//, '').split(/[/?#]/)[0];
      if (seg && seg !== 'live') resolvedSlug = decodeURIComponent(seg);
    }

    if (!resolvedDocId && resolvedSlug) {
      const row = db
        .prepare('SELECT document_id, slug FROM documents WHERE slug = ? LIMIT 1')
        .get(resolvedSlug) as { document_id: string; slug: string } | undefined;
      if (row) {
        resolvedDocId = row.document_id;
        resolvedSlug = row.slug;
      }
    }

    if (!resolvedDocId && siteSlug === 'diego-landing-cv' && (pagePath === '/' || pagePath === '/index.html')) {
      const landingRow = db
        .prepare("SELECT document_id, slug FROM documents WHERE content_type = 'LANDING_CV' ORDER BY updated_at DESC LIMIT 1")
        .get() as { document_id: string; slug: string } | undefined;
      if (landingRow) {
        resolvedDocId = landingRow.document_id;
        resolvedSlug = landingRow.slug;
      }
    }

    const eventId = incomingEventId || generateUUIDv7();

    db.prepare(
      `INSERT INTO analytics_events
        (event_id, site_slug, document_id, doc_slug, page_path, visitor_hash, dwell_sec, is_bot, referrer, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      eventId,
      siteSlug,
      resolvedDocId,
      resolvedSlug,
      pagePath,
      visitorHash,
      dwellSec,
      isBot,
      referrer,
      nowIso
    );

    // Reenvío opcional en segundo plano hacia metrics-collector-retriever (:8000) si está activo
    if (METRICS_COLLECTOR_URL && !METRICS_COLLECTOR_URL.includes('127.0.0.1:8000')) {
      fetch(`${METRICS_COLLECTOR_URL}/v1/collect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          site_slug: siteSlug,
          document_id: resolvedDocId,
          doc_slug: resolvedSlug,
          page_path: pagePath,
          dwell_sec: dwellSec,
          referrer,
        }),
        signal: AbortSignal.timeout(1200),
      }).catch(() => { });
    }

    return { event_id: eventId, recorded: true, document_id: resolvedDocId };
  }

  /**
   * Calcula métricas 100% REALES desde SQLite (analytics_events) para un documento específico.
   */
  static queryLocalRealMetrics(
    db: DatabaseSync,
    doc: Document,
    query: { date_from?: string; date_to?: string; simulate_timeout?: string }
  ): EnrichedMetricSnapshot {
    if (query.simulate_timeout === 'true' || query.simulate_timeout === '1') {
      throw ApiError.gatewayTimeout(
        'El Servicio de Consultas Analíticas vecino (metrics-collector-retriever :8000) excedió el umbral máximo de espera de 15 segundos (504 Gateway Timeout).'
      );
    }

    const conditions: string[] = ['(document_id = ? OR doc_slug = ?)'];
    const params: Array<string> = [doc.document_id, doc.slug];

    if (query.date_from) {
      conditions.push('created_at >= ?');
      params.push(`${query.date_from}T00:00:00.000Z`);
    }
    if (query.date_to) {
      conditions.push('created_at <= ?');
      params.push(`${query.date_to}T23:59:59.999Z`);
    }

    const where = conditions.join(' AND ');
    const agg = db
      .prepare(
        `SELECT
           COUNT(*) AS views_total,
           COUNT(DISTINCT visitor_hash) AS unique_visitors,
           COALESCE(ROUND(AVG(CASE WHEN dwell_sec > 0 THEN dwell_sec END)), 0) AS avg_dwell_time_sec,
           SUM(CASE WHEN dwell_sec < 10 THEN 1 ELSE 0 END) AS short_visits,
           SUM(CASE WHEN is_bot = 1 THEN 1 ELSE 0 END) AS bot_visits
         FROM analytics_events
         WHERE ${where}`
      )
      .get(...params) as {
        views_total: number;
        unique_visitors: number;
        avg_dwell_time_sec: number;
        short_visits: number | null;
        bot_visits: number | null;
      };

    const viewsTotal = Number(agg?.views_total || 0);
    const uniqueVisitors = Number(agg?.unique_visitors || 0);
    const avgDwellTimeSec = Number(agg?.avg_dwell_time_sec || 0);
    const shortVisits = Number(agg?.short_visits || 0);
    const botVisits = Number(agg?.bot_visits || 0);
    const bounceRateBp = viewsTotal > 0 ? Math.round((shortVisits / viewsTotal) * 10000) : 0;
    const botTrafficBp = viewsTotal > 0 ? Math.round((botVisits / viewsTotal) * 10000) : 0;

    const isLanding = doc.content_type === 'LANDING_CV';
    let stage: PostLifecycleStage = 'LANZAMIENTO';
    if (doc.status === 'ARCHIVADO') {
      stage = 'DECLIVE';
    } else if (viewsTotal >= 100) {
      stage = isLanding ? 'EVERGREEN' : 'MADUREZ';
    } else if (viewsTotal > 0) {
      stage = 'CRECIMIENTO';
    }

    return {
      document_id: doc.document_id,
      metric_reference_id: generateUUIDv7(),
      views_total: viewsTotal,
      unique_visitors: uniqueVisitors,
      avg_dwell_time_sec: avgDwellTimeSec,
      bounce_rate_bp: bounceRateBp,
      conversion_rate_bp: 0,
      ad_impressions: 0,
      post_lifecycle_stage: stage,
      provider: 'cms-realtime-sqlite (real)',
      collector_url: METRICS_COLLECTOR_URL,
      site_slug: isLanding ? 'diego-landing-cv' : 'diego-dev-blog',
      ai_agents_detected: botVisits,
      bot_traffic_bp: botTrafficBp,
    };
  }

  /**
   * Panorama completo en tiempo real (Landing + Dev Blog): totales, activos últimos 5 min, top páginas y feed en vivo.
   */
  static getRealtimeOverview(db: DatabaseSync): RealtimeOverview {
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();

    const totals = db
      .prepare(
        `SELECT
           COUNT(*) AS total_views,
           COUNT(DISTINCT visitor_hash) AS unique_visitors,
           COALESCE(ROUND(AVG(CASE WHEN dwell_sec > 0 THEN dwell_sec END)), 0) AS avg_dwell_time_sec,
           SUM(CASE WHEN is_bot = 1 THEN 1 ELSE 0 END) AS bots_detected
         FROM analytics_events`
      )
      .get() as {
        total_views: number;
        unique_visitors: number;
        avg_dwell_time_sec: number;
        bots_detected: number | null;
      };

    const activeRow = db
      .prepare('SELECT COUNT(DISTINCT visitor_hash) AS active_count FROM analytics_events WHERE created_at >= ?')
      .get(fiveMinAgo) as { active_count: number };

    const siteRows = db
      .prepare(
        `SELECT site_slug, COUNT(*) AS views, COUNT(DISTINCT visitor_hash) AS unique_visitors
         FROM analytics_events
         GROUP BY site_slug`
      )
      .all() as Array<{ site_slug: string; views: number; unique_visitors: number }>;

    const landingStats = siteRows.find((r) => r.site_slug === 'diego-landing-cv');
    const blogStats = siteRows.find((r) => r.site_slug === 'diego-dev-blog');

    const topPages = db
      .prepare(
        `SELECT
           site_slug,
           page_path,
           MAX(doc_slug) AS doc_slug,
           COUNT(*) AS views,
           COUNT(DISTINCT visitor_hash) AS unique_visitors,
           COALESCE(ROUND(AVG(CASE WHEN dwell_sec > 0 THEN dwell_sec END)), 0) AS avg_dwell_sec,
           MAX(created_at) AS last_visit
         FROM analytics_events
         GROUP BY site_slug, page_path
         ORDER BY views DESC, last_visit DESC
         LIMIT 15`
      )
      .all() as RealtimeOverview['top_pages'];

    const recentRows = db
      .prepare(
        `SELECT event_id, site_slug, page_path, doc_slug, dwell_sec, is_bot, referrer, created_at
         FROM analytics_events
         ORDER BY created_at DESC
         LIMIT 20`
      )
      .all() as Array<{
        event_id: string;
        site_slug: string;
        page_path: string;
        doc_slug: string | null;
        dwell_sec: number;
        is_bot: number;
        referrer: string | null;
        created_at: string;
      }>;

    return {
      total_views: Number(totals?.total_views || 0),
      unique_visitors: Number(totals?.unique_visitors || 0),
      active_visitors_5m: Number(activeRow?.active_count || 0),
      avg_dwell_time_sec: Number(totals?.avg_dwell_time_sec || 0),
      bots_detected: Number(totals?.bots_detected || 0),
      by_site: {
        landing: {
          views: Number(landingStats?.views || 0),
          unique_visitors: Number(landingStats?.unique_visitors || 0),
        },
        blog: {
          views: Number(blogStats?.views || 0),
          unique_visitors: Number(blogStats?.unique_visitors || 0),
        },
      },
      top_pages: topPages.map((p) => ({
        site_slug: p.site_slug,
        page_path: p.page_path,
        doc_slug: p.doc_slug || null,
        views: Number(p.views || 0),
        unique_visitors: Number(p.unique_visitors || 0),
        avg_dwell_sec: Number(p.avg_dwell_sec || 0),
        last_visit: p.last_visit,
      })),
      recent_events: recentRows.map((r) => ({
        event_id: r.event_id,
        site_slug: r.site_slug,
        page_path: r.page_path,
        doc_slug: r.doc_slug || null,
        dwell_sec: Number(r.dwell_sec || 0),
        is_bot: Boolean(r.is_bot),
        referrer: r.referrer || null,
        created_at: r.created_at,
      })),
      updated_at: new Date().toISOString(),
    };
  }

  /**
   * Consulta en vivo a `metrics-collector-retriever` (:8000) si está disponible;
   * si no está encendido, devuelve las métricas REALES almacenadas en SQLite (nunca datos inventados).
   */
  static async queryRealtimeMetricsAsync(
    db: DatabaseSync,
    doc: Document,
    query: { date_from?: string; date_to?: string; simulate_timeout?: string }
  ): Promise<EnrichedMetricSnapshot> {
    if (query.simulate_timeout === 'true' || query.simulate_timeout === '1') {
      throw ApiError.gatewayTimeout(
        'El Servicio de Consultas Analíticas vecino (metrics-collector-retriever :8000) excedió el umbral máximo de espera de 15 segundos (504 Gateway Timeout).'
      );
    }

    const localReal = this.queryLocalRealMetrics(db, doc, query);
    const isLanding = doc.content_type === 'LANDING_CV';
    const siteSlug = isLanding ? 'diego-landing-cv' : 'diego-dev-blog';

    if (METRICS_COLLECTOR_URL) {
      const url = new URL(
        `/api/v1/documents/${encodeURIComponent(doc.document_id)}/metrics`,
        METRICS_COLLECTOR_URL
      );
      url.searchParams.set('slug', doc.slug);
      url.searchParams.set('site_slug', siteSlug);
      if (query.date_from) url.searchParams.set('date_from', query.date_from);
      if (query.date_to) url.searchParams.set('date_to', query.date_to);

      try {
        const res = await fetch(url.toString(), {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(1200),
        });

        if (res.status === 504) {
          throw ApiError.gatewayTimeout(
            'metrics-collector-retriever (:8000) reportó 504 Gateway Timeout.'
          );
        }

        if (res.ok) {
          const remote = (await res.json()) as Record<string, unknown>;
          return {
            document_id: String(remote.document_id || doc.document_id),
            metric_reference_id: String(remote.metric_reference_id || generateUUIDv7()),
            views_total: Number(remote.views_total ?? localReal.views_total),
            unique_visitors: Number(remote.unique_visitors ?? localReal.unique_visitors),
            avg_dwell_time_sec: Number(remote.avg_dwell_time_sec ?? localReal.avg_dwell_time_sec),
            bounce_rate_bp: Number(remote.bounce_rate_bp ?? localReal.bounce_rate_bp),
            conversion_rate_bp: Number(remote.conversion_rate_bp ?? 0),
            ad_impressions: Number(remote.ad_impressions ?? 0),
            post_lifecycle_stage:
              (remote.post_lifecycle_stage as PostLifecycleStage) || localReal.post_lifecycle_stage,
            provider: 'metrics-collector-retriever (:8000 live)',
            collector_url: METRICS_COLLECTOR_URL,
            site_slug: siteSlug,
            ai_agents_detected: Number(remote.ai_agents_detected ?? localReal.ai_agents_detected ?? 0),
            bot_traffic_bp: Number(remote.bot_traffic_bp ?? localReal.bot_traffic_bp ?? 0),
          };
        }
      } catch (err) {
        if (err instanceof ApiError) throw err;
      }
    }

    return localReal;
  }

  static async queryGraphQL(
    gqlQuery: string,
    variables?: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    try {
      const res = await fetch(`${METRICS_COLLECTOR_URL}/v1/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ query: gqlQuery, variables: variables || {} }),
        signal: AbortSignal.timeout(2500),
      });
      if (res.ok) {
        const data = (await res.json()) as Record<string, unknown>;
        return { online: true, collector_url: METRICS_COLLECTOR_URL, response: data };
      }
    } catch {
      // ignore offline :8000
    }

    return {
      online: false,
      collector_url: METRICS_COLLECTOR_URL,
      mode: 'cms-realtime-sqlite',
      data: {
        sites: [
          { slug: 'diego-landing-cv', aliases: ['devblog33.vercel.app', 'localhost:4321'] },
          { slug: 'diego-dev-blog', aliases: ['dev-blog-v1.vercel.app', 'localhost:4322'] },
        ],
      },
    };
  }

  static async checkHealth(): Promise<{
    service: string;
    url: string;
    online: boolean;
    status: string;
    endpoints: Record<string, string>;
  }> {
    let online = false;
    try {
      const res = await fetch(`${METRICS_COLLECTOR_URL}/health`, {
        method: 'GET',
        signal: AbortSignal.timeout(1000),
      });
      online = res.ok;
    } catch {
      online = false;
    }

    return {
      service: 'metrics-collector-retriever',
      url: METRICS_COLLECTOR_URL,
      online,
      status: online ? 'CONNECTED (:8000)' : 'REALTIME SQLITE ACTIVE',
      endpoints: {
        collect: '/api/v1/telemetry/collect',
        realtime: '/api/v1/telemetry/realtime',
        rest_metrics: '/api/v1/documents/{document_id}/metrics',
      },
    };
  }
}
