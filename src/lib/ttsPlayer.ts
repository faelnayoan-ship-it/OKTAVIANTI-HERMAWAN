import { requestGeminiTts } from '../services/aiClient';

class GeminiTtsAudioPlayer {
  private currentAudio: HTMLAudioElement | null = null;
  private activeMessageId: string | null = null;

  stop(): void {
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.src = '';
      this.currentAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.activeMessageId = null;
  }

  getActiveMessageId(): string | null {
    return this.activeMessageId;
  }

  async speak(options: {
    messageId: string;
    text: string;
    voiceName: string;
    speed: number;
    onStateChange?: (playingId: string | null) => void;
    onError?: (err: string) => void;
  }): Promise<void> {
    if (this.activeMessageId === options.messageId) {
      this.stop();
      options.onStateChange?.(null);
      return;
    }

    this.stop();
    this.activeMessageId = options.messageId;
    options.onStateChange?.(options.messageId);

    try {
      const { audioBase64, mimeType } = await requestGeminiTts(options.text, options.voiceName);
      if (this.activeMessageId !== options.messageId) return;

      const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
      audio.playbackRate = Math.min(2.0, Math.max(0.5, options.speed || 1.0));
      this.currentAudio = audio;

      audio.onended = () => {
        if (this.activeMessageId === options.messageId) {
          this.activeMessageId = null;
          this.currentAudio = null;
          options.onStateChange?.(null);
        }
      };

      audio.onerror = () => {
        this.speakWithDeviceFallback(options);
      };

      await audio.play();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal memutar Gemini TTS';
      options.onError?.(message);
      this.speakWithDeviceFallback(options);
    }
  }

  private speakWithDeviceFallback(options: {
    messageId: string;
    text: string;
    speed: number;
    onStateChange?: (playingId: string | null) => void;
  }): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.activeMessageId = null;
      options.onStateChange?.(null);
      return;
    }

    const cleaned = options.text
      .replace(/```[\s\S]*?```/g, ' kode Luau terlampir. ')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/[#*_>-]/g, ' ')
      .trim()
      .slice(0, 1200);

    if (!cleaned) {
      this.activeMessageId = null;
      options.onStateChange?.(null);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.lang = 'id-ID';
    utterance.rate = Math.min(2.0, Math.max(0.5, options.speed || 1.0));
    utterance.onend = () => {
      if (this.activeMessageId === options.messageId) {
        this.activeMessageId = null;
        options.onStateChange?.(null);
      }
    };
    utterance.onerror = () => {
      if (this.activeMessageId === options.messageId) {
        this.activeMessageId = null;
        options.onStateChange?.(null);
      }
    };
    window.speechSynthesis.speak(utterance);
  }
}

export const ttsPlayer = new GeminiTtsAudioPlayer();
