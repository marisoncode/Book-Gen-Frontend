import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  Clock,
  Copy,
  Lock,
  Plus,
  Redo2,
  RefreshCw,
  Save,
  Square,
  Trash2,
  Type,
  Undo2,
  Unlock,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { api } from "../../services/api";
import type { BlockType, ContentBlock, PageData } from "../../types/book";

interface PageEditorProps {
  bookId: string;
  pages: PageData[];
  initialPageIndex?: number;
  onPageIndexChange?: (idx: number) => void;
  onPagesChanged: (pages: PageData[]) => void;
  onBack?: () => void;
}

const TEMPLATE_OPTIONS = [
  { id: "lesson", label: "Lesson" },
  { id: "activity", label: "Activity" },
  { id: "quiz", label: "Quiz (MCQ)" },
  { id: "matching", label: "Matching" },
  { id: "toc", label: "Table of Contents" },
  { id: "answer_key", label: "Answer Key" },
  { id: "cover", label: "Cover" },
  { id: "back_cover", label: "Back Cover" },
];

const SLOT_OPTIONS = ["header", "main", "aside", "footer"] as const;
const SLOT_SIZE_OPTIONS: Array<{ id: ContentBlock["slot_size"]; label: string }> = [
  { id: "sm", label: "Small" },
  { id: "md", label: "Medium" },
  { id: "lg", label: "Large" },
  { id: "full", label: "Full" },
];

