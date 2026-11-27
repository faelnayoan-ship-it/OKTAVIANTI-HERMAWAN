import React, { useEffect, useRef, useState } from 'react';
import { Download, Image as ImageIcon, ImagePlus, Sparkles, Trash2, X } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { generateStudioImage } from '../services/aiClient';

const IMAGE_MODELS = [
  { id: 'gemini-nano-banana-2.1', label: 'Nano Banana 2.1 (Cepat)' },
  { id: 'gemini-3.1-flash-lite-image', label: 'Gemini 3.1 Flash-Lite Image' },
  { id: 'gemini-3-pro-image', label: 'Gemini 3 Pro Image (Detail Tinggi)' },
];

const ASPECT_RATIOS = ['1:1', '16:9', '9:16', '4:3', '3:4'];
const RESOLUTIONS = ['1K', '2K', '4K'];

const ROBLOX_PRESETS = [
  'Ikon Gamepass Pedang Naga Neon gaya Roblox stylized 3D vibrant',
  'Concept Art UI Shop RPG Roblox tema dark cyberpunk obsidian & cyan',
  'Thumbnail Simulator Kota Futuristik Roblox cahaya senja dramatis',
  'Tekstur Armor Mecha Sci-Fi Roblox PBR metalik goresan halus',
];

export const ImageStudioPage: React.FC = () => {
  const {
    pendingImagePrompt,
    clearPendingImagePrompt,
    studioSnapshots,
    saveSnapshot,
    removeSnapshot,
    showToast,
  } = useWorkspace();

  const [prompt, setPrompt] = useState('');
  const [modelId, setModelId] = useState(IMAGE_MODELS[0].id);
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [resolution, setResolution] = useState('1K');
  const [refImage, setRefImage] = useState<{ base64: string; mimeType: string; name: string } | null>(
    null
  );

  const [generating, setGenerating] = useState(false);
  const [generatedDataUrl, setGeneratedDataUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const runGeneration = async (customPrompt?: string) => {
    const activePrompt = (customPrompt ?? prompt).trim();
    if (!activePrompt || generating) return;
    setGenerating(true);
    try {
      const res = await generateStudioImage({
        prompt: activePrompt,
        modelId,
        aspectRatio,
        resolution,
        referenceImageBase64: refImage?.base64,
        referenceImageMimeType: refImage?.mimeType,
      });
      setGeneratedDataUrl(`data:${res.mimeType};base64,${res.imageBase64}`);
      await saveSnapshot({
        type: 'image_prompt',
        title: activePrompt.slice(0, 60),
        summary: activePrompt,
        model: res.model,
        tags: [aspectRatio, resolution],
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal membuat gambar.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  useEffect(() => {
    if (pendingImagePrompt) {
      const p = pendingImagePrompt;
      setPrompt(p);
      clearPendingImagePrompt();
      void runGeneration(p);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingImagePrompt]);

  const handleRefPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const idx = result.indexOf(',');
      if (idx > -1) {
        setRefImage({
          base64: result.slice(idx + 1),
          mimeType: file.type || 'image/png',
          name: file.name,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const recentPrompts = studioSnapshots.filter((s) => s.type === 'image_prompt');

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-5">
        <div>
          <h1 className="text-xl font-bold">Image Studio</h1>
          <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
            Buat ikon Gamepass, mockup ScreenGui, thumbnail, dan tekstur Roblox dengan Gemini Image.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Controls */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-4 space-y-3">
              <textarea
                rows={4}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Deskripsikan aset game atau UI Roblox yang ingin dibuat..."
                className="w-full rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] p-3 text-xs leading-relaxed focus:outline-none focus:border-cyan-500"
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={modelId}
                  onChange={(e) => setModelId(e.target.value)}
                  className="sm:col-span-3 rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-2.5 py-2 text-xs"
                >
                  {IMAGE_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>

                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value)}
                  className="rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-2.5 py-2 text-xs"
                >
                  {ASPECT_RATIOS.map((ar) => (
                    <option key={ar} value={ar}>
                      Rasio {ar}
                    </option>
                  ))}
                </select>

                <select
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
                  className="rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-2.5 py-2 text-xs"
                >
                  {RESOLUTIONS.map((r) => (
                    <option key={r} value={r}>
                      Res {r}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-2 py-2 text-xs"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  Referensi
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleRefPick}
                  className="hidden"
                />
              </div>

              {refImage && (
                <div className="flex items-center justify-between rounded-lg bg-cyan-500/10 border border-cyan-500/30 px-3 py-1.5 text-xs text-cyan-400">
                  <span className="truncate">{refImage.name}</span>
                  <button type="button" onClick={() => setRefImage(null)}>
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={generating || !prompt.trim()}
                onClick={() => void runGeneration()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-600 dark:bg-[#06B6D4] px-4 py-2.5 text-xs font-bold text-white dark:text-slate-950 disabled:opacity-40"
              >
                <Sparkles className="w-4 h-4" />
                {generating ? 'Membuat Gambar...' : 'Generate Aset'}
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-4 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#9CA3AF]">
                Preset Roblox
              </div>
              <div className="space-y-1.5">
                {ROBLOX_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setPrompt(preset)}
                    className="w-full text-left rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 text-xs hover:border-cyan-500/40"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Preview & History */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#9CA3AF]">
                  Hasil Render
                </span>
                {generatedDataUrl && (
                  <a
                    href={generatedDataUrl}
                    download={`NexCode_Asset_${Date.now()}.png`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 dark:bg-[#06B6D4] px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-950"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Unduh PNG
                  </a>
                )}
              </div>

              {generatedDataUrl ? (
                <div className="rounded-xl overflow-hidden bg-[#0A0A0A] border border-[#262B36] flex items-center justify-center max-h-[460px]">
                  <img
                    src={generatedDataUrl}
                    alt="Hasil Image Studio"
                    className="max-h-[460px] w-auto object-contain"
                  />
                </div>
              ) : (
                <div className="h-72 rounded-xl border border-dashed border-slate-300 dark:border-[#262B36] flex flex-col items-center justify-center text-xs text-slate-400 gap-2">
                  <ImageIcon className="w-8 h-8 opacity-40" />
                  <span>{generating ? 'Merender gambar dengan Gemini...' : 'Hasil gambar akan muncul di sini'}</span>
                </div>
              )}
            </div>

            {recentPrompts.length > 0 && (
              <div className="rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-4 space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#9CA3AF]">
                  Riwayat Prompt Terakhir
                </div>
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {recentPrompts.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-slate-200 dark:border-[#262B36] bg-slate-50 dark:bg-[#1A1E26] px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => setPrompt(item.summary)}
                        className="text-left text-xs truncate flex-1 hover:text-cyan-400"
                      >
                        {item.summary}
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeSnapshot(item.id)}
                        className="text-slate-400 hover:text-red-400 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
