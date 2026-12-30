import type {
  BookConfig,
  BookOutline,
  BookProject,
  InputMode,
  JobInfo,
  PageData,
  PreflightReport,
  ProviderInfo,
  QAFixResponse,
  SourceAnalysis,
  ValidationReport,
} from "../types/book";

const API_BASE = "/api/v1";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(init?.headers || {}),
    },
    ...init,
  });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    const rawText = await res.text().catch(() => "");
    try {
      const err = JSON.parse(rawText);
      detail = err.detail || rawText || detail;
    } catch {
      if (rawText) detail = rawText;
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () => request<{ status: string; app: string; version: string }>("/health"),

  listBooks: () => request<BookProject[]>("/books"),
  getBook: (bookId: string) => request<BookProject>(`/books/${bookId}`),
  createBook: (payload: {
    config: BookConfig;
    input_mode: InputMode;
    prompt_text: string;
    script_text: string;
  }) =>
    request<BookProject>("/books", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateBook: (bookId: string, payload: Partial<BookProject>) =>
    request<BookProject>(`/books/${bookId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteBook: (bookId: string) =>
    request<{ deleted: boolean }>(`/books/${bookId}`, { method: "DELETE" }),
  duplicateBook: (bookId: string) =>
    request<BookProject>(`/books/${bookId}/duplicate`, { method: "POST" }),

  getProviders: () =>
    request<{ text_providers: ProviderInfo[]; image_providers: ProviderInfo[] }>(
      "/settings/providers"
    ),

  getJob: (jobId: string) => request<JobInfo>(`/jobs/${jobId}`),

  uploadSource: (bookId: string, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return request<{ source: unknown; extracted_text_preview: string }>(
      `/books/${bookId}/sources/upload`,
      { method: "POST", body: fd }
    );
  },
  uploadReferenceSample: (bookId: string, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return request<{ reference: Record<string, unknown>; book: BookProject }>(
      `/books/${bookId}/sources/reference`,
      { method: "POST", body: fd }
    );
  },
  uploadFooterImage: (bookId: string, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return request<{ footer_image_path: string; book: BookProject }>(
      `/books/${bookId}/sources/footer-image`,
      { method: "POST", body: fd }
    );
  },
  extractScriptFile: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return request<{ filename: string; text: string; headings: string[] }>(
      "/sources/extract-preview",
      { method: "POST", body: fd }
    );
  },
  extractMetadata: (text: string) =>
    request<{ title: string; subtitle: string; subject: string; author: string; provider: string }>(
      "/sources/extract-metadata",
      { method: "POST", body: JSON.stringify({ text }) }
    ),
  transcribeVoice: (audioBlob: Blob, filename = "recording.webm", language = "en") => {
    const fd = new FormData();
    fd.append("file", audioBlob, filename);
    fd.append("language", language);
    return request<{ text: string; provider: string }>("/sources/transcribe", {
      method: "POST",
      body: fd,
    });
  },
  analyzeSource: (bookId: string) =>
    request<SourceAnalysis>(`/books/${bookId}/sources/analyze`, { method: "POST" }),

  generateOutline: (bookId: string) =>
    request<BookOutline>(`/books/${bookId}/outline/generate`, { method: "POST" }),
  getOutline: (bookId: string) => request<BookOutline>(`/books/${bookId}/outline`),
  saveOutline: (bookId: string, outline: BookOutline) =>
    request<BookOutline>(`/books/${bookId}/outline`, {
      method: "PUT",
      body: JSON.stringify(outline),
    }),
  approveOutline: (bookId: string) =>
    request<BookOutline>(`/books/${bookId}/outline/approve`, { method: "POST" }),

  generateBook: (bookId: string) =>
    request<JobInfo>(`/books/${bookId}/generate`, { method: "POST" }),

  listPages: (bookId: string) => request<PageData[]>(`/books/${bookId}/pages`),
  getPage: (bookId: string, pageId: string) =>
    request<PageData>(`/books/${bookId}/pages/${pageId}`),
  updatePage: (bookId: string, pageId: string, page: PageData) =>
    request<PageData>(`/books/${bookId}/pages/${pageId}`, {
      method: "PUT",
      body: JSON.stringify(page),
    }),
  duplicatePage: (bookId: string, pageId: string) =>
    request<PageData>(`/books/${bookId}/pages/${pageId}/duplicate`, { method: "POST" }),
  deletePage: (bookId: string, pageId: string) =>
    request<{ deleted: boolean }>(`/books/${bookId}/pages/${pageId}`, { method: "DELETE" }),
  reorderPages: (bookId: string, pageIds: string[]) =>
    request<PageData[]>(`/books/${bookId}/pages/reorder`, {
      method: "POST",
      body: JSON.stringify({ page_ids: pageIds }),
    }),
  regeneratePage: (bookId: string, pageId: string, mode: "text" | "redesign" | "full") =>
    request<PageData>(`/books/${bookId}/pages/${pageId}/regenerate`, {
      method: "POST",
      body: JSON.stringify({ mode }),
    }),
  lockPage: (bookId: string, pageId: string, locked: boolean) =>
    request<PageData>(`/books/${bookId}/pages/${pageId}/lock`, {
      method: "POST",
      body: JSON.stringify({ locked }),
    }),
  listPageVersions: (bookId: string, pageId: string) =>
    request<Array<{ version_id: string; saved_at: string; reason: string; title: string }>>(
      `/books/${bookId}/pages/${pageId}/versions`
    ),
  restorePageVersion: (bookId: string, pageId: string, versionId: string) =>
    request<PageData>(`/books/${bookId}/pages/${pageId}/restore/${versionId}`, {
      method: "POST",
    }),
  pageSvgUrl: (bookId: string, pageId: string, cacheBust?: string) =>
    `${API_BASE}/books/${bookId}/pages/${pageId}/svg${cacheBust ? `?t=${encodeURIComponent(cacheBust)}` : ""}`,
  pageHtmlUrl: (bookId: string, pageId: string, cacheBust?: string) =>
    `${API_BASE}/books/${bookId}/pages/${pageId}/html${cacheBust ? `?t=${encodeURIComponent(cacheBust)}` : ""}`,

  listAssets: (bookId: string) =>
    request<Array<{ asset_id: string; filename: string; asset_type: string; source: string; relative_path: string; prompt?: string }>>(
      `/books/${bookId}/assets`
    ),
  generateAsset: (bookId: string, prompt: string, assetType = "illustration") =>
    request<{ asset_id: string; filename: string; asset_type: string; source: string; relative_path: string }>(
      `/books/${bookId}/assets/generate`,
      { method: "POST", body: JSON.stringify({ prompt, asset_type: assetType }) }
    ),
  deleteAsset: (bookId: string, assetId: string) =>
    request<{ deleted: boolean }>(`/books/${bookId}/assets/${assetId}`, { method: "DELETE" }),
  uploadAsset: (bookId: string, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return request<{ asset_id: string; filename: string; relative_path: string }>(
      `/books/${bookId}/assets/upload`,
      { method: "POST", body: fd }
    );
  },

  listThemes: () => request<Array<Record<string, string>>>("/themes"),
  listFonts: () => request<Array<Record<string, string>>>("/fonts"),
  listBorders: () => request<Array<Record<string, string>>>("/borders"),
  applyTheme: (bookId: string, themeId: string) =>
    request<BookProject>(`/books/${bookId}/apply-theme`, {
      method: "POST",
      body: JSON.stringify({ theme_id: themeId }),
    }),

  validateBook: (bookId: string) =>
    request<ValidationReport>(`/books/${bookId}/validate`, { method: "POST" }),
  getBookQA: (bookId: string) => request<PreflightReport>(`/books/${bookId}/qa`),
  fixBookQA: (bookId: string) =>
    request<QAFixResponse>(`/books/${bookId}/qa/fix`, { method: "POST" }),

  illustratorStatus: () =>
    request<{
      bridge_online: boolean;
      illustrator_installed: boolean;
      illustrator_running: boolean;
      illustrator_path?: string | null;
      message?: string;
    }>("/illustrator/status"),
  exportToIllustrator: (bookId: string, outlineText: boolean = false) =>
    request<JobInfo>(`/illustrator/books/${bookId}/export`, {
      method: "POST",
      body: JSON.stringify({ outline_text: outlineText }),
    }),
  downloadAiUrl: (bookId: string) => `${API_BASE}/illustrator/books/${bookId}/download/ai`,
  downloadPdfUrl: (bookId: string) => `${API_BASE}/illustrator/books/${bookId}/download/pdf`,
  downloadSvgPackageUrl: (bookId: string) =>
    `${API_BASE}/illustrator/books/${bookId}/download/svg-package`,

  indesignStatus: () =>
    request<{
      bridge_online: boolean;
      indesign_installed: boolean;
      indesign_running: boolean;
      indesign_path?: string | null;
      message?: string;
    }>("/indesign/status"),
  exportToInDesign: (bookId: string) =>
    request<JobInfo>(`/indesign/books/${bookId}/export`, { method: "POST" }),
  downloadInddUrl: (bookId: string) => `${API_BASE}/indesign/books/${bookId}/download/indd`,

  getBlueprint: (bookId: string) => request<any>(`/books/${bookId}/blueprint`),
  saveBlueprint: (bookId: string, blueprint: any) =>
    request<any>(`/books/${bookId}/blueprint`, {
      method: "PUT",
      body: JSON.stringify(blueprint),
    }),
  runQualityInspect: (bookId: string) =>
    request<any>(`/books/${bookId}/quality-inspect`, { method: "POST" }),
  getQualityReport: (bookId: string) =>
    request<any>(`/books/${bookId}/quality-report`),
};
