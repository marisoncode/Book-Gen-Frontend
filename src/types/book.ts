export type InputMode = "prompt" | "script" | "pasted" | "upload" | "multi_upload";

export type BookStatus =
  | "draft"
  | "analyzed"
  | "outlined"
  | "generating"
  | "ready"
  | "validated"
  | "exported"
  | "error";

export interface PageDimensions {
  width_mm: number;
  height_mm: number;
  orientation: string;
  margin_top_mm: number;
  margin_bottom_mm: number;
  margin_inner_mm: number;
  margin_outer_mm: number;
}

export type LogoCorner = "footer" | "top_left" | "top_right" | "bottom_left" | "bottom_right";

export interface LogoSettings {
  enabled: boolean;
  mode: "auto" | "manual";
  position: LogoCorner;
  show_on_cover: boolean;
  show_on_interior: boolean;
  custom_logo_path?: string;
  height_mm?: number;
  offset_x_mm?: number;
  offset_y_mm?: number;
}

export interface TypographyElementStyle {
  font_family?: string;
  font_size?: number;
  font_weight?: string;
  line_height?: number;
  letter_spacing?: number;
  text_align?: string;
  paragraph_spacing_mm?: number;
}

export interface TypographySettings {
  cover_title: TypographyElementStyle;
  cover_subtitle: TypographyElementStyle;
  cover_meta: TypographyElementStyle;
  cover_author: TypographyElementStyle;
  chapter_title: TypographyElementStyle;
  section_heading: TypographyElementStyle;
  subheading: TypographyElementStyle;
  body: TypographyElementStyle;
  paragraph: TypographyElementStyle;
  bullet_list: TypographyElementStyle;
  numbered_list: TypographyElementStyle;
  question: TypographyElementStyle;
  answer: TypographyElementStyle;
  math_expression: TypographyElementStyle;
  definition: TypographyElementStyle;
  activity: TypographyElementStyle;
  caption: TypographyElementStyle;
  table: TypographyElementStyle;
  header: TypographyElementStyle;
  footer: TypographyElementStyle;
  page_number: TypographyElementStyle;
  toc: TypographyElementStyle;
}

export interface BookConfig {
  title: string;
  subtitle: string;
  description?: string;
  author: string;
  publisher: string;
  subject: string;
  topic: string;
  age_group: string;
  grade: string;
  language: string;
  page_count: number;
  page_size: string;
  dimensions: PageDimensions;
  theme_id: string;
  page_bg_color?: string;
  cover_style?: string;
  reference_blueprint?: Record<string, unknown>;
  illustration_style: string;
  heading_font: string;
  heading_font_size?: number;
  heading_font_weight?: string;
  body_font: string;
  body_font_size?: number;
  body_font_weight?: string;
  primary_color: string;
  secondary_color: string;
  complexity: string;
  answers_in_separate_section: boolean;
  exclude_cover_numbering: boolean;
  ai_provider: string;
  image_provider: string;
  border_style?: string;
  border_enabled?: boolean;
  image_shape?: string;
  text_alignment?: string;
  layout_preference?: string;
  header_strip_style?: string;
  activity_number_style?: string;
  page_number_style?: string;
  card_style?: string;
  title_emoji_size?: number;
  emoji_size?: number;
  typography?: TypographySettings;
  logo?: LogoSettings;
}

export interface SourceDocumentMeta {
  source_id: string;
  filename: string;
  file_type: string;
  size_bytes: number;
  extracted_chars: number;
  uploaded_at: string;
  headings: string[];
  preview: string;
}

export interface SourceAnalysis {
  main_topic: string;
  learning_objectives: string[];
  important_facts: string[];
  subtopics: string[];
  key_concepts: string[];
  characters: string[];
  vocabulary: Array<{ term: string; definition: string }>;
  existing_questions: string[];
  required_illustrations: string[];
  required_diagrams: string[];
  references: string[];
  must_preserve_content: string[];
  summary: string;
  provider_used: string;
  analyzed_at: string;
}

export interface OutlinePageSpec {
  page_number: number;
  page_type: string;
  title: string;
  chapter: string;
  content_description: string;
  design_purpose: string;
  requires_illustration: boolean;
  requires_diagram: boolean;
  activity_type?: string | null;
}

export interface BookOutline {
  book_id: string;
  pages: OutlinePageSpec[];
  approved?: boolean;
  approved_at?: string | null;
  generated_at: string;
  provider_used: string;
}

