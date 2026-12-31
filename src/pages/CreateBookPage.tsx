import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookWorkflowPage } from "./BookWorkflowPage";
import { LiveReplicaPreview } from "../components/LiveReplicaPreview";
import {
  BookOpen,
  CheckCircle2,
  FileText,
  Mic,
  Palette,
  Sparkles,
  Square,
  Type,
  Upload,
  X,
} from "lucide-react";
import { api } from "../services/api";
import {
  createDefaultTypography,
  defaultBookConfig,
  GRADE_OPTIONS,
  SUBJECT_OPTIONS,
  useBookStore,
} from "../stores/useBookStore";
import type { InputMode, LogoCorner, TypographyElementStyle, TypographySettings } from "../types/book";

const THEME_PRESETS = [
  {
    id: "nature_workbook",
    name: "Nature Workbook",
    primary: "#1B7F5C",
    secondary: "#F59E0B",
    accent: "#0284C7",
    surface: "#F0FDF4",
  },
  {
    id: "science_lab",
    name: "Science Discovery",
    primary: "#1D4ED8",
    secondary: "#0EA5E9",
    accent: "#10B981",
    surface: "#EFF6FF",
  },
  {
    id: "bright_kids",
    name: "Bright Kids",
    primary: "#EA580C",
    secondary: "#FACC15",
    accent: "#7C3AED",
    surface: "#FFF7ED",
  },
  {
    id: "minimal_edu",
    name: "Minimal Editorial",
    primary: "#0F172A",
    secondary: "#3B82F6",
    accent: "#64748B",
    surface: "#F8FAFC",
  },
  {
    id: "ocean_explorer",
    name: "Ocean Explorer",
    primary: "#0F766E",
    secondary: "#F97316",
    accent: "#0EA5E9",
    surface: "#F0FDFA",
  },
  {
    id: "royal_storybook",
    name: "Royal Storybook",
    primary: "#4338CA",
    secondary: "#F59E0B",
    accent: "#EC4899",
    surface: "#EEF2FF",
  },
  {
    id: "sunset_creative",
    name: "Sunset Creative",
    primary: "#BE123C",
    secondary: "#FB923C",
    accent: "#7E22CE",
    surface: "#FFF1F2",
  },
  {
    id: "pastel_play",
    name: "Pastel Playbook",
    primary: "#7C3AED",
    secondary: "#10B981",
    accent: "#F43F5E",
    surface: "#FAF5FF",
  },
];

const FONT_OPTIONS = [
  "Fredoka",
  "Andika",
  "Nunito",
  "Poppins",
  "Quicksand",
  "Plus Jakarta Sans",
  "Merriweather",
  "Trebuchet MS",
  "Georgia",
];

const BORDER_OPTIONS = [
  { id: "classic_double", name: "Classic Double", desc: "Traditional two-line frame" },
  { id: "modern_editorial", name: "Modern Editorial", desc: "Stepped corners & accent bars" },
  { id: "storybook_ornate", name: "Storybook Ornate", desc: "Scrolled corners & inner dash" },
  { id: "soft_pill", name: "Soft Pill Frame", desc: "Rounded modern workbook" },
  { id: "dashed_notebook", name: "Dashed Notebook", desc: "Stitched dashed border" },
  { id: "notebook_margin", name: "Notebook Margin", desc: "Punch holes & margin rule" },
  { id: "scallop_frame", name: "Playful Scallop", desc: "Dotted pearl early-grade frame" },
  { id: "ticket_notch", name: "Ticket Notch", desc: "Notched corners & double line" },
  { id: "dot_frame", name: "Dot Frame", desc: "Airy dots & corner diamonds" },
  { id: "header_footer_band", name: "Accent Band", desc: "Top & bottom bars, open sides" },
  { id: "top_bottom_rules", name: "Top & Bottom Rules", desc: "Slim horizontal rules only" },
  { id: "swiss_editorial", name: "Swiss Editorial", desc: "Bold left spine & clean rule" },
  { id: "ribbon_spread", name: "Ribbon Spread", desc: "Mirrored outer diagonal tabs" },
  { id: "gradient_edge", name: "Gradient Edge", desc: "Primary-to-secondary gradient" },
  { id: "simple_thin", name: "Clean Minimalist", desc: "Single hairline frame" },
  { id: "none", name: "Borderless", desc: "No page border" },
];

const CARD_STYLE_OPTIONS = [
  { id: "left_accent", label: "Left Accent", desc: "Color stripe" },
  { id: "full_border", label: "Full Border", desc: "Clean outline" },
  { id: "soft_tint", label: "Soft Tint", desc: "Fill + outline" },
  { id: "dashed", label: "Dashed", desc: "Cut-out look" },
  { id: "floating", label: "Soft Floating", desc: "Shadow only" },
  { id: "tinted_flat", label: "Soft Fill", desc: "Fill, no border" },
  { id: "offset_pop", label: "Offset Pop", desc: "Bold 3D shadow" },
  { id: "double_outline", label: "Double Frame", desc: "Classic double" },
  { id: "divider", label: "Clean Divider", desc: "Line between" },
  { id: "none", label: "Borderless", desc: "Plain textbook" },
] as const;

