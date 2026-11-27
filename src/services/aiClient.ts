export interface StreamChatParams {
  prompt: string;
  modelId: string;
  presetRole: string;
  projectContext?: string;
  topicSummary?: string;
  history: Array<{ role: 'user' | 'model'; content: string }>;
  webSearchEnabled: boolean;
  imageBase64?: string;
  imageMimeType?: string;
  signal?: AbortSignal;
  onDelta: (delta: string) => void;
  onStatus?: (status: string) => void;
}

export async function streamGeminiChat(params: StreamChatParams): Promise<string> {
  const response = await fetch('/api/gemini/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: params.signal,
    body: JSON.stringify({
      prompt: params.prompt,
      modelId: params.modelId,
      presetRole: params.presetRole,
      projectContext: params.projectContext,
      topicSummary: params.topicSummary,
      history: params.history,
      webSearchEnabled: params.webSearchEnabled,
      imageBase64: params.imageBase64,
      imageMimeType: params.imageMimeType,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(errText || `HTTP ${response.status}`);
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error('Streaming response body tidak tersedia.');
  }

  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split('\n\n');
    buffer = lines.pop() || '';

    for (const chunk of lines) {
      const dataLine = chunk
        .split('\n')
        .find((l) => l.startsWith('data: '));
      if (!dataLine) continue;

      const parsed = JSON.parse(dataLine.slice(6)) as {
        type: 'delta' | 'status' | 'done' | 'error';
        text?: string;
        fullText?: string;
        message?: string;
      };

      if (parsed.type === 'delta' && parsed.text) {
        fullText += parsed.text;
        params.onDelta(parsed.text);
      } else if (parsed.type === 'status' && parsed.text) {
        params.onStatus?.(parsed.text);
      } else if (parsed.type === 'done' && parsed.fullText !== undefined) {
        fullText = parsed.fullText;
      } else if (parsed.type === 'error') {
        throw new Error(parsed.message || 'Gagal menghasilkan jawaban AI.');
      }
    }
  }

  return fullText;
}

export async function generateTopicSummary(
  existingSummary: string,
  messages: Array<{ role: 'user' | 'model'; content: string }>
): Promise<string> {
  const res = await fetch('/api/gemini/topic-summary', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ existingSummary, messages }),
  });
  const data = (await res.json()) as { summary?: string; error?: string };
  if (!res.ok) throw new Error(data.error || 'Gagal membuat ringkasan topik.');
  return data.summary || '';
}

export async function requestGeminiTts(
  text: string,
  voiceName: string
): Promise<{ audioBase64: string; mimeType: string }> {
  const res = await fetch('/api/gemini/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, voiceName }),
  });
  const data = (await res.json()) as {
    audioBase64?: string;
    mimeType?: string;
    error?: string;
  };
  if (!res.ok || !data.audioBase64) {
    throw new Error(data.error || 'Gagal memanggil Gemini TTS.');
  }
  return {
    audioBase64: data.audioBase64,
    mimeType: data.mimeType || 'audio/wav',
  };
}

export async function analyzeLuauProject(
  projectName: string,
  files: Array<{ path: string; content: string; symbols: string[] }>
): Promise<string> {
  const res = await fetch('/api/gemini/analyze-project', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectName, files }),
  });
  const data = (await res.json()) as { summary?: string; error?: string };
  if (!res.ok) throw new Error(data.error || 'Gagal menganalisis proyek Luau.');
  return data.summary || '';
}

export async function requestVoiceLiveReply(
  transcript: string,
  presetRole: string,
  history: Array<{ role: 'user' | 'model'; content: string }>
): Promise<string> {
  const res = await fetch('/api/gemini/voice-reply', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transcript, presetRole, history }),
  });
  const data = (await res.json()) as { reply?: string; error?: string };
  if (!res.ok) throw new Error(data.error || 'Gagal memproses Voice Live.');
  return data.reply || '';
}

export async function generateStudioImage(params: {
  prompt: string;
  modelId: string;
  aspectRatio: string;
  resolution: string;
  referenceImageBase64?: string;
  referenceImageMimeType?: string;
}): Promise<{ imageBase64: string; mimeType: string; model: string }> {
  const res = await fetch('/api/gemini/image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = (await res.json()) as {
    imageBase64?: string;
    mimeType?: string;
    model?: string;
    error?: string;
  };
  if (!res.ok || !data.imageBase64) {
    throw new Error(data.error || 'Gagal membuat gambar di Image Studio.');
  }
  return {
    imageBase64: data.imageBase64,
    mimeType: data.mimeType || 'image/png',
    model: data.model || params.modelId,
  };
}
