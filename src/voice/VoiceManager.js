import { getVoice, normalizeCharacter } from "./VoiceLibrary";

class VoiceManager {
  constructor() {
    this.audio = null;
    this.enabled = true;
    this.volume = 1;
  }

  configure({ enabled = true, volume = 1 } = {}) {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
  }

  async play(text, character = "bunty", audioFile = "") {
    if (!this.enabled || !text) return false;

    const normalized = normalizeCharacter(character);

    if (audioFile) {
      const voice = getVoice(normalized);
      const played = await this.playAudio(`${voice.path}/${audioFile}`);
      if (played) return true;
    }

    return this.speakWithBrowser(text, normalized);
  }

  playAudio(source) {
    return new Promise(resolve => {
      const audio = new Audio(source);
      this.audio = audio;
      audio.volume = this.volume;
      audio.onended = () => resolve(true);
      audio.onerror = () => resolve(false);
      audio.play().catch(() => resolve(false));
    });
  }

  speakWithBrowser(text, character) {
    if (!("speechSynthesis" in window)) return false;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const voice = getVoice(character);
    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find(item =>
      item.lang?.toLowerCase().startsWith("en-in")
    ) || voices.find(item =>
      item.lang?.toLowerCase().startsWith("hi")
    );

    if (preferred) utterance.voice = preferred;
    utterance.volume = this.volume;
    utterance.pitch = voice.pitch;
    utterance.rate = voice.rate;
    window.speechSynthesis.speak(utterance);
    return true;
  }

  stop() {
    this.audio?.pause();
    this.audio = null;
    window.speechSynthesis?.cancel();
  }
}

export const voiceManager = new VoiceManager();
