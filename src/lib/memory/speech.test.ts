import { describe, expect, it } from 'vitest';
import {
  appendTranscript,
  describeSpeechError,
  getSpeechConstructor,
} from './speech';

describe('speech transcription helpers', () => {
  it('merges transcribed speech chunks onto empty or existing text cleanly', () => {
    expect(appendTranscript('', ['I had tea', 'with Tom'])).toBe('I had tea with Tom');
    expect(appendTranscript('Yesterday morning.', ['  Eleanor called  '])).toBe(
      'Yesterday morning. Eleanor called',
    );
  });

  it('avoids duplicating identical trailing speech chunks', () => {
    expect(appendTranscript('At the cottage', ['at the cottage'])).toBe('At the cottage');
    expect(appendTranscript('Existing note', ['', '   '])).toBe('Existing note');
  });

  it('detects standard or prefixed SpeechRecognition constructors safely', () => {
    const FakeCtor = function FakeSpeech() {} as unknown as new () => never;
    expect(getSpeechConstructor(null)).toBeNull();
    expect(getSpeechConstructor({})).toBeNull();
    expect(getSpeechConstructor({ webkitSpeechRecognition: FakeCtor })).toBe(FakeCtor);
    expect(getSpeechConstructor({ SpeechRecognition: FakeCtor })).toBe(FakeCtor);
  });

  it('returns calm non-blaming guidance on microphone or network failures', () => {
    expect(describeSpeechError('not-allowed')).toContain('type your memory');
    expect(describeSpeechError('network')).toContain('browser speech service');
  });
});