export const PageEditor: React.FC<PageEditorProps> = ({
  bookId,
  pages,
  initialPageIndex = 0,
  onPageIndexChange,
  onPagesChanged,
  onBack,
}) => {
  const [activeIdx, setActiveIdx] = useState(initialPageIndex);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<"preview" | "blocks" | "properties">("preview");
  const [history, setHistory] = useState<PageData[]>([]);
  const [future, setFuture] = useState<PageData[]>([]);
  const [dirty, setDirty] = useState(false);
  const [versions, setVersions] = useState<
    Array<{ version_id: string; saved_at: string; reason: string; title: string }>
  >([]);

  useEffect(() => {
    if (initialPageIndex >= 0 && initialPageIndex < pages.length) {
      setActiveIdx(initialPageIndex);
    }
  }, [initialPageIndex, pages.length]);

  const currentPage = pages[activeIdx] || null;
  const blocks: ContentBlock[] = currentPage?.blocks || [];
  const selectedBlock = blocks.find((b) => b.block_id === selectedBlockId) || blocks[0] || null;

  useEffect(() => {
    setSelectedBlockId(currentPage?.blocks?.[0]?.block_id || null);
    setHistory([]);
    setFuture([]);
    if (currentPage) {
      api.listPageVersions(bookId, currentPage.page_id).then(setVersions).catch(() => setVersions([]));
    }
  }, [activeIdx, bookId, currentPage?.page_id]);

  const selectPage = (idx: number) => {
    setActiveIdx(idx);
    onPageIndexChange?.(idx);
  };

  const updateCurrentPage = (updater: (p: PageData) => PageData, recordHistory = true) => {
    if (!currentPage) return;
    if (recordHistory) {
      setHistory((h) => [...h.slice(-20), currentPage]);
      setFuture([]);
    }
    const next = updater(currentPage);
    onPagesChanged(pages.map((p, i) => (i === activeIdx ? next : p)));
    setDirty(true);
  };

  const updateSelectedBlock = (patch: Partial<ContentBlock>) => {
    if (!selectedBlock) return;
    updateCurrentPage((p) => ({
      ...p,
      blocks: (p.blocks || []).map((b) =>
        b.block_id === selectedBlock.block_id ? { ...b, ...patch } : b
      ),
    }));
  };

  // Debounced 2s autosave — saves blocks & refreshes HTML preview timestamp
  useEffect(() => {
    if (!dirty || !currentPage) return;
    const timer = setTimeout(async () => {
      try {
        const saved = await api.updatePage(bookId, currentPage.page_id, currentPage);
        onPagesChanged(pages.map((p) => (p.page_id === saved.page_id ? saved : p)));
        setDirty(false);
        setStatusMsg("Autosaved.");
      } catch {
        // manual Save remains available
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [dirty, currentPage, bookId, pages, onPagesChanged]);

  const handleSavePage = async () => {
    if (!currentPage) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      const saved = await api.updatePage(bookId, currentPage.page_id, currentPage);
      onPagesChanged(pages.map((p, i) => (i === activeIdx ? saved : p)));
      setDirty(false);
      setStatusMsg("Saved & preview updated.");
      api.listPageVersions(bookId, saved.page_id).then(setVersions).catch(() => {});
    } catch (e) {
      setStatusMsg(`Save failed: ${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleUndo = () => {
    if (history.length === 0 || !currentPage) return;
    const prev = history[history.length - 1];
    setHistory(history.slice(0, -1));
    setFuture((f) => [currentPage, ...f]);
    onPagesChanged(pages.map((p, i) => (i === activeIdx ? prev : p)));
    setDirty(true);
  };

  const handleRedo = () => {
    if (future.length === 0 || !currentPage) return;
    const next = future[0];
    setFuture(future.slice(1));
    setHistory((h) => [...h, currentPage]);
    onPagesChanged(pages.map((p, i) => (i === activeIdx ? next : p)));
    setDirty(true);
  };

  const handleAddBlock = (btype: BlockType) => {
    if (!currentPage) return;
    const id = `${currentPage.page_id}_blk_${Date.now().toString().slice(-4)}`;
    const newBlock: ContentBlock = {
      block_id: id,
      block_type: btype,
      slot: btype === "image_slot" ? "aside" : btype === "callout" ? "footer" : "main",
      slot_size: "md",
      title: btype === "callout" ? "Tip" : btype === "bullet_list" ? "Key Points" : "",
      text:
        btype === "paragraph"
          ? "New paragraph content."
          : btype === "callout"
          ? "Helpful tip for students."
          : "",
      items: btype === "bullet_list" ? ["Point 1", "Point 2"] : [],
    };
    updateCurrentPage((p) => ({ ...p, blocks: [...(p.blocks || []), newBlock] }));
    setSelectedBlockId(id);
  };

  const handleMoveBlock = (idx: number, dir: -1 | 1) => {
    if (!currentPage) return;
    const target = idx + dir;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    updateCurrentPage((p) => ({ ...p, blocks: next }));
  };

  const handleDeleteBlock = (blockId: string) => {
    if (!currentPage) return;
    updateCurrentPage((p) => ({
      ...p,
      blocks: (p.blocks || []).filter((b) => b.block_id !== blockId),
    }));
    if (selectedBlockId === blockId) {
      setSelectedBlockId(null);
    }
  };

  const handleRegenerate = async (mode: "text" | "redesign") => {
    if (!currentPage) return;
    setSaving(true);
    try {
      const updated = await api.regeneratePage(bookId, currentPage.page_id, mode);
      onPagesChanged(pages.map((p, i) => (i === activeIdx ? updated : p)));
      setStatusMsg(`Page ${currentPage.page_number} regenerated (${mode}).`);
    } catch (e) {
      setStatusMsg(`Regenerate failed: ${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleLock = async () => {
    if (!currentPage) return;
    setSaving(true);
    try {
      const updated = await api.lockPage(bookId, currentPage.page_id, !currentPage.locked);
      onPagesChanged(pages.map((p, i) => (i === activeIdx ? updated : p)));
      setStatusMsg(updated.locked ? "Page locked." : "Page unlocked.");
    } catch (e) {
      setStatusMsg(`Lock toggle failed: ${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreVersion = async (versionId: string) => {
    if (!currentPage || !versionId) return;
    setSaving(true);
    try {
      const restored = await api.restorePageVersion(bookId, currentPage.page_id, versionId);
      onPagesChanged(pages.map((p, i) => (i === activeIdx ? restored : p)));
      setDirty(false);
      setStatusMsg("Restored version.");
      api.listPageVersions(bookId, restored.page_id).then(setVersions).catch(() => {});
    } catch (e) {
      setStatusMsg(`Restore failed: ${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicatePage = async () => {
    if (!currentPage) return;
    const copy = await api.duplicatePage(bookId, currentPage.page_id);
    const next = [...pages, copy];
    onPagesChanged(next);
    setActiveIdx(next.length - 1);
  };

  const handleDeletePage = async () => {
    if (!currentPage || pages.length <= 1) return;
    await api.deletePage(bookId, currentPage.page_id);
    const refreshed = await api.listPages(bookId);
    onPagesChanged(refreshed);
    setActiveIdx(Math.max(0, activeIdx - 1));
  };

  const handleMovePage = async (dir: -1 | 1) => {
    const target = activeIdx + dir;
    if (target < 0 || target >= pages.length) return;
    const ids = pages.map((p) => p.page_id);
    const [moved] = ids.splice(activeIdx, 1);
    ids.splice(target, 0, moved);
    const reordered = await api.reorderPages(bookId, ids);
    onPagesChanged(reordered);
    setActiveIdx(target);
  };

  if (!currentPage) {
    return (
      <div className="p-8 text-center text-slate-500">
        No pages generated yet. Generate the book first to use the Block Editor.
      </div>
    );
  }

  const isLandscape = currentPage.dimensions?.orientation === "landscape";

  return (
    <div
      className={`flex flex-col bg-slate-100 overflow-hidden ${
        onBack
          ? "h-screen rounded-none border-0"
          : "h-[calc(100vh-140px)] min-h-[620px] rounded-xl border border-slate-200"
      }`}
    >
      {/* Top Toolbar */}
      <div className="bg-white border-b border-slate-200 px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {onBack && (
            <>
              <button
                onClick={onBack}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold mr-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <div className="h-4 w-px bg-slate-200 mx-1" />
            </>
          )}
          <button
            onClick={handleUndo}
            disabled={history.length === 0}
            className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-40"
            title="Undo"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleRedo}
            disabled={future.length === 0}
            className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-40"
            title="Redo"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <span className="text-xs text-slate-500 ml-2 font-medium">
            Page {currentPage.page_number}: {currentPage.title}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {statusMsg && <span className="text-xs text-emerald-700">{statusMsg}</span>}
          {dirty && <span className="text-xs text-amber-600">Unsaved changes...</span>}
          <button
            onClick={handleToggleLock}
            disabled={saving}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
              currentPage.locked
                ? "border-amber-300 bg-amber-50 text-amber-800"
                : "border-slate-200 hover:bg-slate-50 text-slate-700"
            }`}
            title={currentPage.locked ? "Unlock page" : "Lock page to prevent edits/regeneration"}
          >
            {currentPage.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            {currentPage.locked ? "Locked" : "Lock"}
          </button>
          {versions.length > 0 && (
            <label className="inline-flex items-center gap-1 text-xs text-slate-600">
              <Clock className="w-3.5 h-3.5" />
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) handleRestoreVersion(e.target.value);
                }}
                disabled={saving || Boolean(currentPage.locked)}
                className="rounded-lg border border-slate-200 px-2 py-1 text-xs bg-white disabled:opacity-50"
              >
                <option value="">History ({versions.length})</option>
                {versions.map((v) => (
                  <option key={v.version_id} value={v.version_id}>
                    {v.reason} • {v.saved_at.slice(11, 19)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            onClick={() => handleRegenerate("text")}
            disabled={saving || Boolean(currentPage.locked)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Regenerate Text
          </button>
          <button
            onClick={handleSavePage}
            disabled={saving || Boolean(currentPage.locked)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? "Saving..." : "Save & Refresh"}
          </button>
        </div>
      </div>

      {/* Mobile Pane Switcher */}
      <div className="lg:hidden bg-white border-b border-slate-200 px-3 py-1.5 flex items-center gap-1.5">
        {(["preview", "blocks", "properties"] as const).map((pane) => (
          <button
            key={pane}
            onClick={() => setMobilePane(pane)}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold capitalize ${
              mobilePane === pane ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600"
            }`}
          >
            {pane}
          </button>
        ))}
      </div>

      {/* Main 3-Pane Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Panel: Ordered Content Blocks */}
        <div
          className={`${
            mobilePane === "blocks" ? "flex w-full" : "hidden"
          } lg:flex w-full lg:w-72 bg-white border-r border-slate-200 flex-col shrink-0`}
        >
          <div className="p-3 border-b border-slate-100 space-y-2">
            <div className="text-xs font-semibold text-slate-700 uppercase">Add Content Block</div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => handleAddBlock("paragraph")}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-slate-100 hover:bg-slate-200 text-xs font-medium"
              >
                <Type className="w-3 h-3" /> Paragraph
              </button>
              <button
                onClick={() => handleAddBlock("callout")}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-slate-100 hover:bg-slate-200 text-xs font-medium"
              >
                <Plus className="w-3 h-3" /> Callout
              </button>
              <button
                onClick={() => handleAddBlock("bullet_list")}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-slate-100 hover:bg-slate-200 text-xs font-medium"
              >
                <Plus className="w-3 h-3" /> Bullet List
              </button>
              <button
                onClick={() => handleAddBlock("image_slot")}
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-slate-100 hover:bg-slate-200 text-xs font-medium"
              >
                <Square className="w-3 h-3" /> Image Slot
              </button>
            </div>
          </div>

          <div className="p-3 border-b border-slate-100 text-xs font-semibold text-slate-500 uppercase">
            Blocks ({blocks.length})
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {blocks.map((blk, idx) => (
              <div
                key={blk.block_id}
                onClick={() => setSelectedBlockId(blk.block_id)}
                className={`px-3 py-2.5 cursor-pointer flex items-center justify-between gap-2 text-xs ${
                  selectedBlock?.block_id === blk.block_id
                    ? "bg-emerald-50 text-emerald-900"
                    : "hover:bg-slate-50"
                }`}
              >
                <div className="min-w-0">
                  <div className="font-semibold truncate capitalize">
                    {blk.block_type.replace(/_/g, " ")}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    slot: {blk.slot} • {blk.slot_size}
                  </div>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleMoveBlock(idx, -1);
                    }}
                    disabled={idx === 0}
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                    title="Move Up"
                  >
                    ↑
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleMoveBlock(idx, 1);
                    }}
                    disabled={idx >= blocks.length - 1}
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                    title="Move Down"
                  >
                    ↓
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteBlock(blk.block_id);
                    }}
                    className="p-1 text-slate-400 hover:text-rose-600"
                    title="Delete Block"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Center: Unified HTML/CSS Live Preview */}
        <div
          className={`${
            mobilePane === "preview" ? "flex" : "hidden"
          } lg:flex flex-1 overflow-auto p-4 sm:p-6 flex-col items-center justify-start bg-slate-200/70`}
        >
          <div
            className="bg-white shadow-xl border border-slate-300 rounded overflow-hidden shrink-0"
            style={{
              width: isLandscape ? 696 : 492,
              height: isLandscape ? 492 : 696,
            }}
          >
            <iframe
              title={currentPage.title}
              src={api.pageHtmlUrl(bookId, currentPage.page_id, currentPage.updated_at)}
              className="border-0 bg-white origin-top-left pointer-events-none"
              style={{
                width: isLandscape ? 1123 : 794,
                height: isLandscape ? 794 : 1123,
                transform: "scale(0.62)",
              }}
            />
          </div>
        </div>

        {/* Right Panel: Template & Block Properties */}
        <div
          className={`${
            mobilePane === "properties" ? "block w-full" : "hidden"
          } lg:block w-full lg:w-80 bg-white border-l border-slate-200 p-4 overflow-y-auto shrink-0 space-y-4`}
        >
          <div className="space-y-2 pb-3 border-b border-slate-100">
            <div className="text-xs font-semibold text-slate-700 uppercase">Page Template</div>
            <select
              value={currentPage.template_id || "lesson"}
              onChange={(e) =>
                updateCurrentPage((p) => ({ ...p, template_id: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
            >
              {TEMPLATE_OPTIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="text-xs font-semibold text-slate-700 uppercase">Block Inspector</div>
          {!selectedBlock ? (
            <div className="text-xs text-slate-400">Select a block on the left to edit its content.</div>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-slate-500">Slot</span>
                  <select
                    value={selectedBlock.slot}
                    onChange={(e) => updateSelectedBlock({ slot: e.target.value })}
                    className="w-full rounded border border-slate-300 px-2 py-1 bg-white"
                  >
                    {SLOT_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-slate-500">Slot Size</span>
                  <select
                    value={selectedBlock.slot_size}
                    onChange={(e) =>
                      updateSelectedBlock({
                        slot_size: e.target.value as ContentBlock["slot_size"],
                      })
                    }
                    className="w-full rounded border border-slate-300 px-2 py-1 bg-white"
                  >
                    {SLOT_SIZE_OPTIONS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-slate-500">Block Title / Label</span>
                <input
                  type="text"
                  value={selectedBlock.title || ""}
                  onChange={(e) => updateSelectedBlock({ title: e.target.value })}
                  className="w-full rounded border border-slate-300 px-2 py-1.5"
                />
              </label>

              {selectedBlock.block_type === "image_slot" && (
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                  <span className="text-slate-600 font-medium block">Swap Image</span>
                  <label className="block text-center px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium cursor-pointer">
                    Upload / Replace Image
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.svg"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        try {
                          const uploaded = await api.uploadAsset(bookId, f);
                          updateSelectedBlock({
                            asset_id: uploaded.asset_id,
                            asset_path: uploaded.relative_path,
                            svg_markup: null,
                          });
                          setStatusMsg(`Updated image: ${uploaded.filename}`);
                        } catch (err) {
                          setStatusMsg(`Upload failed: ${(err as Error).message}`);
                        } finally {
                          e.target.value = "";
                        }
                      }}
                    />
                  </label>
                </div>
              )}

              {(selectedBlock.block_type === "heading" ||
                selectedBlock.block_type === "paragraph" ||
                selectedBlock.block_type === "callout" ||
                selectedBlock.block_type === "fill_blank" ||
                selectedBlock.block_type === "true_false" ||
                selectedBlock.block_type === "word_search") && (
                <label className="block space-y-1">
                  <span className="text-slate-500">Text Content</span>
                  <textarea
                    rows={6}
                    value={selectedBlock.text || ""}
                    onChange={(e) => updateSelectedBlock({ text: e.target.value })}
                    className="w-full rounded border border-slate-300 px-2 py-1.5"
                  />
                </label>
              )}

              {(selectedBlock.block_type === "bullet_list" ||
                selectedBlock.block_type === "numbered_list") && (
                <label className="block space-y-1">
                  <span className="text-slate-500">List Items (one per line)</span>
                  <textarea
                    rows={6}
                    value={(selectedBlock.items || []).map(String).join("\n")}
                    onChange={(e) =>
                      updateSelectedBlock({
                        items: e.target.value.split("\n").filter((ln) => ln.trim().length > 0),
                      })
                    }
                    className="w-full rounded border border-slate-300 px-2 py-1.5"
                  />
                </label>
              )}

              {selectedBlock.block_type === "quiz_mcq" && (
                <div className="space-y-2">
                  <span className="text-slate-500 block">Quiz Questions</span>
                  {(selectedBlock.items || []).map((q, qIdx) => {
                    const qObj = (q as { question?: string; options?: string[] }) || {};
                    return (
                      <div key={qIdx} className="p-2 rounded border border-slate-200 space-y-1.5">
                        <input
                          type="text"
                          value={qObj.question || ""}
                          onChange={(e) => {
                            const nextItems = [...(selectedBlock.items || [])];
                            nextItems[qIdx] = { ...qObj, question: e.target.value };
                            updateSelectedBlock({ items: nextItems });
                          }}
                          className="w-full rounded border border-slate-300 px-2 py-1 font-medium"
                        />
                        {(qObj.options || []).map((opt, oIdx) => (
                          <input
                            key={oIdx}
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const nextOpts = [...(qObj.options || [])];
                              nextOpts[oIdx] = e.target.value;
                              const nextItems = [...(selectedBlock.items || [])];
                              nextItems[qIdx] = { ...qObj, options: nextOpts };
                              updateSelectedBlock({ items: nextItems });
                            }}
                            className="w-full rounded border border-slate-200 px-2 py-0.5 text-[11px]"
                          />
                        ))}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Page Navigation Strip */}
      <div className="bg-white border-t border-slate-200 px-4 py-2 flex items-center justify-between gap-4 overflow-x-auto">
        <div className="flex items-center gap-2">
          {pages.map((p, idx) => (
            <button
              key={p.page_id}
              onClick={() => selectPage(idx)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium shrink-0 transition-colors ${
                idx === activeIdx
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                  : "border-slate-200 hover:bg-slate-50 text-slate-600"
              }`}
            >
              P{p.page_number}: {p.page_type}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => handleMovePage(-1)}
            disabled={activeIdx === 0}
            className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-30"
            title="Move page left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleMovePage(1)}
            disabled={activeIdx >= pages.length - 1}
            className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-30"
            title="Move page right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={handleDuplicatePage}
            className="p-1.5 rounded hover:bg-slate-100"
            title="Duplicate page"
          >
            <Copy className="w-4 h-4" />
          </button>
          <button
            onClick={handleDeletePage}
            disabled={pages.length <= 1}
            className="p-1.5 rounded text-rose-600 hover:bg-rose-50 disabled:opacity-30"
            title="Delete page"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
