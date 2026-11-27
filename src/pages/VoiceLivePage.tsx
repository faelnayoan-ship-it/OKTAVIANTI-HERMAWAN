import React, { useRef, useState } from 'react';
import { Mic, MicOff, Save, Send, Volume2, VolumeX } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { ttsPlayer } from '../lib/ttsPlayer';
import { requestVoiceLiveReply } from '../services/aiClient';
import type { PresetRole } from '../types/models';

interface VoiceTurn {
  id: string;
  role: 'user' | 'model';
  text: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

export const VoiceLivePage: React.FC = () => {
  const { userProfile, saveSnapshot, showToast } = useWorkspace();
  const [turns, setTurns] = useState<VoiceTurn[]>([]);
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [mutedReply, setMutedReply] = useState(false);
  const [presetRole, setPresetRole] = useState<PresetRole>('general');
  const [manualText, setManualText] = useState('');

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const sendTranscriptTurn = async (text: string) => {
    const clean = text.trim();
    if (!clean || processing) return;

    const userTurn: VoiceTurn = { id: `u_${Date.now()}`, role: 'user', text: clean };
    const nextTurns = [...turns, userTurn];
    setTurns(nextTurns);
    setProcessing(true);

    try {
      const reply = await requestVoiceLiveReply(
        clean,
        presetRole,
        nextTurns.map((t) => ({ role: t.role, content: t.text }))
      );
      const modelTurn: VoiceTurn = { id: `m_${Date.now()}`, role: 'model', text: reply };
      setTurns((prev) => [...prev, modelTurn]);

      if (!mutedReply) {
        await ttsPlayer.speak({
          messageId: modelTurn.id,
          text: reply,
          voiceName: userProfile?.ttsVoice || 'Kore',
          speed: userProfile?.ttsSpeed || 1.0,
        });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memproses suara.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  const toggleMic = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast(
        'Browser ini tidak mendukung Web Speech API. Gunakan input teks cepat di bawah.',
        'info'
      );
      return;
    }

    const rec = new SpeechRec();
    rec.lang = 'id-ID';
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript.trim()) {
        void sendTranscriptTurn(transcript);
      }
    };
    rec.onerror = (event) => {
      setListening(false);
      if (event.error && event.error !== 'no-speech') {
        showToast(`Mikrofon: ${event.error}`, 'error');
      }
    };
    rec.onend = () => {
      setListening(false);
    };

    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleSaveSession = async () => {
    if (turns.length === 0) return;
    const summary = turns
      .map((t) => `${t.role === 'user' ? 'User' : 'NexCode'}: ${t.text}`)
      .join('\n');
    await saveSnapshot({
      type: 'voice_note',
      title: `Voice Live (${new Date().toLocaleTimeString('id-ID')})`,
      summary,
      model: 'gemini-3.5-flash-lite',
      tags: ['voice', presetRole],
    });
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold">Voice Live Studio</h1>
            <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
              Diskusi hands-free arsitektur & debugging Roblox Luau dengan suara Gemini TTS Indonesia.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={presetRole}
              onChange={(e) => setPresetRole(e.target.value as PresetRole)}
              className="rounded-lg border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] px-2.5 py-1.5 text-xs"
            >
              <option value="general">General</option>
              <option value="architect">Architect</option>
              <option value="auditor">Auditor</option>
              <option value="debugger">Debugger</option>
            </select>
            <button
              type="button"
              onClick={() => {
                if (!mutedReply) ttsPlayer.stop();
                setMutedReply((m) => !m);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] px-3 py-1.5 text-xs"
            >
              {mutedReply ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-cyan-500" />}
              {mutedReply ? 'Suara Mati' : 'Suara Aktif'}
            </button>
            <button
              type="button"
              disabled={turns.length === 0}
              onClick={() => void handleSaveSession()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 dark:bg-[#06B6D4] px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-950 disabled:opacity-40"
            >
              <Save className="w-3.5 h-3.5" />
              Simpan Transkrip
            </button>
          </div>
        </div>

        {/* Orb Console */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] p-6 flex flex-col items-center justify-center gap-4">
          <button
            type="button"
            onClick={toggleMic}
            className={`w-24 h-24 rounded-full flex items-center justify-center border-2 transition-all ${
              listening
                ? 'bg-red-500/20 border-red-400 text-red-400 scale-105 shadow-[0_0_40px_rgba(239,68,68,0.3)]'
                : processing
                  ? 'bg-amber-500/20 border-amber-400 text-amber-400'
                  : 'bg-cyan-500/15 border-cyan-500 text-cyan-400 hover:bg-cyan-500/25 shadow-[0_0_30px_rgba(6,182,212,0.2)]'
            }`}
            aria-label={listening ? 'Hentikan mikrofon' : 'Mulai bicara'}
          >
            {listening ? <MicOff className="w-9 h-9" /> : <Mic className="w-9 h-9" />}
          </button>
          <div className="text-xs font-mono text-slate-500 dark:text-[#9CA3AF]">
            {listening
              ? 'Mendengarkan ucapan Anda (id-ID)...'
              : processing
                ? 'Menyusun jawaban lisan Gemini...'
                : 'Ketuk orb untuk mulai berbicara dengan NexCode Voice'}
          </div>
        </div>

        {/* Manual fallback turn input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const txt = manualText;
            setManualText('');
            void sendTranscriptTurn(txt);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            placeholder="Atau ketik pertanyaan cepat untuk dijawab suara..."
            className="flex-1 rounded-xl border border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A] px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={!manualText.trim() || processing}
            className="rounded-xl bg-cyan-600 dark:bg-[#06B6D4] p-2.5 text-white dark:text-slate-950 disabled:opacity-40"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>

        {/* Transcript History */}
        <div className="space-y-2.5">
          {turns.map((t) => (
            <div
              key={t.id}
              className={`rounded-xl border p-3.5 text-sm ${
                t.role === 'user'
                  ? 'border-cyan-500/30 bg-cyan-500/5 dark:bg-[#1A1E26]'
                  : 'border-slate-200 dark:border-[#262B36] bg-white dark:bg-[#12141A]'
              }`}
            >
              <div className="text-[11px] font-mono uppercase text-cyan-500 mb-1">
                {t.role === 'user' ? 'Anda' : `NexCode Voice (${userProfile?.ttsVoice || 'Kore'})`}
              </div>
              <p className="text-slate-800 dark:text-[#E5E7EB] leading-relaxed">{t.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
