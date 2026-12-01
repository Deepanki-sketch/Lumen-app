'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { dismissPrompt } from '@/app/actions/prompts';

export function GentlePrompt({
  promptKey,
  message,
  actionHref,
  actionLabel,
}: {
  promptKey: string;
  message: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  const router = useRouter();
  const [dismissed, setDismissed] = useState(false);
  const [busy, setBusy] = useState(false);

  if (dismissed) return null;

  async function handleDismiss() {
    setBusy(true);
    setDismissed(true);
    await dismissPrompt({ promptKey });
    setBusy(false);
    router.refresh();
  }

  return (
    <aside className="gentle-prompt" aria-label="Optional suggestion">
      <p className="annotation">Optional invitation</p>
      <p className="gentle-prompt-text">{message}</p>
      <div className="form-actions">
        {actionHref && actionLabel && (
          <Link href={actionHref} className="btn">
            {actionLabel}
          </Link>
        )}
        <button
          type="button"
          className="btn"
          disabled={busy}
          onClick={handleDismiss}
        >
          Leave it as it is for now
        </button>
      </div>
    </aside>
  );
}