export interface ElementStyle {
  font_family?: string | null;
  font_size?: number | null;
  font_weight?: string | null;
  line_height?: number | null;
  text_align?: string | null;
  color?: string | null;
  background_color?: string | null;
  border_color?: string | null;
  border_width?: number | null;
  border_radius?: number | null;
  padding?: number | null;
  opacity: number;
  fill?: string | null;
  stroke?: string | null;
  stroke_width?: number | null;
  stroke_dasharray?: string | null;
}

export interface PageElement {
  element_id: string;
  element_type: string;
  layer_name: string;
  x_mm: number;
  y_mm: number;
  width_mm: number;
  height_mm: number;
  rotation: number;
  z_index: number;
  visible: boolean;
  locked: boolean;
  style: ElementStyle;
  content?: string | null;
  asset_id?: string | null;
  asset_path?: string | null;
  svg_markup?: string | null;
  structured_data?: Record<string, unknown> | null;
}

export type BlockType =
  | "heading"
  | "paragraph"
  | "bullet_list"
  | "numbered_list"
  | "image_slot"
  | "quiz_mcq"
  | "matching"
  | "fill_blank"
  | "true_false"
  | "word_search"
  | "table"
  | "callout"
  | "toc_list";

export interface ContentBlock {
  block_id: string;
  block_type: BlockType;
  slot: string;
  slot_size: "sm" | "md" | "lg" | "full";
  title?: string;
  text?: string;
  items?: unknown[];
  asset_id?: string | null;
  asset_path?: string | null;
  svg_markup?: string | null;
  data?: Record<string, unknown>;
}

export interface PageModel {
  page_id: string;
  book_id: string;
  page_number: number;
  display_page_number?: string | null;
  page_type: string;
  template_id: string;
  title: string;
  chapter: string;
  blocks: ContentBlock[];
  theme_id: string;
  page_bg_color?: string;
  updated_at: string;
}

export interface PageData {
  page_id: string;
  book_id: string;
  page_number: number;
  display_page_number?: string | null;
  page_type: string;
  template_id?: string;
  title: string;
  chapter: string;
  dimensions: PageDimensions;
  background: Record<string, unknown>;
  theme_id: string;
  page_bg_color?: string;
  blocks?: ContentBlock[];
  elements: PageElement[];
  content_data: Record<string, unknown>;
  metadata: Record<string, unknown>;
  locked?: boolean;
  updated_at: string;
}

export interface BookProject {
  book_id: string;
  config: BookConfig;
  input_mode: InputMode;
  prompt_text: string;
  script_text: string;
  status: BookStatus;
  sources: SourceDocumentMeta[];
  analysis?: SourceAnalysis | null;
  page_ids: string[];
  created_at: string;
  updated_at: string;
  last_export_path?: string | null;
  last_export_at?: string | null;
}

export interface ValidationIssue {
  severity: "critical" | "warning" | "info";
  category: "content" | "layout" | "export";
  page_number?: number | null;
  page_id?: string | null;
  element_id?: string | null;
  code: string;
  message: string;
  recommendation: string;
}

export interface ValidationReport {
  book_id: string;
  passed: boolean;
  passed_checks: string[];
  warnings: ValidationIssue[];
  critical_errors: ValidationIssue[];
  checked_at: string;
}

export interface QAIssue {
  severity: "error" | "warning" | "info";
  code: string;
  category: string;
  page_number?: number | null;
  page_id?: string | null;
  message: string;
  recommendation: string;
  auto_fixable: boolean;
}

export interface PageQASummary {
  page_id: string;
  page_number: number;
  title: string;
  page_type: string;
  overflow: boolean;
  used_ratio: number;
  issues: QAIssue[];
}

export interface PreflightReport {
  book_id: string;
  passed: boolean;
  total_pages: number;
  error_count: number;
  warning_count: number;
  book_issues: QAIssue[];
  pages: PageQASummary[];
  checked_at: string;
}

export interface QAFixResponse {
  fix_logs: string[];
  report: PreflightReport;
}

export interface JobInfo {
  job_id: string;
  book_id: string;
  job_type: string;
  status: "pending" | "running" | "completed" | "failed";
  stage: string;
  progress_percent: number;
  message: string;
  result?: Record<string, unknown> | null;
  error?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProviderInfo {
  id: string;
  name: string;
  configured: boolean;
  default_model: string;
  models?: string[];
  paid_only: boolean;
}
