import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookWorkflowPage } from "./BookWorkflowPage";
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
  "Poppins",
  "Fredoka",
  "Quicksand",
  "Plus Jakarta Sans",
  "Merriweather",
  "Comic Sans MS",
  "Trebuchet MS",
  "Georgia",
];

const BORDER_OPTIONS = [
  { id: "classic_double", name: "Classic Double", desc: "Traditional two-line frame" },
  { id: "corner_brackets", name: "Corner Brackets", desc: "Crisp L-brackets & hairline" },
  { id: "soft_pill", name: "Soft Pill Frame", desc: "Rounded modern workbook" },
  { id: "dashed_notebook", name: "Dashed Notebook", desc: "Stitched dashed border" },
  { id: "ribbon_spread", name: "Ribbon Spread", desc: "Mirrored outer diagonal tabs linking 2 open pages" },
  { id: "prism_corners", name: "Prism Corners", desc: "Multi-faceted geometric prism corners" },
  { id: "gallery_spread", name: "Gallery Spread", desc: "Open-spine frame with floating corner accents" },
  { id: "gradient_edge", name: "Gradient Edge", desc: "Primary-to-secondary gradient" },
  { id: "simple_thin", name: "Clean Minimalist", desc: "Single hairline frame" },
  { id: "none", name: "Borderless", desc: "No page border" },
];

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
      heading_font: "Comic Sans MS",
      heading_font_size: 14,
      heading_font_weight: "bold",
      body_font: "Comic Sans MS",
      body_font_size: 12.5,
      body_font_weight: "normal",
      text_alignment: "left",
      typography: createDefaultTypography(prev.grade, "Poppins", "Poppins"),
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
                    value={GRADE_OPTIONS.includes(config.grade) ? config.grade : "Grade 3"}
                    onChange={(e) => setConfig({ ...config, grade: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium"
                  >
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
                    value={GRADE_OPTIONS.includes(config.grade) ? config.grade : "Grade 3"}
                    onChange={(e) => setConfig({ ...config, grade: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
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
                                      step={1}
                                      value={cur.font_size ?? 12}
                                      onChange={(e) => updateTypoField(key, "font_size", Number(e.target.value) || 12)}
                                      className="w-full rounded border border-slate-300 px-1.5 py-1 text-[11px]"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] text-slate-500 mb-0.5">Weight</label>
                                    <select
                                      value={cur.font_weight || (key === "chapter_title" || key === "section_heading" || key === "footer" ? "bold" : "normal")}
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
                                      min={1.0}
                                      max={2.5}
                                      step={0.05}
                                      value={cur.line_height ?? 1.4}
                                      onChange={(e) => updateTypoField(key, "line_height", Number(e.target.value) || 1.4)}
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
                                  min={12}
                                  max={48}
                                  step={1}
                                  value={(config as any).title_emoji_size ?? 24}
                                  onChange={(e) => setConfig((prev) => ({ ...prev, title_emoji_size: Number(e.target.value) || 24 } as any))}
                                  className="w-full rounded border border-slate-300 px-1.5 py-1 text-[11px]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] text-slate-500 mb-0.5">Body / Inline Emoji (px)</label>
                                <input
                                  type="number"
                                  min={12}
                                  max={48}
                                  step={1}
                                  value={(config as any).emoji_size ?? 20}
                                  onChange={(e) => setConfig((prev) => ({ ...prev, emoji_size: Number(e.target.value) || 20 } as any))}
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
                                      const active = ((config as any).activity_number_style || "circle") === opt.id;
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
                                      const active = ((config as any).page_number_style || "circle") === opt.id;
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
                                <label className="block text-[10px] text-slate-500 mb-1">Card Design</label>
                                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                                  {([
                                    { id: "left_accent", label: "Left Accent" },
                                    { id: "full_border", label: "Full Border" },
                                    { id: "top_bar", label: "Top Bar" },
                                    { id: "soft_tint", label: "Soft Tint" },
                                    { id: "dashed", label: "Dashed" },
                                  ] as const).map((opt) => {
                                    const active = ((config as any).card_style || "left_accent") === opt.id;
                                    return (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => setConfig((prev) => ({ ...prev, card_style: opt.id } as any))}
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
                      <div className="text-[11px] text-slate-500">Placed consistently without overlapping borders or text</div>
                    </div>
                  </div>
                  <select
                    value={config.logo?.mode || "auto"}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        logo: { ...(prev.logo || { enabled: true, mode: "auto", position: "top_right", show_on_cover: true, show_on_interior: true }), mode: e.target.value as "auto" | "manual" },
                      }))
                    }
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-medium"
                  >
                    <option value="auto">Automatic Corner</option>
                    <option value="manual">Manual Position</option>
                  </select>
                </div>

                {config.logo?.mode === "manual" && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {([
                      { id: "top_left", label: "Top Left" },
                      { id: "top_right", label: "Top Right" },
                      { id: "bottom_left", label: "Bottom Left" },
                      { id: "bottom_right", label: "Bottom Right" },
                    ] as Array<{ id: LogoCorner; label: string }>).map((pos) => {
                      const active = (config.logo?.position || "top_right") === pos.id;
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

                {/* Logo Offset Sliders (Move away from border corners) */}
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
                              ...(prev.logo || { enabled: true, mode: "auto", position: "top_right", show_on_cover: true, show_on_interior: true }),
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
                              ...(prev.logo || { enabled: true, mode: "auto", position: "top_right", show_on_cover: true, show_on_interior: true }),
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
                              ...(prev.logo || { enabled: true, mode: "auto", position: "top_right", show_on_cover: true, show_on_interior: true }),
                              offset_y_mm: Number(e.target.value),
                            },
                          }))
                        }
                        className="w-full accent-emerald-600 cursor-pointer"
                      />
                    </label>
                  </div>
                </div>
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
                        setConfig({
                          ...config,
                          border_style: b.id,
                          border_enabled: b.id !== "none",
                        })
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
                        {b.id === "corner_brackets" && (
                          <>
                            <rect x="4" y="4" width="32" height="44" fill="none" stroke={config.primary_color} strokeWidth="0.5" opacity="0.25" />
                            <path d="M 4 12 L 4 4 L 12 4 M 28 4 L 36 4 L 36 12 M 4 40 L 4 48 L 12 48 M 28 48 L 36 48 L 36 40" fill="none" stroke={config.primary_color} strokeWidth="1.6" />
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
                        {b.id === "prism_corners" && (
                          <>
                            <rect x="4" y="4" width="32" height="44" fill="none" stroke={config.primary_color} strokeWidth="0.6" opacity="0.3" />
                            <polygon points="4,4 16,4 9,9 4,16" fill={config.primary_color} opacity="0.85" />
                            <polygon points="4,4 11,4 4,11" fill={config.secondary_color} opacity="0.85" />
                            <polygon points="36,4 24,4 31,9 36,16" fill={config.primary_color} opacity="0.85" />
                            <polygon points="36,4 29,4 36,11" fill={config.secondary_color} opacity="0.85" />
                            <polygon points="4,48 16,48 9,43 4,36" fill={config.primary_color} opacity="0.85" />
                            <polygon points="4,48 11,48 4,41" fill={config.secondary_color} opacity="0.85" />
                            <polygon points="36,48 24,48 31,43 36,36" fill={config.primary_color} opacity="0.85" />
                            <polygon points="36,48 29,48 36,41" fill={config.secondary_color} opacity="0.85" />
                          </>
                        )}
                        {b.id === "gallery_spread" && (
                          <>
                            <line x1="8" y1="4" x2="36" y2="4" stroke={config.primary_color} strokeWidth="0.9" opacity="0.5" />
                            <line x1="8" y1="48" x2="36" y2="48" stroke={config.primary_color} strokeWidth="0.9" opacity="0.5" />
                            <line x1="36" y1="4" x2="36" y2="48" stroke={config.primary_color} strokeWidth="1.2" opacity="0.6" />
                            <rect x="3" y="3" width="7" height="3" fill={config.secondary_color} opacity="0.88" />
                            <rect x="3" y="46" width="7" height="3" fill={config.secondary_color} opacity="0.88" />
                            <path d="M 24 4 L 36 4 L 36 16 L 33 16 L 33 7 L 24 7 Z" fill={config.primary_color} opacity="0.88" />
                            <path d="M 24 48 L 36 48 L 36 36 L 33 36 L 33 45 L 24 45 Z" fill={config.primary_color} opacity="0.88" />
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

            {/* Sub-section E: Image Frame Shape */}
            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Image Frame Shape
              </span>
              <div className="grid grid-cols-4 gap-2.5">
                {[
                  { id: "rounded", label: "Rounded", radius: "10px" },
                  { id: "rectangle", label: "Rectangle", radius: "0px" },
                  { id: "circle", label: "Circle", radius: "9999px" },
                  { id: "arch", label: "Arch", radius: "999px 999px 6px 6px" },
                ].map((s) => {
                  const selected = ((config as any).image_shape || "rounded") === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setConfig({ ...config, image_shape: s.id } as any)}
                      className={`p-2.5 rounded-xl border-2 flex flex-col items-center gap-1.5 transition-all ${
                        selected
                          ? "border-emerald-600 bg-emerald-50/40"
                          : "border-slate-200 hover:border-slate-300 bg-white"
                      }`}
                    >
                      <div
                        className="w-7 h-7 border-2"
                        style={{
                          borderRadius: s.radius,
                          borderColor: config.primary_color,
                          backgroundColor: `${config.secondary_color}25`,
                        }}
                      />
                      <span className="text-[11px] font-semibold text-slate-700">{s.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

            {/* Right Side: Fixed Non-Scrolling Book Page Preview */}
            <div className="hidden lg:flex lg:w-1/2 lg:h-full flex-col items-center justify-center bg-slate-100/90 rounded-2xl border border-slate-200 p-6 overflow-hidden">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Live {config.page_size} {config.dimensions.orientation} Preview • {config.body_font_size ?? 11}pt base
              </div>
              <div
                className="relative shadow-lg border border-slate-200 overflow-hidden flex flex-col justify-between transition-all duration-300"
                style={{
                  backgroundColor: config.page_bg_color || "#FFFFFF",
                  aspectRatio: config.dimensions.orientation === "landscape" ? "297 / 210" : "210 / 297",
                  height: config.dimensions.orientation === "landscape" ? "auto" : "100%",
                  width: config.dimensions.orientation === "landscape" ? "100%" : "auto",
                  maxHeight: "100%",
                  maxWidth: "100%",
                  padding: "7%",
                  fontFamily: config.body_font,
                  fontSize: `${Math.max(7, (config.body_font_size ?? 11) * 0.72)}pt`,
                }}
              >
                {/* Selected Border SVG Overlay */}
                {config.border_style !== "none" && (
                  <svg
                    viewBox={config.dimensions.orientation === "landscape" ? "0 0 297 210" : "0 0 210 297"}
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 w-full h-full"
                  >
                    {(() => {
                      const W = config.dimensions.orientation === "landscape" ? 297 : 210;
                      const H = config.dimensions.orientation === "landscape" ? 210 : 297;
                      const bs = config.border_style || "classic_double";
                      if (bs === "botanical_corners") {
                        return (
                          <>
                            <rect x="8" y="8" width={W - 16} height={H - 16} rx="4" fill="none" stroke={config.primary_color} strokeWidth="0.8" opacity="0.35" />
                            <path d="M 8 28 Q 8 8 28 8" fill="none" stroke={config.primary_color} strokeWidth="1.4" opacity="0.7" />
                            <circle cx="14" cy="14" r="2.2" fill={config.secondary_color} opacity="0.8" />
                            <path d={`M ${W - 8} 28 Q ${W - 8} 8 ${W - 28} 8`} fill="none" stroke={config.primary_color} strokeWidth="1.4" opacity="0.7" />
                            <circle cx={W - 14} cy="14" r="2.2" fill={config.secondary_color} opacity="0.8" />
                            <path d={`M 8 ${H - 28} Q 8 ${H - 8} 28 ${H - 8}`} fill="none" stroke={config.primary_color} strokeWidth="1.4" opacity="0.7" />
                            <circle cx="14" cy={H - 14} r="2.2" fill={config.secondary_color} opacity="0.8" />
                            <path d={`M ${W - 8} ${H - 28} Q ${W - 8} ${H - 8} ${W - 28} ${H - 8}`} fill="none" stroke={config.primary_color} strokeWidth="1.4" opacity="0.7" />
                            <circle cx={W - 14} cy={H - 14} r="2.2" fill={config.secondary_color} opacity="0.8" />
                          </>
                        );
                      }
                      if (bs === "modern_editorial") {
                        return (
                          <>
                            <rect x="8" y="8" width={W - 16} height={H - 16} fill="none" stroke={config.primary_color} strokeWidth="0.7" opacity="0.3" />
                            <line x1="35" y1="8" x2={W - 35} y2="8" stroke={config.secondary_color} strokeWidth="2" opacity="0.75" />
                            <line x1="35" y1={H - 8} x2={W - 35} y2={H - 8} stroke={config.secondary_color} strokeWidth="2" opacity="0.75" />
                          </>
                        );
                      }
                      if (bs === "storybook_ornate") {
                        return (
                          <>
                            <rect x="8" y="8" width={W - 16} height={H - 16} rx="8" fill="none" stroke={config.primary_color} strokeWidth="0.9" opacity="0.4" />
                            <rect x="12" y="12" width={W - 24} height={H - 24} rx="6" fill="none" stroke={config.secondary_color} strokeWidth="0.6" strokeDasharray="3,3" opacity="0.55" />
                          </>
                        );
                      }
                      if (bs === "art_deco") {
                        return (
                          <>
                            <rect x="8" y="8" width={W - 16} height={H - 16} fill="none" stroke={config.primary_color} strokeWidth="0.8" opacity="0.4" />
                            <rect x="12" y="12" width={W - 24} height={H - 24} fill="none" stroke={config.primary_color} strokeWidth="0.5" opacity="0.25" />
                            <polygon points="14,9 18,13 14,17 10,13" fill={config.secondary_color} opacity="0.85" />
                            <polygon points={`${W - 14},9 ${W - 10},13 ${W - 14},17 ${W - 18},13`} fill={config.secondary_color} opacity="0.85" />
                          </>
                        );
                      }
                      if (bs === "corner_brackets") {
                        return (
                          <>
                            <rect x="8" y="8" width={W - 16} height={H - 16} fill="none" stroke={config.primary_color} strokeWidth="0.6" opacity="0.25" />
                            <path d={`M 8 28 L 8 8 L 28 8 M ${W - 28} 8 L ${W - 8} 8 L ${W - 8} 28 M 8 ${H - 28} L 8 ${H - 8} L 28 ${H - 8} M ${W - 28} ${H - 8} L ${W - 8} ${H - 8} L ${W - 8} ${H - 28}`} fill="none" stroke={config.primary_color} strokeWidth="2.0" opacity="0.75" />
                          </>
                        );
                      }
                      if (bs === "top_bottom_rules") {
                        return (
                          <>
                            <line x1="8" y1="8" x2={W - 8} y2="8" stroke={config.primary_color} strokeWidth="2.0" opacity="0.75" />
                            <line x1="8" y1="12" x2={W - 8} y2="12" stroke={config.secondary_color} strokeWidth="0.8" opacity="0.65" />
                            <line x1="8" y1={H - 8} x2={W - 8} y2={H - 8} stroke={config.primary_color} strokeWidth="2.0" opacity="0.75" />
                            <line x1="8" y1={H - 12} x2={W - 8} y2={H - 12} stroke={config.secondary_color} strokeWidth="0.8" opacity="0.65" />
                          </>
                        );
                      }
                      if (bs === "classic_double") {
                        return (
                          <>
                            <rect x="8" y="8" width={W - 16} height={H - 16} fill="none" stroke={config.primary_color} strokeWidth="1.4" opacity="0.5" />
                            <rect x="12" y="12" width={W - 24} height={H - 24} fill="none" stroke={config.primary_color} strokeWidth="0.7" opacity="0.38" />
                          </>
                        );
                      }
                      if (bs === "swiss_editorial") {
                        return (
                          <>
                            <rect x="8" y="8" width={W - 16} height={H - 16} fill="none" stroke={config.primary_color} strokeWidth="0.7" opacity="0.28" />
                            <line x1="8" y1="8" x2="8" y2={H - 8} stroke={config.primary_color} strokeWidth="3.2" opacity="0.8" />
                            <line x1="12" y1="8" x2="12" y2={H - 8} stroke={config.secondary_color} strokeWidth="1.0" opacity="0.7" />
                          </>
                        );
                      }
                      if (bs === "soft_pill") {
                        return (
                          <>
                            <rect x="8" y="8" width={W - 16} height={H - 16} rx="22" fill="none" stroke={config.primary_color} strokeWidth="1.4" opacity="0.5" />
                            <rect x="12" y="12" width={W - 24} height={H - 24} rx="18" fill="none" stroke={config.secondary_color} strokeWidth="0.8" opacity="0.4" />
                          </>
                        );
                      }
                      if (bs === "dashed_notebook") {
                        return <rect x="8" y="8" width={W - 16} height={H - 16} rx="10" fill="none" stroke={config.primary_color} strokeWidth="1.3" strokeDasharray="6,4" opacity="0.6" />;
                      }
                      if (bs === "ribbon_spread") {
                        return (
                          <>
                            <line x1="8" y1="8" x2={W - 8} y2="8" stroke={config.primary_color} strokeWidth="0.9" opacity="0.45" />
                            <line x1="8" y1={H - 8} x2={W - 8} y2={H - 8} stroke={config.primary_color} strokeWidth="0.9" opacity="0.45" />
                            <line x1={W - 8} y1="8" x2={W - 8} y2={H - 8} stroke={config.primary_color} strokeWidth="1.2" opacity="0.6" />
                            <line x1="8" y1="8" x2="8" y2={H - 8} stroke={config.secondary_color} strokeWidth="0.8" strokeDasharray="3,3" opacity="0.5" />
                            <polygon points={`${W - 32},7 ${W - 7},7 ${W - 7},32 ${W - 14},25 ${W - 14},14 ${W - 25},14`} fill={config.primary_color} opacity="0.9" />
                            <polygon points={`${W - 25},10 ${W - 10},10 ${W - 10},25 ${W - 14},21 ${W - 14},14 ${W - 21},14`} fill={config.secondary_color} opacity="0.85" />
                            <polygon points={`${W - 32},${H - 7} ${W - 7},${H - 7} ${W - 7},${H - 32} ${W - 14},${H - 25} ${W - 14},${H - 14} ${W - 25},${H - 14}`} fill={config.primary_color} opacity="0.9" />
                            <polygon points={`${W - 25},${H - 10} ${W - 10},${H - 10} ${W - 10},${H - 25} ${W - 14},${H - 21} ${W - 14},${H - 14} ${W - 21},${H - 14}`} fill={config.secondary_color} opacity="0.85" />
                            <polygon points={`7,${H / 2 - 12} 12,${H / 2} 7,${H / 2 + 12}`} fill={config.secondary_color} opacity="0.75" />
                          </>
                        );
                      }
                      if (bs === "prism_corners") {
                        return (
                          <>
                            <rect x="8" y="8" width={W - 16} height={H - 16} fill="none" stroke={config.primary_color} strokeWidth="0.6" opacity="0.28" />
                            {[
                              [8, 8, 1, 1],
                              [W - 8, 8, -1, 1],
                              [8, H - 8, 1, -1],
                              [W - 8, H - 8, -1, -1],
                            ].map(([tx, ty, sx, sy], idx) => (
                              <g key={idx} transform={`translate(${tx},${ty}) scale(${sx},${sy})`}>
                                <polygon points="0,0 22,0 12,7 7,12 0,22" fill={config.primary_color} opacity="0.85" />
                                <polygon points="0,0 14,0 0,14" fill={config.secondary_color} opacity="0.82" />
                                <polygon points="9,9 17,9 9,17" fill={config.primary_color} opacity="0.35" />
                                <rect x="23" y="1" width="7" height="2.5" fill={config.secondary_color} opacity="0.78" />
                                <rect x="1" y="23" width="2.5" height="7" fill={config.secondary_color} opacity="0.78" />
                              </g>
                            ))}
                          </>
                        );
                      }
                      if (bs === "gallery_spread") {
                        return (
                          <>
                            <line x1="16" y1="8" x2={W - 8} y2="8" stroke={config.primary_color} strokeWidth="0.9" opacity="0.48" />
                            <line x1="16" y1={H - 8} x2={W - 8} y2={H - 8} stroke={config.primary_color} strokeWidth="0.9" opacity="0.48" />
                            <line x1={W - 8} y1="8" x2={W - 8} y2={H - 8} stroke={config.primary_color} strokeWidth="1.2" opacity="0.58" />
                            <rect x="6" y="6" width="12" height="4" fill={config.secondary_color} opacity="0.85" />
                            <rect x="6" y={H - 10} width="12" height="4" fill={config.secondary_color} opacity="0.85" />
                            <path d={`M ${W - 28} 8 L ${W - 8} 8 L ${W - 8} 28 L ${W - 13} 28 L ${W - 13} 13 L ${W - 28} 13 Z`} fill={config.primary_color} opacity="0.88" />
                            <rect x={W - 19} y="16" width="4" height="4" fill={config.secondary_color} opacity="0.9" />
                            <path d={`M ${W - 28} ${H - 8} L ${W - 8} ${H - 8} L ${W - 8} ${H - 28} L ${W - 13} ${H - 28} L ${W - 13} ${H - 13} L ${W - 28} ${H - 13} Z`} fill={config.primary_color} opacity="0.88" />
                            <rect x={W - 19} y={H - 20} width="4" height="4" fill={config.secondary_color} opacity="0.9" />
                          </>
                        );
                      }
                      if (bs === "gradient_edge") {
                        return (
                          <>
                            <defs>
                              <linearGradient id="prevGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor={config.primary_color} stopOpacity="0.7" />
                                <stop offset="100%" stopColor={config.secondary_color} stopOpacity="0.7" />
                              </linearGradient>
                            </defs>
                            <rect x="8" y="8" width={W - 16} height={H - 16} rx="12" fill="none" stroke="url(#prevGrad)" strokeWidth="2.0" />
                          </>
                        );
                      }
                      return <rect x="8" y="8" width={W - 16} height={H - 16} rx="4" fill="none" stroke={config.primary_color} strokeWidth="0.8" opacity="0.4" />;
                    })()}
                  </svg>
                )}

                {/* Draggable Academy Logo Overlay in Live Preview */}
                {(() => {
                  const pos = config.logo?.mode === "manual" ? config.logo.position : "top_right";
                  const posCls =
                    pos === "top_left"
                      ? "top-[6%] left-[6%]"
                      : pos === "bottom_left"
                      ? "bottom-[6%] left-[6%]"
                      : pos === "bottom_right"
                      ? "bottom-[6%] right-[6%]"
                      : "top-[6%] right-[6%]";
                  const ox = config.logo?.offset_x_mm ?? 0;
                  const oy = config.logo?.offset_y_mm ?? 0;
                  return (
                    <div
                      title="Drag to move MI WAY logo away from border corners"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const startX = e.clientX;
                        const startY = e.clientY;
                        const origOx = ox;
                        const origOy = oy;
                        const parentRect = e.currentTarget.parentElement?.getBoundingClientRect();
                        const mmPerPx = parentRect && parentRect.width > 0 ? 210 / parentRect.width : 0.8;

                        const onMove = (ev: PointerEvent) => {
                          const nextOx = Math.round((origOx + (ev.clientX - startX) * mmPerPx) * 10) / 10;
                          const nextOy = Math.round((origOy + (ev.clientY - startY) * mmPerPx) * 10) / 10;
                          setConfig((prev) => ({
                            ...prev,
                            logo: {
                              ...(prev.logo || {
                                enabled: true,
                                mode: "auto",
                                position: "top_right",
                                show_on_cover: true,
                                show_on_interior: true,
                                height_mm: 10.5,
                              }),
                              offset_x_mm: nextOx,
                              offset_y_mm: nextOy,
                            },
                          }));
                        };

                        const onUp = () => {
                          window.removeEventListener("pointermove", onMove);
                          window.removeEventListener("pointerup", onUp);
                        };

                        window.addEventListener("pointermove", onMove);
                        window.addEventListener("pointerup", onUp);
                      }}
                      style={{ transform: `translate(${ox * 1.25}px, ${oy * 1.25}px)`, touchAction: "none" }}
                      className={`absolute ${posCls} z-20 cursor-grab active:cursor-grabbing select-none bg-white/90 rounded px-1 py-0.5 ring-1 ring-slate-300/80 hover:ring-indigo-500`}
                    >
                      <img
                        src={logoPreviewUrl}
                        alt="Academy Logo"
                        draggable={false}
                        className="h-4 w-auto object-contain pointer-events-none"
                      />
                    </div>
                  );
                })()}

                {/* Dynamic 2-Column Workbook Header */}
                <div
                  className="relative z-10 flex items-start justify-between gap-2 pb-1.5 mb-2 mt-2"
                  style={{ borderBottom: `2px solid ${config.primary_color}` }}
                >
                  <div className="min-w-0 flex-1">
                    <span
                      className="inline-block px-2 py-0.5 rounded-full text-[7px] font-bold uppercase tracking-wider text-white mb-0.5"
                      style={{ backgroundColor: config.primary_color }}
                    >
                      {config.subject || "Lesson"}
                    </span>
                    <div
                      style={{
                        fontFamily: config.typography?.chapter_title?.font_family || config.heading_font,
                        fontSize: `${((config.typography?.chapter_title?.font_size ?? 22) * 0.72).toFixed(1)}pt`,
                        fontWeight: config.typography?.chapter_title?.font_weight || config.heading_font_weight || "bold",
                        color: config.primary_color,
                        lineHeight: config.typography?.chapter_title?.line_height ?? 1.15,
                      }}
                    >
                      {config.title === "Auto-Extracted Book" ? "Understanding the Core Idea" : config.title}
                    </div>
                  </div>
                </div>

                {/* 3 Realistic White Left-Bordered Cards Preview */}
                <div className="relative z-10 flex-1 space-y-2 overflow-hidden">
                  {[
                    {
                      title: "1. Read & Explore",
                      emoji: "📖",
                      body: "A well-designed workbook page balances clear typography, pure white shadowed cards, and generous margins.",
                    },
                    {
                      title: "2. Circle the Answer",
                      emoji: "🍎",
                      body: "Look at the picture and circle the correct word:  a  /  an  apple.",
                    },
                    {
                      title: "3. Write & Practice",
                      emoji: "✏️",
                      body: "Write one short sentence using your new word on the line below.",
                    },
                  ].map((card, idx) => {
                    const cs = (config as any).card_style || "left_accent";
                    const accent = idx === 1 ? config.secondary_color : config.primary_color;
                    const cardBoxStyle: React.CSSProperties =
                      cs === "full_border"
                        ? { border: `2px solid ${accent}`, backgroundColor: "#FFFFFF", boxShadow: "0 2px 6px rgba(15, 23, 42, 0.06)" }
                        : cs === "top_bar"
                        ? { borderTop: `4px solid ${accent}`, border: `1px solid #E2E8F0`, borderTopWidth: "4px", borderTopColor: accent, backgroundColor: "#FFFFFF", boxShadow: "0 2px 8px rgba(15, 23, 42, 0.08)" }
                        : cs === "soft_tint"
                        ? { border: `1.5px solid ${accent}40`, backgroundColor: `${accent}12` }
                        : cs === "dashed"
                        ? { border: `2px dashed ${accent}`, backgroundColor: "#FFFFFF" }
                        : { borderLeft: `4px solid ${accent}`, backgroundColor: "#FFFFFF", boxShadow: "0 3px 10px rgba(15, 23, 42, 0.12), 0 1px 3px rgba(15, 23, 42, 0.06)" };
                    return (
                    <div
                      key={card.title}
                      className="rounded-xl p-2"
                      style={cardBoxStyle}
                    >
                      <div
                        className="flex items-center justify-between gap-2"
                        style={{
                          fontFamily: config.typography?.section_heading?.font_family || config.heading_font,
                          fontSize: `${((config.typography?.section_heading?.font_size ?? 16) * 0.72).toFixed(1)}pt`,
                          fontWeight: config.typography?.section_heading?.font_weight || config.heading_font_weight || "bold",
                          color: "#0F172A",
                          lineHeight: config.typography?.section_heading?.line_height ?? 1.25,
                        }}
                      >
                        <span className="flex items-center gap-1.5">
                          {(() => {
                            const actStyle = (config as any).activity_number_style || "circle";
                            const num = idx + 1;
                            if (actStyle === "bold") {
                              return <span style={{ color: config.primary_color, fontWeight: 800 }}>{num}.</span>;
                            }
                            return (
                              <span
                                className="inline-flex items-center justify-center text-white font-bold shrink-0"
                                style={{
                                  width: "16px",
                                  height: "16px",
                                  fontSize: "9px",
                                  borderRadius: actStyle === "square" ? "5px" : "9999px",
                                  backgroundColor: idx === 1 ? config.secondary_color : config.primary_color,
                                  border: actStyle === "square" ? "1.5px solid #1E1B4B" : undefined,
                                  boxShadow: actStyle === "square" ? "0 2px 0 #1E1B4B" : undefined,
                                }}
                              >
                                {num}
                              </span>
                            );
                          })()}
                          <span>{card.title.replace(/^\d+\.\s*/, "")}</span>
                        </span>
                        <span
                          style={{
                            fontSize: `${(((config as any).title_emoji_size ?? 24) * 0.72).toFixed(1)}px`,
                            lineHeight: 1,
                          }}
                        >
                          {card.emoji}
                        </span>
                      </div>
                      <p
                        className="text-slate-700 mt-0.5"
                        style={{
                          fontFamily: config.typography?.paragraph?.font_family || config.body_font,
                          fontWeight: config.typography?.paragraph?.font_weight || config.body_font_weight || "normal",
                          fontSize: `${((config.typography?.paragraph?.font_size ?? 13) * 0.72).toFixed(1)}pt`,
                          lineHeight: config.typography?.paragraph?.line_height ?? 1.45,
                        }}
                      >
                        {idx === 1 ? (
                          <>
                            Look at the picture and circle the correct word:{" "}
                            <span style={{ fontSize: `${(((config as any).emoji_size ?? 20) * 0.72).toFixed(1)}px`, verticalAlign: "-0.15em" }}>🍎</span>{" "}
                            a / an apple.
                          </>
                        ) : (
                          card.body
                        )}
                      </p>
                    </div>
                    );
                  })}
                </div>

                {/* Page Footer */}
                <div
                  className="relative z-10 flex items-center justify-between pt-1.5 mt-2 border-t border-slate-300 text-slate-500"
                  style={{
                    fontFamily: config.typography?.footer?.font_family || config.body_font,
                    fontWeight: config.typography?.footer?.font_weight || "bold",
                    fontSize: `${((config.typography?.footer?.font_size ?? 9) * 0.72).toFixed(1)}pt`,
                    lineHeight: config.typography?.footer?.line_height ?? 1.3,
                  }}
                >
                  <span>{config.author || "MI WAY Academy • Grade 1"}</span>
                  {(() => {
                    const pgStyle = (config as any).page_number_style || "circle";
                    if (pgStyle === "bold") {
                      return <span style={{ fontWeight: 800, color: config.primary_color }}>1</span>;
                    }
                    return (
                      <span
                        className="inline-flex items-center justify-center text-white font-bold"
                        style={{
                          width: "16px",
                          height: "16px",
                          fontSize: "8.5px",
                          borderRadius: pgStyle === "square" ? "5px" : "9999px",
                          backgroundColor: config.primary_color,
                          border: pgStyle === "square" ? "1.5px solid #1E1B4B" : undefined,
                          boxShadow: pgStyle === "square" ? "0 2px 0 #1E1B4B" : undefined,
                        }}
                      >
                        1
                      </span>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>
          </div>
        )}
      </form>
      </div>
    </div>
  );
};
