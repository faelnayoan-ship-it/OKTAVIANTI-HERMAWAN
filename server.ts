import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, type Content, type Part } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const USER_AGENT = 'aistudio-build';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY || '';
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi di server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': USER_AGENT,
      },
    },
  });
}

function resolveTextModel(modelId?: string): string {
  switch (modelId) {
    case 'gemini-3.8-flash':
    case 'gemini-4-hydrogen':
      return 'gemini-4-hydrogen';
    case 'gemini-3.5-flash-lite':
    case 'gemini-3.1-flash-lite':
      return 'gemini-3.1-flash-lite';
    case 'gemini-4-argon':
      return 'gemini-4-argon';
    default:
      return 'gemini-4-hydrogen';
  }
}

function resolveThinkingLevel(resolvedModel: string): ThinkingLevel {
  if (resolvedModel === 'gemini-3.1-flash-lite') {
    return ThinkingLevel.LOW;
  }
  return ThinkingLevel.MEDIUM;
}

function resolveImageModel(modelId?: string): string {
  switch (modelId) {
    case 'gemini-nano-banana-2.1':
    case 'gemini-3.1-flash-lite-image':
    case 'gemini-3-pro-image':
      return modelId;
    default:
      return 'gemini-nano-banana-2.1';
  }
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  return 'Terjadi kesalahan server Gemini API.';
}

function extractStatusCode(err: unknown): number {
  if (err && typeof err === 'object' && 'status' in err) {
    const s = Number((err as { status: unknown }).status);
    if (s >= 400 && s < 600) return s;
  }
  return 500;
}

const LUAU_SYSTEM_PROMPT = `Kamu adalah NexCode AI — asisten coding Roblox Luau senior di NexCode Studio.
Fokus utama: Roblox Studio, Luau modern (--!strict, type annotations), Client-Server boundary (RemoteEvent/RemoteFunction validasi server), DataStoreService / ProfileService patterns, modul arsitektur yang bersih, dan UI Roblox (ScreenGui, Frame, UICorner, UIStroke, TweenService).

Aturan Penting Penulisan Jawaban:
1. Jawab dalam bahasa Indonesia yang ringkas, teknis, jelas, dan langsung siap pakai (kecuali user meminta bahasa lain).
2. Saat menulis kode Luau yang siap pakai, gunakan blok kode \`\`\`luau dengan komentar struktur singkat (mis. -- ServerScriptService/CombatServer.luau) di baris pertama jika relevan.
3. Jika user meminta desain atau tampilan GUI Roblox (HUD, Shop, Inventory, Menu, Dialog, Card, ProgressBar), sertakan JUGA preview visual HTML mandiri di dalam blok \`\`\`html-preview ... \`\`\` (100% HTML + CSS inline/style tag, tanpa script eksternal, background gelap elegan) tepat sebelum atau sesudah kode Luau-nya agar user bisa langsung melihat mockup GUI di dalam chat.
4. Untuk script panjang atau multi-sistem, tuliskan kode lengkap tanpa memotong dengan komentar "// ... sisa kode".`;

function getRoleInstruction(role?: string): string {
  switch (role) {
    case 'architect':
      return 'Mode: System Architect — prioritaskan desain arsitektur modul, pemisahan Server/Client/Shared, dependency graph, skalabilitas, dan anti-spaghetti code.';
    case 'auditor':
      return 'Mode: Security Auditor — fokus pada celah exploit Roblox (RemoteEvent spoofing, sanity check server, rate limiting, replication abuse, DataStore race condition) beserta perbaikan konkret.';
    case 'debugger':
      return 'Mode: Debugger — telusuri root cause bug/nil/infinite yield/race condition secara sistematis, jelaskan penyebabnya, lalu berikan fix minimal yang aman.';
    default:
      return 'Mode: General Copilot — bantu pembuatan script, penjelasan API Roblox Luau, UI mockup, dan optimasi performa secara seimbang.';
  }
}

interface IncomingHistoryMessage {
  role: 'user' | 'model';
  content: string;
}

