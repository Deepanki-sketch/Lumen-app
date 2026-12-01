export type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev?: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export type SpeechCtor = new () => SpeechRecognitionLike;

export function getSpeechConstructor(win: unknown): SpeechCtor | null {
  if (!win || typeof win !== 'object') return null;
  const candidate = win as {
    SpeechRecognition?: SpeechCtor;
    webkitSpeechRecognition?: SpeechCtor;
  };
  return candidate.SpeechRecognition ?? candidate.webkitSpeechRecognition ?? null;
}

export function appendTranscript(existingText: string, spokenChunks: string[]): string {
  const cleanSpoken = spokenChunks
    .map((c) => c.trim())
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleanSpoken) return existingText;

  const base = existingText.trim();
  if (!base) return cleanSpoken;

  // Avoid duplicating if the speech engine replays an identical trailing phrase.
  if (base.toLowerCase().endsWith(cleanSpoken.toLowerCase())) {
    return existingText;
  }

  return `${base} ${cleanSpoken}`;
}

export function describeSpeechError(code?: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone permission was not granted. Nothing was lost, and you can type your memory below instead.';
    case 'no-speech':
      return 'No speech was heard just now. You can try speaking again or type your memory below.';
    case 'network':
      return 'The browser speech service could not be reached. Typing below still works offline.';
    default:
      return 'Voice dictation stopped before finishing. You can type or edit your memory below.';
  }
}

export const SPEECH_PRIVACY_NOTE =
  'In Chrome and Safari, voice dictation sends audio to your browser vendor servers. Firefox does not support browser voice dictation. Typing stays inside Lumen and always works.';
