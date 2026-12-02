/**
 * PASO 2, 3 y 4: Glosario de Sustantivos del Dominio, Modelado de Datos y Diccionario de Tipos
 */

export const TARGET_TYPES = ['LANDING_CV', 'DEV_BLOG', 'PROFESSIONAL_PROFILE'] as const;
export type TargetType = (typeof TARGET_TYPES)[number];

export const DOCUMENT_STATUSES = ['BORRADOR', 'EN_REVISION', 'PUBLICADO', 'ARCHIVADO'] as const;
export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

export const METADATA_FIELD_TYPES = ['STRING', 'INT', 'BOOLEAN', 'ARRAY', 'OBJECT'] as const;
export type MetadataFieldType = (typeof METADATA_FIELD_TYPES)[number];

export const BLOCK_TYPES = [
  // Atomic editorial blocks (DEV_BLOG & general)
  'HEADING',
  'PARAGRAPH',
  'CODE',
  'QUOTE',
  'CALLOUT',
  // Case Study & Dev Blog structured blocks (bakingdesk.astro style)
  'CASE_HERO',
  'OVERVIEW_SECTION',
  'FACTS_GRID',
  'TIMELINE_SECTION',
  'CHALLENGE_CARDS',
  'IMAGE_GALLERY',
  // Landing CV structured blocks (index.astro style)
  'HERO_SECTION',
  'ABOUT_SECTION',
  'TOOLS_MARQUEE',
  'PROJECTS_SHOWCASE',
  'CREDENTIALS_SECTION',
  'CONTACT_SECTION',
  'VISUAL_SECTION',
] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];

export const POST_LIFECYCLE_STAGES = [
  'LANZAMIENTO',
  'CRECIMIENTO',
  'MADUREZ',
  'EVERGREEN',
  'DECLIVE',
] as const;
export type PostLifecycleStage = (typeof POST_LIFECYCLE_STAGES)[number];

export interface MetadataContractRule {
  field_key: string;
  expected_type: MetadataFieldType;
  is_required: boolean;
  description?: string;
}

export interface LayoutStructure {
  regions: string[];
  theme_variant?: string;
  max_width?: string;
  [key: string]: unknown;
}

export interface Template {
  template_id: string; // !# UUIDv7
  name: string; // ! String
  target_type: TargetType; // !@ Enum
  is_default: boolean; // ! Boolean
  allow_published_edit: boolean; // !@ Boolean
  metadata_contract: MetadataContractRule[]; // ! List[1..N]
  layout_structure: LayoutStructure; // ! Object
  created_at: string; // !#@ ISO Timestamp
}

export interface FrozenTemplate {
  template_id?: string;
  name?: string;
  allow_published_edit: boolean;
  metadata_contract: MetadataContractRule[];
  layout_structure: LayoutStructure;
  frozen_at?: string;
}

export interface CanvasBlock {
  block_id: string; // !# UUIDv7
  block_type: BlockType; // ! Enum
  order_index: number; // ! Int (1..N sequential)
  content_payload: Record<string, unknown>; // ! Object
  style_config?: Record<string, unknown>; // ? Object
}

export interface ReviewFinding {
  line?: number;
  block_id?: string;
  severity?: 'ERROR' | 'WARNING' | 'SUGGESTION';
  issue: string;
  suggestion?: string;
}

export interface ReviewReport {
  report_id: string; // !# UUIDv7
  findings: ReviewFinding[]; // ! List[0..N]
  audited_at: string; // !#@ Timestamp
}

export interface Document {
  document_id: string; // !# UUIDv7
  slug: string; // ! String (Regex ^[a-z0-9]+(?:-[a-z0-9]+)*$)
  title: string; // ! String (5..180 chars)
  content_type: TargetType; // !@ Enum
  status: DocumentStatus; // !# Enum
  template_id: string; // ! UUIDv7
  frozen_template?: FrozenTemplate | null; // ?# Object
  metadata_values?: Record<string, unknown> | null; // ? Object
  canvas_blocks: CanvasBlock[]; // ! List[1..N]
  latest_review?: ReviewReport | null; // ?# Object
  updated_at: string; // !# Timestamp
  published_at?: string | null; // ?# Timestamp
}

export interface MetricSnapshot {
  document_id: string;
  metric_reference_id: string; // UUIDv7
  views_total: number;
  unique_visitors: number;
  avg_dwell_time_sec: number;
  bounce_rate_bp: number;
  conversion_rate_bp: number;
  ad_impressions: number;
  post_lifecycle_stage: PostLifecycleStage;
}

export interface PreviewDeltaEvent {
  session_id?: string;
  delta_canvas_blocks?: Partial<CanvasBlock>[];
  delta_metadata_values?: Record<string, unknown>;
}

export interface PreviewRenderedEvent {
  session_id: string;
  rendered_preview_payload: {
    html: string;
    document_id: string;
    title: string;
    slug: string;
    content_type: TargetType;
    status: DocumentStatus;
    blocks_count: number;
    metadata_values: Record<string, unknown>;
  };
  sync_timestamp: string;
}
