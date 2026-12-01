'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { importCalendarItems, importVcfContacts } from '@/app/actions/care-imports';
import {
  parseIcsEvents,
  parseVcfContacts,
  type ParsedCalendarEvent,
  type ParsedContact,
} from '@/lib/archive/imports';

export function CareImportsManager({
  existingEvents,
  existingPeople,
}: {
  existingEvents: Array<{ title: string; starts_on: string | null }>;
  existingPeople: Array<{ display_name: string }>;
}) {
  const router = useRouter();

  // .ics state
  const [icsPreview, setIcsPreview] = useState<ParsedCalendarEvent[]>([]);
  const [icsSelected, setIcsSelected] = useState<string[]>([]);
  const [icsPermission, setIcsPermission] = useState(false);
  const [icsMode, setIcsMode] = useState<'events' | 'suggestions'>('events');
  const [icsMsg, setIcsMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // .vcf state
  const [vcfPreview, setVcfPreview] = useState<ParsedContact[]>([]);
  const [vcfSelected, setVcfSelected] = useState<string[]>([]);
  const [vcfPermission, setVcfPermission] = useState(false);
  const [vcfMode, setVcfMode] = useState<'people' | 'suggestions'>('people');
  const [vcfMsg, setVcfMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Family photo contribution state
  const [familyFile, setFamilyFile] = useState<File | null>(null);
  const [familyTitle, setFamilyTitle] = useState('');
  const [familyContributor, setFamilyContributor] = useState('');
  const [familyPermission, setFamilyPermission] = useState(false);
  const [familyMsg, setFamilyMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [busy, setBusy] = useState(false);

  async function handleIcsFile(file: File | null) {
    if (!file) return;
    const text = await file.text();
    const items = parseIcsEvents(text, existingEvents);
    setIcsPreview(items);
    setIcsSelected(items.filter((i) => !i.duplicateOfExisting).map((i) => i.uid));
    setIcsMsg(
      items.length === 0
        ? { ok: false, text: 'No calendar events (VEVENT entries) were found in that file.' }
        : null,
    );
  }

  async function handleVcfFile(file: File | null) {
    if (!file) return;
    const text = await file.text();
    const items = parseVcfContacts(text, existingPeople);
    setVcfPreview(items);
    setVcfSelected(items.filter((i) => !i.duplicateOfExisting).map((i) => i.uid));
    setVcfMsg(
      items.length === 0
        ? { ok: false, text: 'No contact cards (VCARD entries) were found in that file.' }
        : null,
    );
  }

  async function submitIcs(e: React.FormEvent) {
    e.preventDefault();
    const chosen = icsPreview.filter((i) => icsSelected.includes(i.uid));
    if (!icsPermission || chosen.length === 0) {
      setIcsMsg({
        ok: false,
        text: 'Select at least one non-duplicate event and tick the permission box.',
      });
      return;
    }

    setBusy(true);
    const res = await importCalendarItems({
      permissionConfirmed: true,
      mode: icsMode,
      items: chosen.map((c) => ({
        title: c.title,
        startsOn: c.startsOn,
        description: c.description,
        location: c.location,
      })),
    });
    setBusy(false);
    setIcsMsg({ ok: res.ok, text: res.message });
    if (res.ok) {
      setIcsPreview([]);
      setIcsSelected([]);
      setIcsPermission(false);
      router.refresh();
    }
  }

  async function submitVcf(e: React.FormEvent) {
    e.preventDefault();
    const chosen = vcfPreview.filter((i) => vcfSelected.includes(i.uid));
    if (!vcfPermission || chosen.length === 0) {
      setVcfMsg({
        ok: false,
        text: 'Select at least one non-duplicate contact and tick the permission box.',
      });
      return;
    }

    setBusy(true);
    const res = await importVcfContacts({
      permissionConfirmed: true,
      mode: vcfMode,
      items: chosen.map((c) => ({
        displayName: c.displayName,
        aliases: c.aliases,
        birthDate: c.birthDate,
        notes: c.notes,
      })),
    });
    setBusy(false);
    setVcfMsg({ ok: res.ok, text: res.message });
    if (res.ok) {
      setVcfPreview([]);
      setVcfSelected([]);
      setVcfPermission(false);
      router.refresh();
    }
  }

  async function submitFamilyPhoto(e: React.FormEvent) {
    e.preventDefault();
    if (!familyFile || !familyPermission) {
      setFamilyMsg({
        ok: false,
        text: 'Select a JPEG, PNG, or WebP photograph and confirm contributor permission first.',
      });
      return;
    }

    const body = new FormData();
    body.append('file', familyFile);
    body.append('title', familyTitle);
    body.append(
      'caption',
      familyContributor.trim() ? `Contributed by ${familyContributor.trim()}` : '',
    );
    body.append('status', 'imported');
    body.append('source', 'family_upload');
    body.append('fileModifiedAt', new Date(familyFile.lastModified).toISOString());

    setBusy(true);
    setFamilyMsg(null);
    try {
      const res = await fetch('/api/care/photos', { method: 'POST', body });
      const json = (await res.json()) as { ok: boolean; message: string };
      setBusy(false);
      setFamilyMsg({ ok: json.ok, text: json.message });
      if (json.ok) {
        setFamilyFile(null);
        setFamilyTitle('');
        setFamilyContributor('');
        setFamilyPermission(false);
        router.refresh();
      }
    } catch {
      setBusy(false);
      setFamilyMsg({ ok: false, text: 'Upload failed. Nothing was lost.' });
    }
  }

  function toggleSelection(list: string[], uid: string, setter: (v: string[]) => void) {
    setter(list.includes(uid) ? list.filter((x) => x !== uid) : [...list, uid]);
  }

  return (
    <div className="care-import-stack">
      <section className="care-panel" aria-labelledby="ics-heading">
        <p className="annotation">Calendar file (.ics)</p>
        <h2 id="ics-heading">Import family calendar dates</h2>
        <p className="secondary">
          Upload an exported <code>.ics</code> calendar file. Nothing is saved until you preview the parsed events and confirm permission below.
        </p>

        <div className="care-form">
          <label htmlFor="ics-file">Choose .ics file</label>
          <input
            id="ics-file"
            type="file"
            accept=".ics,text/calendar"
            onChange={(e) => handleIcsFile(e.target.files?.[0] ?? null)}
          />
        </div>

        {icsPreview.length > 0 && (
          <form onSubmit={submitIcs} className="care-form">
            <p className="annotation">Preview before saving ({icsPreview.length} found)</p>
            <div className="care-checkbox-group">
              {icsPreview.map((ev) => (
                <label key={ev.uid} className="choice-option">
                  <input
                    type="checkbox"
                    checked={icsSelected.includes(ev.uid)}
                    onChange={() => toggleSelection(icsSelected, ev.uid, setIcsSelected)}
                  />
                  <span>
                    <strong>{ev.title}</strong> ({ev.startsOn ?? 'Date unknown'})
                    {ev.location ? ` / ${ev.location}` : ''}
                    {ev.duplicateOfExisting ? ' [Duplicate of existing record]' : ''}
                  </span>
                </label>
              ))}
            </div>

            <label htmlFor="ics-mode">Destination</label>
            <select
              id="ics-mode"
              value={icsMode}
              onChange={(e) => setIcsMode(e.target.value as 'events' | 'suggestions')}
            >
              <option value="events">Import as events labelled &ldquo;Imported&rdquo;</option>
              <option value="suggestions">Send to Review queue as suggestions first</option>
            </select>

            <label className="choice-option">
              <input
                type="checkbox"
                checked={icsPermission}
                onChange={(e) => setIcsPermission(e.target.checked)}
              />
              <span>I have explicit permission to import these calendar entries.</span>
            </label>

            <button type="submit" className="btn btn-primary" disabled={busy}>
              Confirm calendar import
            </button>
          </form>
        )}

        {icsMsg && (
          <p role={icsMsg.ok ? 'status' : 'alert'} className={icsMsg.ok ? 'form-success' : 'form-error'}>
            {icsMsg.text}
          </p>
        )}
      </section>

      <section className="care-panel" aria-labelledby="vcf-heading">
        <p className="annotation">Contacts file (.vcf)</p>
        <h2 id="vcf-heading">Import family &amp; friend contacts</h2>
        <p className="secondary">
          Upload an exported vCard (<code>.vcf</code>) file. Imported contacts never invent family relationships and check for duplicate names before saving.
        </p>

        <div className="care-form">
          <label htmlFor="vcf-file">Choose .vcf file</label>
          <input
            id="vcf-file"
            type="file"
            accept=".vcf,text/vcard"
            onChange={(e) => handleVcfFile(e.target.files?.[0] ?? null)}
          />
        </div>

        {vcfPreview.length > 0 && (
          <form onSubmit={submitVcf} className="care-form">
            <p className="annotation">Preview before saving ({vcfPreview.length} found)</p>
            <div className="care-checkbox-group">
              {vcfPreview.map((c) => (
                <label key={c.uid} className="choice-option">
                  <input
                    type="checkbox"
                    checked={vcfSelected.includes(c.uid)}
                    onChange={() => toggleSelection(vcfSelected, c.uid, setVcfSelected)}
                  />
                  <span>
                    <strong>{c.displayName}</strong>
                    {c.birthDate ? ` (born ${c.birthDate})` : ''}
                    {c.duplicateOfExisting ? ' [Duplicate name]' : ''}
                  </span>
                </label>
              ))}
            </div>

            <label htmlFor="vcf-mode">Destination</label>
            <select
              id="vcf-mode"
              value={vcfMode}
              onChange={(e) => setVcfMode(e.target.value as 'people' | 'suggestions')}
            >
              <option value="people">Import as people labelled &ldquo;Imported&rdquo;</option>
              <option value="suggestions">Send to Review queue as suggestions first</option>
            </select>

            <label className="choice-option">
              <input
                type="checkbox"
                checked={vcfPermission}
                onChange={(e) => setVcfPermission(e.target.checked)}
              />
              <span>I have explicit permission to add these contact names to the archive.</span>
            </label>

            <button type="submit" className="btn btn-primary" disabled={busy}>
              Confirm contact import
            </button>
          </form>
        )}

        {vcfMsg && (
          <p role={vcfMsg.ok ? 'status' : 'alert'} className={vcfMsg.ok ? 'form-success' : 'form-error'}>
            {vcfMsg.text}
          </p>
        )}
      </section>

      <section className="care-panel" aria-labelledby="family-photo-heading">
        <p className="annotation">Family photograph sharing</p>
        <h2 id="family-photo-heading">Receive a photograph shared by family</h2>
        <p className="secondary">
          Upload a JPEG, PNG, or WebP photograph shared intentionally by a relative. Imported photos are labelled <strong>Imported</strong> until you verify their date, place, and people. Lumen never monitors WhatsApp, iMessage, or SMS in the background.
        </p>

        <form onSubmit={submitFamilyPhoto} className="care-form">
          <label htmlFor="fam-file">Shared photograph (JPEG, PNG, WebP, max 15 MB)</label>
          <input
            id="fam-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setFamilyFile(e.target.files?.[0] ?? null)}
          />

          <label htmlFor="fam-title">Title (optional)</label>
          <input
            id="fam-title"
            value={familyTitle}
            onChange={(e) => setFamilyTitle(e.target.value)}
            placeholder="Uses file name if blank"
          />

          <label htmlFor="fam-from">Shared by (name for attribution note)</label>
          <input
            id="fam-from"
            value={familyContributor}
            onChange={(e) => setFamilyContributor(e.target.value)}
            placeholder="For example: Clara Vance-Hayes"
          />

          <label className="choice-option">
            <input
              type="checkbox"
              checked={familyPermission}
              onChange={(e) => setFamilyPermission(e.target.checked)}
            />
            <span>Confirmed shared with consent for inclusion in this archive.</span>
          </label>

          {familyMsg && (
            <p role={familyMsg.ok ? 'status' : 'alert'} className={familyMsg.ok ? 'form-success' : 'form-error'}>
              {familyMsg.text}
            </p>
          )}

          <button type="submit" className="btn btn-primary" disabled={busy}>
            Save family photograph as Imported
          </button>
        </form>
      </section>
    </div>
  );
}