export const CreateBookPage: React.FC = () => {
  const [createdBookId, setCreatedBookId] = useState<string | null>(null);
  const [designStep, setDesignStep] = useState<1 | 2>(1);
  const [showReferenceUpload, setShowReferenceUpload] = useState(false);
  const navigate = useNavigate();
  const { createBook } = useBookStore();

  const [textMode, setTextMode] = useState<"prompt" | "script">("prompt");
  const [promptText, setPromptText] = useState("");
  const [scriptText, setScriptText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [footerImageFile, setFooterImageFile] = useState<File | null>(null);
  const [config, setConfig] = useState(() => ({
    ...defaultBookConfig(),
    title: "Auto-Extracted Book",
    subject: "Science",
    topic: "",
    author: "MI WAY Studio",
    publisher: "MI WAY Studio",
    age_group: "auto",
    grade: "",
    page_count: 0,
  }));
  const [openTypoGroups, setOpenTypoGroups] = useState<Record<string, boolean>>({
    core: true,
    cover: false,
    chapter: false,
    body: false,
    educational: false,
    chrome: false,
  });
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string>("/miway-logo.png");
  const [submitting, setSubmitting] = useState(false);
  const [extractingMeta, setExtractingMeta] = useState(false);
  const [metaExtracted, setMetaExtracted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!footerImageFile) {
      setLogoPreviewUrl("/miway-logo.png");
      return;
    }
    const objUrl = URL.createObjectURL(footerImageFile);
    setLogoPreviewUrl(objUrl);
    return () => URL.revokeObjectURL(objUrl);
  }, [footerImageFile]);

  const updateTypoField = (
    groupKey: keyof TypographySettings,
    field: keyof TypographyElementStyle,
    value: string | number | undefined
  ) => {
    setConfig((prev) => {
      const baseTypo = prev.typography || createDefaultTypography(prev.grade, prev.heading_font, prev.body_font);
      return {
        ...prev,
        typography: {
          ...baseTypo,
          [groupKey]: {
            ...baseTypo[groupKey],
            [field]: value,
          },
        },
      };
    });
  };

  const resetTypographyDefaults = () => {
    setConfig((prev) => ({
      ...prev,
      heading_font: "Fredoka",
      heading_font_size: 16.5,
      heading_font_weight: "700",
      body_font: "Andika",
      body_font_size: 13.5,
      body_font_weight: "normal",
      text_alignment: "left",
      typography: createDefaultTypography(prev.grade || "Grade 1", "Fredoka", "Andika"),
    }));
  };

  const runMetadataExtraction = async (sourceText: string) => {
    if (!sourceText.trim()) return;
    setExtractingMeta(true);
    try {
      const meta = await api.extractMetadata(sourceText);
      setConfig((prev) => ({
        ...prev,
        title: meta.title || prev.title,
        subtitle: meta.subtitle || prev.subtitle,
        subject: meta.subject || prev.subject,
        author: meta.author || prev.author,
        publisher: meta.author || prev.publisher,
      }));
      setMetaExtracted(true);
    } catch {
      // keep existing config silently on transient errors
    } finally {
      setExtractingMeta(false);
    }
  };

  // Voice recording state (MediaRecorder + Groq Whisper + live Web Speech preview)
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const liveTranscriptRef = useRef("");

  useEffect(() => {
    if (!isRecording) return;
    const t = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [isRecording]);

  const startRecording = async () => {
    setError(null);
    setLiveTranscript("");
    liveTranscriptRef.current = "";
    setRecordSeconds(0);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";
      const recorder = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        setIsTranscribing(true);
        try {
          const res = await api.transcribeVoice(blob, "voice_input.webm", "en");
          const finalText = (res.text || liveTranscriptRef.current).trim();
          if (finalText) {
            if (textMode === "prompt") {
              setPromptText((prev) => (prev.trim() ? `${prev.trim()} ${finalText}` : finalText));
            } else {
              setScriptText((prev) => (prev.trim() ? `${prev.trim()}\n${finalText}` : finalText));
            }
          }
        } catch (err) {
          const fallback = liveTranscriptRef.current.trim();
          if (fallback) {
            if (textMode === "prompt") {
              setPromptText((prev) => (prev.trim() ? `${prev.trim()} ${fallback}` : fallback));
            } else {
              setScriptText((prev) => (prev.trim() ? `${prev.trim()}\n${fallback}` : fallback));
            }
          } else {
            setError((err as Error).message);
          }
        } finally {
          setIsTranscribing(false);
          setLiveTranscript("");
        }
      };

      // Optional live Web Speech preview while recording
      const SpeechRec =
        (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
          .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
      if (SpeechRec) {
        try {
          const rec = new SpeechRec() as {
            continuous: boolean;
            interimResults: boolean;
            lang: string;
            onresult: (e: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void;
            start: () => void;
            stop: () => void;
          };
          rec.continuous = true;
          rec.interimResults = true;
          rec.lang = "en-US";
          rec.onresult = (e) => {
            let txt = "";
            for (let i = 0; i < e.results.length; i++) {
              txt += e.results[i][0].transcript + " ";
            }
            liveTranscriptRef.current = txt.trim();
            setLiveTranscript(txt.trim());
          };
          rec.start();
          recognitionRef.current = rec;
        } catch {
          recognitionRef.current = null;
        }
      }

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);
    } catch (err) {
      setError(`Microphone access denied or unavailable: ${(err as Error).message}`);
    }
  };

  const stopRecording = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    setFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
  };

  const handleScriptFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const res = await api.extractScriptFile(file);
      const nextText = scriptText.trim() ? `${scriptText}\n\n${res.text}` : res.text;
      setScriptText(nextText);
      runMetadataExtraction(nextText);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      e.target.value = "";
    }
  };

  const removeFile = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCreate = async (autoGenerate: boolean) => {
    setError(null);
    if (
      textMode === "prompt" &&
      !promptText.trim() &&
      files.length === 0
    ) {
      setError("Please enter a prompt, paste a script, or upload a document.");
      return;
    }
    if (
      textMode === "script" &&
      !scriptText.trim() &&
      files.length === 0
    ) {
      setError("Please paste/upload a script or attach a reference document.");
      return;
    }
    setSubmitting(true);
    try {
      const resolvedInputMode: InputMode =
        files.length > 0 && !promptText.trim() && !scriptText.trim()
          ? files.length > 1
            ? "multi_upload"
            : "upload"
          : textMode;

      const book = await createBook({
        config,
        input_mode: resolvedInputMode,
        prompt_text: textMode === "prompt" ? promptText : "",
        script_text: textMode === "script" ? scriptText : "",
      });

      const hasUserText = Boolean(
        (textMode === "prompt" && promptText.trim()) ||
        (textMode === "script" && scriptText.trim())
      );
      for (const f of files) {
        const ext = f.name.split(".").pop()?.toLowerCase() || "";
        if (["png", "jpg", "jpeg"].includes(ext) || (ext === "pdf" && hasUserText)) {
          await api.uploadReferenceSample(book.book_id, f);
        } else {
          await api.uploadSource(book.book_id, f);
        }
      }
      if (footerImageFile) {
        await api.uploadFooterImage(book.book_id, footerImageFile);
      }

      setCreatedBookId(book.book_id);
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
    }
  };

  if (createdBookId) {
    return <BookWorkflowPage bookId={createdBookId} />;
  }

  return (
    <div className="w-full lg:h-full lg:overflow-hidden flex flex-col px-4 sm:px-6 lg:px-8 py-5 sm:py-6 gap-5">
      {/* Fixed Header */}
      <div className="shrink-0 bg-white p-5 sm:p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Create New Educational Book
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Enter a topic or script, optionally attach reference files (PDF, Word, Excel, CSV, TXT), and customize your book design.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDesignStep(1)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              designStep === 1
                ? "bg-emerald-600 text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            1. Script & Reference
          </button>
          <button
            type="button"
            onClick={() => setDesignStep(2)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              designStep === 2
                ? "bg-emerald-600 text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            2. Design & Live Page
          </button>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="lg:flex-1 lg:min-h-0 lg:overflow-y-auto pr-1 pb-4 space-y-6">
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleCreate(true);
        }}
        className="space-y-6"
      >
        {designStep === 1 && (
          <>
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT PANEL: UNIFIED CONTENT + OPTIONAL DOCUMENTS */}
          <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-900 flex items-center gap-2 text-sm sm:text-base">
                <FileText className="w-4 h-4 text-emerald-600" />
                1. Book Content & Source Material
              </h2>
            </div>

            {/* Segmented Toggle: Topic/Prompt vs Script */}
            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 border border-slate-200/70">
              <button
                type="button"
                onClick={() => setTextMode("prompt")}
                className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                  textMode === "prompt"
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" /> Topic / Prompt
              </button>
              <button
                type="button"
                onClick={() => setTextMode("script")}
                className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                  textMode === "script"
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <FileText className="w-3.5 h-3.5" /> Paste Script / Content
              </button>
            </div>

            {/* Voice Recording Bar (works for both Topic/Prompt and Script modes) */}
            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/80 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Mic className="w-3.5 h-3.5 text-emerald-600" />
                  Voice Input (Whisper AI)
                </div>
                {!isRecording ? (
                  <button
                    type="button"
                    disabled={isTranscribing}
                    onClick={startRecording}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    {isTranscribing ? "Transcribing..." : "Start Recording"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold animate-pulse"
                  >
                    <Square className="w-3 h-3" />
                    Stop ({String(Math.floor(recordSeconds / 60)).padStart(2, "0")}:
                    {String(recordSeconds % 60).padStart(2, "0")})
                  </button>
                )}
              </div>
              {isRecording && (
                <div className="text-xs text-slate-600 italic bg-white p-2 rounded-lg border border-rose-200">
                  {liveTranscript || "Listening... speak clearly into your microphone."}
                </div>
              )}
              {isTranscribing && (
                <div className="text-xs text-emerald-700 font-medium">
                  Processing accurate Whisper transcription...
                </div>
              )}
            </div>

            {textMode === "prompt" ? (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Describe Your Book Topic & Goals
                </label>
                <textarea
                  rows={5}
                  value={promptText}
                  onChange={(e) => setPromptText(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Describe the topic, learning objectives, stories, and activities you want..."
                />
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Paste or Upload Script / Content
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-semibold cursor-pointer">
                    <Upload className="w-3 h-3" />
                    <span>Upload Script File</span>
                    <input
                      type="file"
                      accept=".txt,.docx,.pdf,.xlsx,.csv"
                      onChange={handleScriptFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <textarea
                  rows={7}
                  value={scriptText}
                  onChange={(e) => setScriptText(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Paste your complete lesson script, chapters, or questions here — or click 'Upload Script File' above..."
                />
              </div>
            )}

            {/* Optional Reference & Sample Output Uploader (Collapsed by default) */}
            <div className="pt-2 border-t border-slate-100 space-y-2.5">
              <button
                type="button"
                onClick={() => setShowReferenceUpload((v) => !v)}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1.5"
              >
                <span>{showReferenceUpload ? "− Hide" : "+ Add"} Design &amp; Creative Reference Sample (Optional)</span>
              </button>
              {showReferenceUpload && (
              <>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  Design &amp; Creative Reference Sample{" "}
                  <span className="font-normal text-slate-400">(Optional)</span>
                </label>
                <span className="text-[11px] text-slate-400">
                  PDF • DOCX • XLSX • PNG • JPG • TXT
                </span>
              </div>

              <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer hover:border-emerald-500 hover:bg-emerald-50/30 bg-slate-50 transition-colors">
                <Upload className="w-5 h-5 text-emerald-600 mb-1.5" />
                <span className="text-xs font-semibold text-slate-700">
                  Attach reference docs or sample layout (PDF, Word, Excel, Image, Text)
                </span>
                <span className="text-[11px] text-slate-400 mt-0.5 text-center">
                  Used strictly for layout, spacing, colors, and style reference — book content comes only from your script/prompt
                </span>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.docx,.txt,.xlsx,.csv,.png,.jpg,.jpeg"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {files.length > 0 && (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {files.map((f, idx) => {
                    const ext = f.name.split(".").pop()?.toUpperCase() || "FILE";
                    return (
                      <div
                        key={`${f.name}-${idx}`}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold shrink-0">
                            {ext}
                          </span>
                          <span className="truncate font-medium text-emerald-950">{f.name}</span>
                          <span className="text-[11px] text-emerald-700 shrink-0">
                            ({Math.max(1, Math.round(f.size / 1024))} KB)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFile(idx)}
                          className="text-emerald-700 hover:text-rose-600 ml-2 shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
              </>
              )}
            </div>
          </div>

          {/* RIGHT PANEL: REDESIGNED BOOK CONFIGURATION & DESIGN STUDIO */}
          <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-6">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2 text-sm sm:text-base">
              <BookOpen className="w-4 h-4 text-emerald-600" />
              2. Book Configuration & Design
            </h2>

            {/* Sub-section A: Extracted Book Info (Auto-filled from content, editable if needed) */}
            <div className="space-y-3 p-4 rounded-xl bg-slate-50/90 border border-slate-200/80">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Extracted Book Details
                  </span>
                  <p className="text-[11px] text-slate-500">
                    Auto-filled from your script or prompt — edit anytime if anything needs correction.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={extractingMeta}
                  onClick={() => runMetadataExtraction(textMode === "prompt" ? promptText : scriptText)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-700 hover:bg-emerald-50 text-xs font-semibold disabled:opacity-50"
                >
                  {extractingMeta ? "Extracting..." : metaExtracted ? "Re-extract from Content" : "Extract from Content"}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Book Title</label>
                  <input
                    type="text"
                    value={config.title === "Auto-Extracted Book" ? "" : config.title}
                    placeholder="Auto-extracted from your script..."
                    onChange={(e) => setConfig({ ...config, title: e.target.value || "Auto-Extracted Book" })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Grade <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={GRADE_OPTIONS.includes(config.grade) ? config.grade : ""}
                    onChange={(e) => setConfig({ ...config, grade: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium"
                  >
                    <option value="">Select Grade...</option>
                    {GRADE_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Subject <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={SUBJECT_OPTIONS.includes(config.subject) ? config.subject : "__custom__"}
                    onChange={(e) => {
                      if (e.target.value !== "__custom__") {
                        setConfig({ ...config, subject: e.target.value });
                      }
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium"
                  >
                    {SUBJECT_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                    {!SUBJECT_OPTIONS.includes(config.subject) && (
                      <option value="__custom__">{config.subject}</option>
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Subtitle</label>
                  <input
                    type="text"
                    value={config.subtitle}
                    placeholder="Optional subtitle"
                    onChange={(e) => setConfig({ ...config, subtitle: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Author / Academy</label>
                  <input
                    type="text"
                    value={config.author}
                    placeholder="Optional (e.g., MI WAY Academy)"
                    onChange={(e) => setConfig({ ...config, author: e.target.value, publisher: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Custom Academy Logo Override <span className="text-slate-400 font-normal">(Default MI WAY Academy logo included automatically)</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="flex-1 flex items-center justify-between px-3 py-1.5 border border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-emerald-500 bg-white text-xs">
                      <span className="text-slate-600 truncate">
                        {footerImageFile ? footerImageFile.name : "Using default MI WAY Academy logo (click to upload custom PNG/JPG/SVG)"}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold text-slate-700 shrink-0 ml-2">
                        Browse
                      </span>
                      <input
                        type="file"
                        accept=".png,.jpg,.jpeg,.svg"
                        onChange={(e) => setFooterImageFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>
                    {footerImageFile && (
                      <button
                        type="button"
                        onClick={() => setFooterImageFile(null)}
                        className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-rose-600"
                        title="Revert to default academy logo"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Step 1 Next Button */}
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setDesignStep(2)}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 shadow-xs transition-all"
              >
                Next: Design &amp; Live Page →
              </button>
            </div>
            </div>
            </div>
          </>
        )}

        {designStep === 2 && (
          <div className="fixed inset-0 z-40 bg-slate-50 flex flex-col">
            {/* Full-Width Studio Top Bar */}
            <div className="shrink-0 bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setDesignStep(1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  ← Back to Script
                </button>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Design &amp; Live Page Studio</h2>
                  <p className="text-[11px] text-slate-500">Customize colors, fonts, orientation, and borders with real-time preview</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleCreate(false)}
                  className="px-4 py-2 rounded-xl border border-emerald-600 text-emerald-700 hover:bg-emerald-50 text-xs font-semibold disabled:opacity-50"
                >
                  Save &amp; Review Outline First
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {submitting ? "Creating..." : "Create & Generate Book"}
                </button>
              </div>
            </div>

            {/* 2-Column Split: Left Scrollable Controls, Right Fixed Preview */}
            <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-6 p-6 overflow-hidden">
              {/* Left Side: Scrollable Design Controls */}
              <div className="lg:w-1/2 h-full overflow-y-auto pr-2 space-y-5 pb-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
              <div className="space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Audience &amp; Page Setup
                </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Grade Level</label>
                  <select
                    value={GRADE_OPTIONS.includes(config.grade) ? config.grade : ""}
                    onChange={(e) => setConfig({ ...config, grade: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="">Select Grade...</option>
                    {GRADE_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Subject</label>
                  <select
                    value={SUBJECT_OPTIONS.includes(config.subject) ? config.subject : "__custom__"}
                    onChange={(e) => {
                      if (e.target.value !== "__custom__") {
                        setConfig({ ...config, subject: e.target.value });
                      }
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {SUBJECT_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                    {!SUBJECT_OPTIONS.includes(config.subject) && (
                      <option value="__custom__">{config.subject}</option>
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Language</label>
                  <input
                    type="text"
                    value={config.language}
                    onChange={(e) => setConfig({ ...config, language: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Preferred Page Grid Layout</label>
                  <select
                    value={config.layout_preference || "auto"}
                    onChange={(e) => setConfig({ ...config, layout_preference: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="auto">AI Intelligent Selection (Recommended)</option>
                    <option value="hero_top">Hero Top (Illustration + Text Below)</option>
                    <option value="split_2col">Split 2-Column (Side-by-Side Grid)</option>
                    <option value="text_focus">Text Focus (Single Column)</option>
                    <option value="activity_grid">Activity Grid (2-Col Cards)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Page Count</label>
                  <div className="flex items-center gap-2">
                    <select
                      value={config.page_count === 0 ? "auto" : "fixed"}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          page_count: e.target.value === "auto" ? 0 : 8,
                        })
                      }
                      className="rounded-xl border border-slate-300 px-2.5 py-2 text-sm bg-white flex-1"
                    >
                      <option value="auto">Auto (Fit Content)</option>
                      <option value="fixed">Fixed Count</option>
                    </select>
                    {config.page_count > 0 && (
                      <input
                        type="number"
                        min={1}
                        max={200}
                        value={config.page_count}
                        onChange={(e) =>
                          setConfig({ ...config, page_count: Math.max(1, Number(e.target.value) || 8) })
                        }
                        className="w-20 rounded-xl border border-slate-300 px-2.5 py-2 text-sm"
                      />
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Page Layout</label>
                  <select
                    value={config.dimensions.orientation}
                    onChange={(e) => {
                      const ori = e.target.value;
                      setConfig({
                        ...config,
                        dimensions: {
                          ...config.dimensions,
                          orientation: ori,
                          width_mm: ori === "landscape" ? 297 : 210,
                          height_mm: ori === "landscape" ? 210 : 297,
                        },
                      });
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="portrait">A4 Portrait (210×297mm)</option>
                    <option value="landscape">A4 Landscape (297×210mm)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Cover Style</label>
                  <select
                    value={config.cover_style || "modern_bold"}
                    onChange={(e) => setConfig({ ...config, cover_style: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="modern_bold">Modern Bold</option>
                    <option value="playful_storybook">Playful Storybook</option>
                    <option value="minimal_academic">Minimal Academic</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Illustrations Mode</label>
                  <select
                    value={config.image_provider}
                    onChange={(e) => setConfig({ ...config, image_provider: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="auto">Auto (Relevant AI Images + Vector Fallback)</option>
                    <option value="cloudflare">AI Generated Images (Cloudflare FLUX)</option>
                    <option value="svg_fallback">Programmatic Vector SVGs</option>
                    <option value="none">No Images (Text-Only Clean Layout)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Sub-section B: Visual Theme Cards & Custom Colors */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5" /> Visual Theme & Color Palette
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {THEME_PRESETS.map((t) => {
                  const selected = config.theme_id === t.id;
                  return (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() =>
                        setConfig({
                          ...config,
                          theme_id: t.id,
                          primary_color: t.primary,
                          secondary_color: t.secondary,
                        })
                      }
                      className={`p-3 rounded-xl border text-left transition-all ${
                        selected
                          ? "border-emerald-600 ring-1 ring-emerald-600 bg-emerald-50/40"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <div
                        className="h-9 rounded-lg mb-2 p-1.5 flex items-center justify-between border border-slate-200/60"
                        style={{
                          background: `linear-gradient(135deg, ${t.surface} 0%, #FFFFFF 100%)`,
                        }}
                      >
                        <div className="flex items-center gap-1">
                          <span
                            className="w-4 h-4 rounded-md shadow-xs"
                            style={{ backgroundColor: t.primary }}
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-full shadow-xs"
                            style={{ backgroundColor: t.secondary }}
                          />
                          <span
                            className="w-2.5 h-2.5 rounded-full opacity-90"
                            style={{ backgroundColor: t.accent }}
                          />
                        </div>
                        <span
                          className="h-1.5 w-6 rounded-full opacity-50"
                          style={{ backgroundColor: t.primary }}
                        />
                      </div>
                      <div className="text-xs font-semibold text-slate-800 flex items-center justify-between gap-1">
                        <span className="truncate">{t.name}</span>
                        {selected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                <div className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-slate-50/60">
                  <span className="text-xs font-medium text-slate-700">Primary Color</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-slate-500">{config.primary_color}</span>
                    <input
                      type="color"
                      value={config.primary_color}
                      onChange={(e) => setConfig({ ...config, primary_color: e.target.value })}
                      className="h-7 w-10 rounded border border-slate-300 cursor-pointer"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-slate-50/60">
                  <span className="text-xs font-medium text-slate-700">Secondary Color</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-slate-500">{config.secondary_color}</span>
                    <input
                      type="color"
                      value={config.secondary_color}
                      onChange={(e) => setConfig({ ...config, secondary_color: e.target.value })}
                      className="h-7 w-10 rounded border border-slate-300 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Sub-section C: Advanced Typography & Styling */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5" /> Typography &amp; Styling
                </span>
                <button
                  type="button"
                  onClick={resetTypographyDefaults}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <span>↺</span> Reset to Defaults
                </button>
              </div>

              {/* 4 Core Typography Categories */}
              <div className="space-y-2 pt-1">
                {([
                  {
                    id: "core",
                    label: "Page Text Categories (Header, Card Title, Card Body, Footer)",
                    items: [
                      { key: "chapter_title" as const, label: "1. Page Header Title" },
                      { key: "section_heading" as const, label: "2. Card Title" },
                      { key: "paragraph" as const, label: "3. Card Body / Activity Text" },
                      { key: "footer" as const, label: "4. Footer Notes" },
                    ],
                  },
                ]).map((cat) => {
                  const isOpen = Boolean(openTypoGroups[cat.id]);
                  const typoObj = config.typography || createDefaultTypography(config.grade, config.heading_font, config.body_font);
                  return (
                    <div key={cat.id} className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setOpenTypoGroups((p) => ({ ...p, [cat.id]: !p[cat.id] }))}
                        className="w-full px-3 py-2 flex items-center justify-between text-left text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <span>{cat.label}</span>
                        <span className="text-[10px] text-slate-400">{isOpen ? "▼" : "▶"}</span>
                      </button>
                      {isOpen && (
                        <div className="px-3 pb-3 pt-1 space-y-2.5 border-t border-slate-100 bg-slate-50/40">
                          {cat.items.map(({ key, label }) => {
                            const cur = typoObj[key] || {};
                            return (
                              <div key={key} className="p-2 rounded-lg bg-white border border-slate-200/80 space-y-1.5">
                                <div className="text-[11px] font-semibold text-slate-700">{label}</div>
                                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-end">
                                  <div className="sm:col-span-2">
                                    <label className="block text-[10px] text-slate-500 mb-0.5">Font Family</label>
                                    <select
                                      value={cur.font_family || config.body_font}
                                      onChange={(e) => updateTypoField(key, "font_family", e.target.value)}
                                      className="w-full rounded border border-slate-300 px-1.5 py-1 text-[11px] bg-white"
                                    >
                                      {FONT_OPTIONS.map((f) => (
                                        <option key={f} value={f}>{f}</option>
                                      ))}
                                    </select>
                                  </div>
                                  <div>
                                    <label className="block text-[10px] text-slate-500 mb-0.5">Size (pt)</label>
                                    <input
                                      type="number"
                                      min={6}
                                      max={48}
                                      step={0.5}
                                      value={cur.font_size ?? 12}
                                      onChange={(e) => {
                                        const v = parseFloat(e.target.value);
                                        updateTypoField(key, "font_size", Number.isFinite(v) ? Number(v.toFixed(2)) : 12);
                                      }}
                                      className="w-full rounded border border-slate-300 px-1.5 py-1 text-[11px]"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] text-slate-500 mb-0.5">Weight</label>
                                    <select
                                      value={
                                        cur.font_weight === "700"
                                          ? "bold"
                                          : cur.font_weight ||
                                            (key === "chapter_title" || key === "section_heading" ? "bold" : "normal")
                                      }
                                      onChange={(e) => updateTypoField(key, "font_weight", e.target.value)}
                                      className="w-full rounded border border-slate-300 px-1.5 py-1 text-[11px] bg-white"
                                    >
                                      <option value="normal">Normal</option>
                                      <option value="600">Semi-Bold</option>
                                      <option value="bold">Bold</option>
                                      <option value="800">Extra-Bold</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className="block text-[10px] text-slate-500 mb-0.5">Line Height</label>
                                    <input
                                      type="number"
                                      min={0.8}
                                      max={3.0}
                                      step={0.01}
                                      value={cur.line_height ?? 1.4}
                                      onChange={(e) => {
                                        const v = parseFloat(e.target.value);
                                        updateTypoField(key, "line_height", Number.isFinite(v) ? Number(v.toFixed(2)) : 1.4);
                                      }}
                                      className="w-full rounded border border-slate-300 px-1.5 py-1 text-[11px]"
                                    />
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                          <div className="p-2 rounded-lg bg-white border border-slate-200/80 space-y-1.5">
                            <div className="text-[11px] font-semibold text-slate-700">5. Emoji Sizes &amp; Numbering</div>
                            <div className="grid grid-cols-2 sm:grid-cols-2 gap-2 items-end">
                              <div>
                                <label className="block text-[10px] text-slate-500 mb-0.5">Card Title Emoji (px)</label>
                                <input
                                  type="number"
                                  min={16}
                                  max={80}
                                  step={1}
                                  value={(config as any).title_emoji_size ?? 30}
                                  onChange={(e) => setConfig((prev) => ({ ...prev, title_emoji_size: Number(e.target.value) || 30 } as any))}
                                  className="w-full rounded border border-slate-300 px-1.5 py-1 text-[11px]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] text-slate-500 mb-0.5">Body / Inline Emoji (px)</label>
                                <input
                                  type="number"
                                  min={16}
                                  max={80}
                                  step={1}
                                  value={(config as any).emoji_size ?? 26}
                                  onChange={(e) => setConfig((prev) => ({ ...prev, emoji_size: Number(e.target.value) || 26 } as any))}
                                  className="w-full rounded border border-slate-300 px-1.5 py-1 text-[11px]"
                                />
                              </div>
                              <div className="sm:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                <div>
                                  <label className="block text-[10px] text-slate-500 mb-1">Activity Number Style</label>
                                  <div className="grid grid-cols-3 gap-1.5">
                                    {([
                                      { id: "square", label: "Square" },
                                      { id: "circle", label: "Circle" },
                                      { id: "bold", label: "Bold" },
                                    ] as const).map((opt) => {
                                      const active = ((config as any).activity_number_style || "square") === opt.id;
                                      return (
                                        <button
                                          key={opt.id}
                                          type="button"
                                          onClick={() => setConfig((prev) => ({ ...prev, activity_number_style: opt.id } as any))}
                                          className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] font-medium transition ${
                                            active
                                              ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                          }`}
                                        >
                                          {opt.id === "bold" ? (
                                            <span className="font-extrabold" style={{ color: config.primary_color }}>1.</span>
                                          ) : (
                                            <span
                                              className="inline-flex items-center justify-center text-white font-bold w-4 h-4 text-[9px]"
                                              style={{
                                                borderRadius: opt.id === "square" ? "4px" : "9999px",
                                                backgroundColor: config.primary_color,
                                                border: opt.id === "square" ? "1.5px solid #1E1B4B" : undefined,
                                                boxShadow: opt.id === "square" ? "0 1.5px 0 #1E1B4B" : undefined,
                                              }}
                                            >
                                              1
                                            </span>
                                          )}
                                          <span>{opt.label}</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                                <div>
                                  <label className="block text-[10px] text-slate-500 mb-1">Page Number Style</label>
                                  <div className="grid grid-cols-3 gap-1.5">
                                    {([
                                      { id: "square", label: "Square" },
                                      { id: "circle", label: "Circle" },
                                      { id: "bold", label: "Bold" },
                                    ] as const).map((opt) => {
                                      const active = ((config as any).page_number_style || "square") === opt.id;
                                      return (
                                        <button
                                          key={opt.id}
                                          type="button"
                                          onClick={() => setConfig((prev) => ({ ...prev, page_number_style: opt.id } as any))}
                                          className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] font-medium transition ${
                                            active
                                              ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                          }`}
                                        >
                                          {opt.id === "bold" ? (
                                            <span className="font-extrabold" style={{ color: config.primary_color }}>1</span>
                                          ) : (
                                            <span
                                              className="inline-flex items-center justify-center text-white font-bold w-4 h-4 text-[9px]"
                                              style={{
                                                borderRadius: opt.id === "square" ? "4px" : "9999px",
                                                backgroundColor: config.primary_color,
                                                border: opt.id === "square" ? "1.5px solid #1E1B4B" : undefined,
                                                boxShadow: opt.id === "square" ? "0 1.5px 0 #1E1B4B" : undefined,
                                              }}
                                            >
                                              1
                                            </span>
                                          )}
                                          <span>{opt.label}</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>
                              <div className="sm:col-span-3 pt-1">
                                <div className="flex items-center justify-between gap-2 mb-1.5">
                                  <label className="block text-[10px] text-slate-500">Card Design</label>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfig((prev) => ({
                                        ...prev,
                                        card_style: "none",
                                        border_style: "none",
                                        border_enabled: false,
                                      } as any))
                                    }
                                    className="px-2 py-0.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[10px] font-medium text-slate-600 transition"
                                  >
                                    No Borders (Plain Book)
                                  </button>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                                  {CARD_STYLE_OPTIONS.map((opt) => {
                                    const active = ((config as any).card_style || "left_accent") === opt.id;
                                    const pc = config.primary_color || "#1B7F5C";
                                    const swatchStyle: React.CSSProperties =
                                      opt.id === "left_accent"
                                        ? { background: "#FFFFFF", borderLeft: `3.5px solid ${pc}`, boxShadow: "0 1px 3px rgba(15,23,42,0.12)" }
                                        : opt.id === "full_border"
                                        ? { background: "#FFFFFF", border: `1.5px solid ${pc}` }
                                        : opt.id === "soft_tint"
                                        ? { background: `${pc}18`, border: `1px solid ${pc}66` }
                                        : opt.id === "dashed"
                                        ? { background: "#FFFFFF", border: `1.5px dashed ${pc}` }
                                        : opt.id === "floating"
                                        ? { background: "#FFFFFF", boxShadow: "0 2px 6px rgba(15,23,42,0.18)" }
                                        : opt.id === "tinted_flat"
                                        ? { background: `${pc}22` }
                                        : opt.id === "offset_pop"
                                        ? { background: "#FFFFFF", border: "1.2px solid #1E293B", boxShadow: `2px 2px 0 ${pc}` }
                                        : opt.id === "double_outline"
                                        ? { background: "#FFFFFF", border: `3px double ${pc}` }
                                        : opt.id === "divider"
                                        ? { background: "transparent", borderBottom: "1.5px solid #94A3B8", borderRadius: 0 }
                                        : { background: "transparent", borderRadius: 0 };
                                    return (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => setConfig((prev) => ({ ...prev, card_style: opt.id } as any))}
                                        className={`px-2 py-1.5 rounded-lg border text-left flex flex-col gap-1 transition ${
                                          active
                                            ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                        }`}
                                      >
                                        <span className="w-full h-4 rounded-[4px] flex items-center px-1.5" style={swatchStyle}>
                                          <span className="block w-3/5 h-1 rounded-full bg-slate-300" />
                                        </span>
                                        <span className="text-[11px] font-semibold leading-tight truncate">{opt.label}</span>
                                        <span className="text-[9.5px] text-slate-400 leading-tight truncate">{opt.desc}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                              <div className="sm:col-span-3 pt-1">
                                <label className="block text-[10px] text-slate-500 mb-1">Header Strip Motif (Theme-colored, dynamic subject skills)</label>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                                  {([
                                    { id: "auto", label: "Auto (By Book)" },
                                    { id: "pencil", label: "Pencil" },
                                    { id: "ruler", label: "Ruler" },
                                    { id: "abacus", label: "Abacus" },
                                    { id: "leaf_vine", label: "Leaf Vine" },
                                    { id: "scroll_ribbon", label: "Scroll Ribbon" },
                                    { id: "logic_blocks", label: "Logic Blocks" },
                                    { id: "none", label: "None" },
                                  ] as const).map((opt) => {
                                    const active = ((config as any).header_strip_style || "auto") === opt.id;
                                    return (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => setConfig((prev) => ({ ...prev, header_strip_style: opt.id } as any))}
                                        className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium transition ${
                                          active
                                            ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                        }`}
                                      >
                                        {opt.label}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 pt-1">
                <input
                  type="checkbox"
                  checked={config.answers_in_separate_section}
                  onChange={(e) =>
                    setConfig({ ...config, answers_in_separate_section: e.target.checked })
                  }
                />
                <span>Place activity answers in a separate Revision &amp; Answer Key section</span>
              </label>
            </div>

            {/* Sub-section C2: Mandatory Academy Logo & Positioning */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Academy Logo &amp; Positioning (Included in All Books)
              </span>
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-24 rounded-lg bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0">
                      <img src={logoPreviewUrl} alt="Academy Logo Preview" className="max-h-full max-w-full object-contain" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-800">Default Academy Emblem</div>
                      <div className="text-[11px] text-slate-500">Integrated cleanly inside the footer space by default — no wasted margin or overlap</div>
                    </div>
                  </div>
                  <select
                    value={config.logo?.mode || "auto"}
                    onChange={(e) => {
                      const nextMode = e.target.value as "auto" | "manual";
                      setConfig((prev) => ({
                        ...prev,
                        logo: {
                          ...(prev.logo || {
                            enabled: true,
                            mode: nextMode,
                            position: "footer",
                            show_on_cover: true,
                            show_on_interior: true,
                          }),
                          mode: nextMode,
                          ...(nextMode === "auto"
                            ? { position: "footer" as LogoCorner, offset_x_mm: 0, offset_y_mm: 0 }
                            : {}),
                        },
                      }));
                    }}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-medium"
                  >
                    <option value="auto">In Footer (Recommended)</option>
                    <option value="manual">Manual Position</option>
                  </select>
                </div>

                {config.logo?.mode === "manual" && (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {([
                      { id: "footer", label: "In Footer" },
                      { id: "top_left", label: "Top Left" },
                      { id: "top_right", label: "Top Right" },
                      { id: "bottom_left", label: "Bottom Left" },
                      { id: "bottom_right", label: "Bottom Right" },
                    ] as Array<{ id: LogoCorner; label: string }>).map((pos) => {
                      const active = (config.logo?.position || "footer") === pos.id;
                      return (
                        <button
                          key={pos.id}
                          type="button"
                          onClick={() =>
                            setConfig((prev) => ({
                              ...prev,
                              logo: { ...(prev.logo || { enabled: true, mode: "manual", position: pos.id, show_on_cover: true, show_on_interior: true }), mode: "manual", position: pos.id },
                            }))
                          }
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                            active
                              ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                              : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                          }`}
                        >
                          {pos.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Logo Offset Sliders (shown only in Manual Position mode) */}
                {config.logo?.mode === "manual" && (
                <div className="pt-2 border-t border-slate-200/70 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-600">
                      Fine-Tune Logo Position (X: {config.logo?.offset_x_mm ?? 0}mm, Y: {config.logo?.offset_y_mm ?? 0}mm)
                    </span>
                    {((config.logo?.offset_x_mm ?? 0) !== 0 || (config.logo?.offset_y_mm ?? 0) !== 0) && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            logo: {
                              ...(prev.logo || { enabled: true, mode: "manual", position: "footer", show_on_cover: true, show_on_interior: true }),
                              offset_x_mm: 0,
                              offset_y_mm: 0,
                            },
                          }))
                        }
                        className="text-[11px] font-semibold text-emerald-700 hover:underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1 text-[11px] text-slate-600">
                      <span>Horizontal (Left ↔ Right)</span>
                      <input
                        type="range"
                        min={-40}
                        max={40}
                        step={1}
                        value={config.logo?.offset_x_mm ?? 0}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            logo: {
                              ...(prev.logo || { enabled: true, mode: "manual", position: "footer", show_on_cover: true, show_on_interior: true }),
                              offset_x_mm: Number(e.target.value),
                            },
                          }))
                        }
                        className="w-full accent-emerald-600 cursor-pointer"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-[11px] text-slate-600">
                      <span>Vertical (Up ↕ Down)</span>
                      <input
                        type="range"
                        min={-40}
                        max={40}
                        step={1}
                        value={config.logo?.offset_y_mm ?? 0}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            logo: {
                              ...(prev.logo || { enabled: true, mode: "manual", position: "footer", show_on_cover: true, show_on_interior: true }),
                              offset_y_mm: Number(e.target.value),
                            },
                          }))
                        }
                        className="w-full accent-emerald-600 cursor-pointer"
                      />
                    </label>
                  </div>
                </div>
                )}
              </div>
            </div>

            {/* Sub-section C3: Page Background Colour */}
            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Page Background Colour
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {([
                  { id: "#FFFFFF", label: "White" },
                  { id: "#FFF5E4", label: "Soft Cream" },
                  { id: "#E6F6F4", label: "Soft Mint" },
                  { id: "#F1EDFA", label: "Soft Lavender" },
                ] as Array<{ id: string; label: string }>).map((bg) => {
                  const active = (config.page_bg_color || "#FFFFFF") === bg.id;
                  return (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, page_bg_color: bg.id }))}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-xs font-semibold transition-all ${
                        active
                          ? "border-emerald-600 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-500"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                      }`}
                    >
                      <span
                        className="w-5 h-5 rounded-md border border-slate-300 shrink-0"
                        style={{ backgroundColor: bg.id }}
                      />
                      <span className="truncate">{bg.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sub-section D: Page Border Style */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Page Border Style
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {BORDER_OPTIONS.map((b) => {
                  const selected = (config.border_style || "classic_double") === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() =>
                        setConfig((prev) => ({
                          ...prev,
                          border_style: b.id,
                          border_enabled: b.id !== "none",
                        }))
                      }
                      className={`text-left p-3 rounded-xl border-2 transition-all flex items-center gap-3 ${
                        selected
                          ? "border-emerald-600 bg-emerald-50/40 shadow-sm"
                          : "border-slate-200 hover:border-slate-300 bg-white"
                      }`}
                    >
                      <svg viewBox="0 0 40 52" className="w-9 h-12 shrink-0 bg-white rounded border border-slate-100">
                        {b.id === "botanical_corners" && (
                          <>
                            <rect x="4" y="4" width="32" height="44" rx="3" fill="none" stroke={config.primary_color} strokeWidth="1" opacity="0.45" />
                            <path d="M 4 14 Q 4 4 14 4" fill="none" stroke={config.primary_color} strokeWidth="1.5" />
                            <circle cx="8" cy="8" r="1.8" fill={config.secondary_color} />
                            <path d="M 36 38 Q 36 48 26 48" fill="none" stroke={config.primary_color} strokeWidth="1.5" />
                            <circle cx="32" cy="44" r="1.8" fill={config.secondary_color} />
                          </>
                        )}
                        {b.id === "modern_editorial" && (
                          <>
                            <rect x="4" y="4" width="32" height="44" fill="none" stroke={config.primary_color} strokeWidth="0.9" opacity="0.4" />
                            <line x1="10" y1="4" x2="30" y2="4" stroke={config.secondary_color} strokeWidth="2" />
                            <line x1="10" y1="48" x2="30" y2="48" stroke={config.secondary_color} strokeWidth="2" />
                            <path d="M 4 12 L 4 4 L 12 4" fill="none" stroke={config.primary_color} strokeWidth="1.6" />
                          </>
                        )}
                        {b.id === "storybook_ornate" && (
                          <>
                            <rect x="4" y="4" width="32" height="44" rx="5" fill="none" stroke={config.primary_color} strokeWidth="1" opacity="0.5" />
                            <rect x="7" y="7" width="26" height="38" rx="3" fill="none" stroke={config.secondary_color} strokeWidth="0.8" strokeDasharray="2,2" />
                            <circle cx="8" cy="8" r="2" fill="none" stroke={config.primary_color} strokeWidth="1" />
                          </>
                        )}
                        {b.id === "art_deco" && (
                          <>
                            <rect x="4" y="4" width="32" height="44" fill="none" stroke={config.primary_color} strokeWidth="1" opacity="0.45" />
                            <rect x="7" y="7" width="26" height="38" fill="none" stroke={config.primary_color} strokeWidth="0.6" opacity="0.3" />
                            <polygon points="8,5 11,8 8,11 5,8" fill={config.secondary_color} />
                            <polygon points="32,41 35,44 32,47 29,44" fill={config.secondary_color} />
                          </>
                        )}
                        {b.id === "top_bottom_rules" && (
                          <>
                            <line x1="4" y1="5" x2="36" y2="5" stroke={config.primary_color} strokeWidth="1.8" />
                            <line x1="4" y1="8" x2="36" y2="8" stroke={config.secondary_color} strokeWidth="0.8" />
                            <line x1="4" y1="47" x2="36" y2="47" stroke={config.primary_color} strokeWidth="1.8" />
                            <line x1="4" y1="44" x2="36" y2="44" stroke={config.secondary_color} strokeWidth="0.8" />
                          </>
                        )}
                        {b.id === "classic_double" && (
                          <>
                            <rect x="4" y="4" width="32" height="44" fill="none" stroke={config.primary_color} strokeWidth="1.2" opacity="0.6" />
                            <rect x="7" y="7" width="26" height="38" fill="none" stroke={config.primary_color} strokeWidth="0.6" opacity="0.45" />
                          </>
                        )}
                        {b.id === "swiss_editorial" && (
                          <>
                            <rect x="4" y="4" width="32" height="44" fill="none" stroke={config.primary_color} strokeWidth="0.6" opacity="0.3" />
                            <line x1="4" y1="4" x2="4" y2="48" stroke={config.primary_color} strokeWidth="2.5" />
                            <line x1="7" y1="4" x2="7" y2="48" stroke={config.secondary_color} strokeWidth="0.8" />
                          </>
                        )}
                        {b.id === "soft_pill" && (
                          <>
                            <rect x="4" y="4" width="32" height="44" rx="10" fill="none" stroke={config.primary_color} strokeWidth="1.2" opacity="0.6" />
                            <rect x="7" y="7" width="26" height="38" rx="8" fill="none" stroke={config.secondary_color} strokeWidth="0.7" opacity="0.5" />
                          </>
                        )}
                        {b.id === "dashed_notebook" && (
                          <rect x="4" y="4" width="32" height="44" rx="4" fill="none" stroke={config.primary_color} strokeWidth="1.2" strokeDasharray="3,2" opacity="0.65" />
                        )}
                        {b.id === "ribbon_spread" && (
                          <>
                            <line x1="4" y1="4" x2="36" y2="4" stroke={config.primary_color} strokeWidth="0.9" opacity="0.5" />
                            <line x1="4" y1="48" x2="36" y2="48" stroke={config.primary_color} strokeWidth="0.9" opacity="0.5" />
                            <line x1="36" y1="4" x2="36" y2="48" stroke={config.primary_color} strokeWidth="1.2" opacity="0.65" />
                            <line x1="4" y1="4" x2="4" y2="48" stroke={config.secondary_color} strokeWidth="0.9" strokeDasharray="2,2" opacity="0.55" />
                            <polygon points="24,4 36,4 36,16 32,12 32,8 28,8" fill={config.primary_color} opacity="0.9" />
                            <polygon points="24,48 36,48 36,36 32,40 32,44 28,44" fill={config.primary_color} opacity="0.9" />
                            <polygon points="3,22 7,26 3,30" fill={config.secondary_color} opacity="0.85" />
                          </>
                        )}
                        {b.id === "notebook_margin" && (
                          <>
                            <rect x="4" y="4" width="32" height="44" rx="2" fill="none" stroke={config.primary_color} strokeWidth="0.7" opacity="0.4" />
                            <line x1="12" y1="4" x2="12" y2="48" stroke={config.secondary_color} strokeWidth="1" opacity="0.8" />
                            {[10, 18, 26, 34, 42].map((cy) => (
                              <circle key={cy} cx="7.5" cy={cy} r="1.6" fill="#FFFFFF" stroke={config.primary_color} strokeWidth="0.8" opacity="0.65" />
                            ))}
                          </>
                        )}
                        {b.id === "scallop_frame" && (
                          <>
                            <rect x="7" y="7" width="26" height="38" rx="4" fill="none" stroke={config.primary_color} strokeWidth="0.8" opacity="0.45" />
                            <rect x="4" y="4" width="32" height="44" rx="5" fill="none" stroke={config.secondary_color} strokeWidth="2.4" strokeLinecap="round" strokeDasharray="0.1,4.5" opacity="0.9" />
                          </>
                        )}
                        {b.id === "ticket_notch" && (
                          <>
                            <path d="M 9 4 L 31 4 A 5 5 0 0 0 36 9 L 36 43 A 5 5 0 0 0 31 48 L 9 48 A 5 5 0 0 0 4 43 L 4 9 A 5 5 0 0 0 9 4 Z" fill="none" stroke={config.primary_color} strokeWidth="1.2" opacity="0.75" />
                            <path d="M 10 7 L 30 7 A 3 3 0 0 0 33 10 L 33 42 A 3 3 0 0 0 30 45 L 10 45 A 3 3 0 0 0 7 42 L 7 10 A 3 3 0 0 0 10 7 Z" fill="none" stroke={config.secondary_color} strokeWidth="0.7" opacity="0.75" />
                          </>
                        )}
                        {b.id === "dot_frame" && (
                          <>
                            <rect x="5" y="5" width="30" height="42" rx="2" fill="none" stroke={config.primary_color} strokeWidth="1.3" strokeLinecap="round" strokeDasharray="0.8,3.6" opacity="0.75" />
                            <polygon points="5,3 7,5 5,7 3,5" fill={config.secondary_color} />
                            <polygon points="35,3 37,5 35,7 33,5" fill={config.secondary_color} />
                            <polygon points="5,45 7,47 5,49 3,47" fill={config.secondary_color} />
                            <polygon points="35,45 37,47 35,49 33,47" fill={config.secondary_color} />
                          </>
                        )}
                        {b.id === "header_footer_band" && (
                          <>
                            <rect x="0" y="0" width="40" height="5" fill={config.primary_color} opacity="0.9" />
                            <rect x="0" y="5" width="40" height="1.5" fill={config.secondary_color} opacity="0.85" />
                            <rect x="0" y="47" width="40" height="5" fill={config.primary_color} opacity="0.85" />
                            <rect x="0" y="45.5" width="40" height="1.2" fill={config.secondary_color} opacity="0.8" />
                          </>
                        )}
                        {b.id === "gradient_edge" && (
                          <>
                            <defs>
                              <linearGradient id="thumbGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor={config.primary_color} />
                                <stop offset="100%" stopColor={config.secondary_color} />
                              </linearGradient>
                            </defs>
                            <rect x="4" y="4" width="32" height="44" rx="5" fill="none" stroke="url(#thumbGrad)" strokeWidth="1.8" />
                          </>
                        )}
                        {b.id === "simple_thin" && (
                          <rect x="4" y="4" width="32" height="44" rx="2" fill="none" stroke={config.primary_color} strokeWidth="1" opacity="0.5" />
                        )}
                        {b.id === "none" && (
                          <text x="20" y="29" textAnchor="middle" fontSize="8" fill="#94a3b8">None</text>
                        )}
                      </svg>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-800 truncate">{b.name}</div>
                        <div className="text-[11px] text-slate-500 leading-tight mt-0.5">{b.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

            {/* Right Side: Exact Backend-Rendered A4 PDF Replica Preview */}
            <LiveReplicaPreview config={config} />
          </div>
          </div>
        )}
      </form>
      </div>
    </div>
  );
};
