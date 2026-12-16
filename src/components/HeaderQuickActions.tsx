'use client';

import { useState } from 'react';
import { ReplayIntroButton } from './HomeIntro';
import { MotionBodySync, PauseMotionButton } from './MotionControl';
import { SpeakQuickModal } from './SpeakQuickModal';
import { TextSizeQuickToggle } from './TextSize';

export function HeaderQuickActions({ ownerFirstName }: { ownerFirstName: string }) {
  const [speakOpen, setSpeakOpen] = useState(false);

  return (
    <>
      <MotionBodySync />
      <div className="header-quick-actions" role="group" aria-label="Reading and memory controls">
        <ReplayIntroButton className="header-utility-btn" label="Replay Intro" />
        <PauseMotionButton className="header-utility-btn" />
        <TextSizeQuickToggle className="header-utility-btn" />
        <button
          type="button"
          id="open-speak-btn"
          className="btn shimmer-btn btn-rust header-speak-btn"
          onClick={() => setSpeakOpen(true)}
        >
          Speak a Memory
        </button>
      </div>

      <SpeakQuickModal
        open={speakOpen}
        ownerFirstName={ownerFirstName}
        onClose={() => setSpeakOpen(false)}
      />
    </>
  );
}