const app = express();
app.use(express.json({ limit: '15mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'nexcode-studio', timestamp: new Date().toISOString() });
});

app.post('/api/gemini/chat', async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const sendEvent = (payload: Record<string, unknown>) => {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    const body = req.body as {
      prompt?: string;
      modelId?: string;
      presetRole?: string;
      projectContext?: string;
      topicSummary?: string;
      history?: IncomingHistoryMessage[];
      webSearchEnabled?: boolean;
      imageBase64?: string;
      imageMimeType?: string;
    };

    const prompt = (body.prompt || '').trim();
    if (!prompt) {
      sendEvent({ type: 'error', message: 'Prompt tidak boleh kosong.' });
      res.end();
      return;
    }

    const ai = getAiClient();
    const resolvedModel = resolveTextModel(body.modelId);
    const thinkingLevel = resolveThinkingLevel(resolvedModel);

    const systemParts: string[] = [LUAU_SYSTEM_PROMPT, getRoleInstruction(body.presetRole)];
    if (body.topicSummary?.trim()) {
      systemParts.push(`Ringkasan Topik Percakapan Sebelumnya:\n${body.topicSummary.trim()}`);
    }
    if (body.projectContext?.trim()) {
      systemParts.push(`Konteks RAG Workspace Luau Aktif:\n${body.projectContext.trim()}`);
    }
    const systemInstruction = systemParts.join('\n\n');

    const contents: Content[] = [];
    const historyList = Array.isArray(body.history) ? body.history : [];
    for (const item of historyList.slice(-16)) {
      if (item.content?.trim()) {
        contents.push({
          role: item.role === 'model' ? 'model' : 'user',
          parts: [{ text: item.content }],
        });
      }
    }

    const currentParts: Part[] = [{ text: prompt }];
    if (body.imageBase64 && body.imageMimeType) {
      currentParts.push({
        inlineData: {
          mimeType: body.imageMimeType,
          data: body.imageBase64,
        },
      });
    }
    contents.push({ role: 'user', parts: currentParts });

    const tools = body.webSearchEnabled ? [{ googleSearch: {} }] : undefined;

    let accumulatedText = '';
    const maxContinuations = 4;

    for (let pass = 0; pass < maxContinuations; pass++) {
      if (pass > 0) {
        sendEvent({
          type: 'status',
          text: `Melanjutkan otomatis (anti-putus bagian ${pass + 1})...`,
        });
      }

      const stream = await ai.models.generateContentStream({
        model: resolvedModel,
        contents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel },
          ...(tools ? { tools } : {}),
        },
      });

      let passText = '';
      let lastFinishReason = '';

      for await (const chunk of stream) {
        const text = chunk.text || '';
        if (text) {
          passText += text;
          accumulatedText += text;
          sendEvent({ type: 'delta', text });
        }
        const candidateFinish = chunk.candidates?.[0]?.finishReason;
        if (candidateFinish) {
          lastFinishReason = String(candidateFinish);
        }
      }

      if (lastFinishReason !== 'MAX_TOKENS' || !passText.trim()) {
        break;
      }

      const tailSnippet = accumulatedText.slice(-300);
      contents.push({ role: 'model', parts: [{ text: passText }] });
      contents.push({
        role: 'user',
        parts: [
          {
            text: `Lanjutkan tepat dari karakter terakhir tanpa mengulang bagian sebelumnya. Akhir teks sebelumnya:\n${tailSnippet}`,
          },
        ],
      });
    }

    sendEvent({ type: 'done', fullText: accumulatedText });
    res.end();
  } catch (err) {
    sendEvent({ type: 'error', message: getErrorMessage(err) });
    res.end();
  }
});

app.post('/api/gemini/topic-summary', async (req, res) => {
  try {
    const body = req.body as {
      existingSummary?: string;
      messages?: IncomingHistoryMessage[];
    };
    const messages = Array.isArray(body.messages) ? body.messages : [];
    if (messages.length === 0) {
      res.json({ summary: body.existingSummary || '' });
      return;
    }

    const ai = getAiClient();
    const transcript = messages
      .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content.slice(0, 800)}`)
      .join('\n\n');

    const prompt = `Buat ringkasan padat (maksimal 6 poin dalam bahasa Indonesia) tentang tujuan proyek Roblox, arsitektur script, keputusan teknis, dan masalah yang sedang dibahas dari log percakapan berikut.
${body.existingSummary ? `Ringkasan sebelumnya:\n${body.existingSummary}\n\n` : ''}Percakapan baru:\n${transcript}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    res.json({ summary: (response.text || '').trim() });
  } catch (err) {
    res.status(extractStatusCode(err)).json({ error: getErrorMessage(err) });
  }
});

app.post('/api/gemini/tts', async (req, res) => {
  try {
    const body = req.body as {
      text?: string;
      voiceName?: string;
    };
    const rawText = (body.text || '').trim();
    if (!rawText) {
      res.status(400).json({ error: 'Teks untuk TTS kosong.' });
      return;
    }

    const cleanedText = rawText
      .replace(/```[\s\S]*?```/g, ' kode Luau terlampir. ')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/[#*_>-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 1800);

    if (!cleanedText) {
      res.status(400).json({ error: 'Tidak ada teks lisan yang dapat dibacakan.' });
      return;
    }

    const allowedVoices = ['Kore', 'Puck', 'Charon', 'Aoede', 'Fenrir', 'Zephyr'];
    const voiceName = allowedVoices.includes(body.voiceName || '') ? body.voiceName! : 'Kore';

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          parts: [
            {
              text: `Bacakan teks berbahasa Indonesia berikut secara natural, jelas, dan informatif:\n\n${cleanedText}`,
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const parts = response.candidates?.[0]?.content?.parts || [];
    for (const part of parts) {
      if (part.inlineData?.data) {
        res.json({
          audioBase64: part.inlineData.data,
          mimeType: part.inlineData.mimeType || 'audio/wav',
        });
        return;
      }
    }

    res.status(502).json({ error: 'Gemini TTS tidak mengembalikan data audio.' });
  } catch (err) {
    res.status(extractStatusCode(err)).json({ error: getErrorMessage(err) });
  }
});

app.post('/api/gemini/analyze-project', async (req, res) => {
  try {
    const body = req.body as {
      projectName?: string;
      files?: Array<{ path: string; content: string; symbols?: string[] }>;
    };

    const files = Array.isArray(body.files) ? body.files : [];
    if (files.length === 0) {
      res.status(400).json({ error: 'Tambahkan minimal satu file Luau terlebih dahulu.' });
      return;
    }

    const ai = getAiClient();
    const filesDigest = files
      .slice(0, 12)
      .map(
        (f) =>
          `=== ${f.path} (Simbol: ${(f.symbols || []).join(', ') || '-'}) ===\n${f.content.slice(0, 3500)}`
      )
      .join('\n\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Audit arsitektur proyek Roblox Luau "${body.projectName || 'Workspace'}" berikut dalam bahasa Indonesia.
Berikan ringkasan terstruktur meliputi:
1. Gambaran Arsitektur & Alur Data
2. Daftar Service / Module Utama
3. Temuan Keamanan Client-Server & Potensi Bug
4. Rekomendasi Refactor Prioritas

${filesDigest}`,
      config: {
        systemInstruction: LUAU_SYSTEM_PROMPT,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      },
    });

    res.json({ summary: (response.text || '').trim() });
  } catch (err) {
    res.status(extractStatusCode(err)).json({ error: getErrorMessage(err) });
  }
});

app.post('/api/gemini/voice-reply', async (req, res) => {
  try {
    const body = req.body as {
      transcript?: string;
      presetRole?: string;
      history?: IncomingHistoryMessage[];
    };
    const transcript = (body.transcript || '').trim();
    if (!transcript) {
      res.status(400).json({ error: 'Transkrip suara kosong.' });
      return;
    }

    const ai = getAiClient();
    const contents: Content[] = [];
    for (const item of (body.history || []).slice(-8)) {
      if (item.content?.trim()) {
        contents.push({
          role: item.role === 'model' ? 'model' : 'user',
          parts: [{ text: item.content }],
        });
      }
    }
    contents.push({ role: 'user', parts: [{ text: transcript }] });

    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents,
      config: {
        systemInstruction: `${LUAU_SYSTEM_PROMPT}\n${getRoleInstruction(body.presetRole)}\n\nPENTING UNTUK VOICE LIVE: Jawab singkat, padat, lisan (maksimal 3-5 kalimat), hindari blok kode panjang karena jawaban ini dibacakan langsung secara suara.`,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    res.json({ reply: (response.text || '').trim() });
  } catch (err) {
    res.status(extractStatusCode(err)).json({ error: getErrorMessage(err) });
  }
});

app.post('/api/gemini/image', async (req, res) => {
  try {
    const body = req.body as {
      prompt?: string;
      modelId?: string;
      aspectRatio?: string;
      resolution?: string;
      referenceImageBase64?: string;
      referenceImageMimeType?: string;
    };

    const prompt = (body.prompt || '').trim();
    if (!prompt) {
      res.status(400).json({ error: 'Prompt gambar tidak boleh kosong.' });
      return;
    }

    const ai = getAiClient();
    const model = resolveImageModel(body.modelId);
    const allowedAspects = ['1:1', '16:9', '9:16', '4:3', '3:4'];
    const aspectRatio = allowedAspects.includes(body.aspectRatio || '') ? body.aspectRatio! : '1:1';
    const allowedRes = ['1K', '2K', '4K'];
    const imageSize = allowedRes.includes(body.resolution || '') ? body.resolution! : '1K';

    const parts: Part[] = [{ text: prompt }];
    if (body.referenceImageBase64 && body.referenceImageMimeType) {
      parts.push({
        inlineData: {
          mimeType: body.referenceImageMimeType,
          data: body.referenceImageBase64,
        },
      });
    }

    const imageConfig: Record<string, string> = { aspectRatio };
    if (model !== 'gemini-3.1-flash-lite-image') {
      imageConfig.imageSize = imageSize;
    }

    const response = await ai.models.generateContent({
      model,
      contents: [{ parts }],
      config: {
        imageConfig,
      },
    });

    const responseParts = response.candidates?.[0]?.content?.parts || [];
    for (const part of responseParts) {
      if (part.inlineData?.data) {
        res.json({
          imageBase64: part.inlineData.data,
          mimeType: part.inlineData.mimeType || 'image/png',
          model,
        });
        return;
      }
    }

    res.status(502).json({ error: 'Model tidak menghasilkan data gambar.' });
  } catch (err) {
    res.status(extractStatusCode(err)).json({ error: getErrorMessage(err) });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build dist/index.html tidak ditemukan.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NexCode Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Gagal memulai server NexCode Studio:', err);
  process.exit(1);
});
