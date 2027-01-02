import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock3, Download, FilePlus2, FileText, Link2, Loader2, Plus, ReceiptText, Trash2, UploadCloud } from 'lucide-react';
import { createHackathonRound, createHackathonSubmission, deleteHackathonSubmission, fetchHackathonRounds, fetchHackathonSubmissions, resolveSubmissionFileUrl } from '../api';

const TYPES = ['PPT / Presentation', 'PDF / Document', 'GitHub Repository', 'Live Demo', 'Video', 'Form Submission', 'Other'];
const STATUS = ['submitted', 'confirmed', 'needs_review', 'draft'];

export default function SubmissionPanel({ hackathonId }) {
  const [rounds, setRounds] = useState([]);
  const [items, setItems] = useState([]);
  const [roundName, setRoundName] = useState('');
  const [roundDeadline, setRoundDeadline] = useState('');
  const [selectedRound, setSelectedRound] = useState('');
  const [title, setTitle] = useState('');
  const [type, setType] = useState(TYPES[0]);
  const [status, setStatus] = useState('submitted');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [receiptReference, setReceiptReference] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  const refresh = async () => {
    const [roundData, submissionData] = await Promise.all([
      fetchHackathonRounds(hackathonId),
      fetchHackathonSubmissions(hackathonId),
    ]);
    setRounds(roundData);
    setItems(submissionData);
  };

  useEffect(() => {
    refresh().catch((err) => setError(err.message || 'Could not load submissions'));
  }, [hackathonId]);

  const addRound = async (event) => {
    event.preventDefault();
    if (!roundName.trim()) return;
    setBusy(true); setError('');
    try {
      const round = await createHackathonRound(hackathonId, { name: roundName.trim(), deadlineAt: roundDeadline || null });
      setRounds((prev) => [...prev, round]);
      setSelectedRound(round.id);
      setRoundName(''); setRoundDeadline('');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const saveSubmission = async (event) => {
    event.preventDefault();
    if (!title.trim()) { setError('Enter a submission title.'); return; }
    setBusy(true); setError('');
    try {
      const saved = await createHackathonSubmission(hackathonId, {
        roundId: selectedRound || null, title: title.trim(), submissionType: type,
        status, receiptUrl: receiptUrl.trim(), receiptReference: receiptReference.trim(),
        sourceUrl: sourceUrl.trim(), notes: notes.trim(), file,
      });
      setItems((prev) => [saved, ...prev]);
      setTitle(''); setReceiptUrl(''); setReceiptReference(''); setSourceUrl(''); setNotes(''); setFile(null);
      if (fileRef.current) fileRef.current.value = '';
    } catch (err) { setError(err.message || 'Could not save submission'); }
    finally { setBusy(false); }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this submission and its stored files?')) return;
    setBusy(true);
    try { await deleteHackathonSubmission(id); setItems((prev) => prev.filter((item) => item.id !== id)); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-950/50 p-4 sm:p-5 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100"><ReceiptText className="h-4 w-4 text-indigo-400" /> Round submissions & receipts</h3>
          <p className="mt-1 text-xs text-slate-400">Store each round's files, receipt evidence and exact submission timestamp.</p>
        </div>
        <span className="rounded-full border border-slate-700 px-2.5 py-1 text-xs text-slate-300">{items.length} saved</span>
      </div>

      <form onSubmit={addRound} className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Add a round</p>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_180px_auto] gap-2">
          <input value={roundName} onChange={(e) => setRoundName(e.target.value)} placeholder="Round 1 – Idea Submission" className="min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500" />
          <input type="datetime-local" value={roundDeadline} onChange={(e) => setRoundDeadline(e.target.value)} aria-label="Round deadline" className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500" />
          <button disabled={busy || !roundName.trim()} className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 disabled:opacity-50"><Plus className="h-3.5 w-3.5" /> Add round</button>
        </div>
        {rounds.length > 0 && <p className="text-xs text-slate-500">{rounds.length} round(s) available for association.</p>}
      </form>

      <form onSubmit={saveSubmission} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1 text-xs text-slate-400">Round
            <select value={selectedRound} onChange={(e) => setSelectedRound(e.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100">
              <option value="">General / Not round-specific</option>
              {rounds.map((round) => <option key={round.id} value={round.id}>{round.name}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-xs text-slate-400">Submission title
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Round 1 PPT submission" className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100" />
          </label>
          <label className="space-y-1 text-xs text-slate-400">Submission type
            <select value={type} onChange={(e) => setType(e.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100">{TYPES.map((item) => <option key={item}>{item}</option>)}</select>
          </label>
          <label className="space-y-1 text-xs text-slate-400">Status
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100">{STATUS.map((item) => <option key={item} value={item}>{item.replace('_', ' ')}</option>)}</select>
          </label>
          <label className="space-y-1 text-xs text-slate-400 sm:col-span-2">Receipt / confirmation URL
            <input type="url" value={receiptUrl} onChange={(e) => setReceiptUrl(e.target.value)} placeholder="https://platform.example/submission/receipt" className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100" />
          </label>
          <label className="space-y-1 text-xs text-slate-400">Receipt ID / reference
            <input value={receiptReference} onChange={(e) => setReceiptReference(e.target.value)} placeholder="SUB-123456" className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100" />
          </label>
          <label className="space-y-1 text-xs text-slate-400">Submission page URL
            <input type="url" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://..." className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100" />
          </label>
        </div>
        <label className="block space-y-1 text-xs text-slate-400">Attach PPT, PDF, ZIP, image or other file (max 50 MB)
          <input ref={fileRef} type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} className="block w-full rounded-lg border border-dashed border-slate-700 bg-slate-900 px-3 py-3 text-sm text-slate-300 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-600 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white" />
        </label>
        <label className="block space-y-1 text-xs text-slate-400">Notes
          <textarea rows="2" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What was submitted, confirmation details, judging notes..." className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100" />
        </label>
        {error && <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{error}</p>}
        <button disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />} Save submission & receipt
        </button>
      </form>

      <div className="space-y-2">
        {items.length === 0 ? <p className="rounded-xl border border-dashed border-slate-800 p-5 text-center text-sm text-slate-500">No submissions recorded yet. Add a round and save your first submission above.</p> : items.map((item) => (
          <article key={item.id} className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-sm text-slate-100">{item.title}</p>
                <p className="mt-0.5 text-xs text-indigo-300">{item.round?.name || 'General submission'} · {item.submissionType}</p>
              </div>
              <span className="shrink-0 rounded-full border border-slate-700 px-2 py-1 text-[10px] uppercase text-slate-300">{item.status.replace('_', ' ')}</span>
            </div>
            <p className="flex items-center gap-1.5 text-xs text-slate-400"><Clock3 className="h-3.5 w-3.5" /> Submitted {new Date(item.submittedAt).toLocaleString()}</p>
            {item.receiptReference && <p className="text-xs text-slate-300">Receipt ID: <span className="font-mono text-indigo-300">{item.receiptReference}</span></p>}
            {item.receiptUrl && <a href={item.receiptUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-indigo-300 hover:underline"><Link2 className="h-3.5 w-3.5" /> Open confirmation receipt</a>}
            {item.sourceUrl && <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="ml-3 inline-flex items-center gap-1 text-xs text-slate-300 hover:underline"><Link2 className="h-3.5 w-3.5" /> Submission page</a>}
            {item.files?.map((stored) => <div key={stored.id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-950 px-2.5 py-2"><span className="flex min-w-0 items-center gap-2 truncate text-xs text-slate-300"><FileText className="h-3.5 w-3.5 shrink-0 text-indigo-400" />{stored.originalName}</span><button type="button" onClick={async () => { try { const url = await resolveSubmissionFileUrl(stored); window.open(url, '_blank', 'noopener,noreferrer'); } catch (err) { setError(err.message); } }} className="inline-flex shrink-0 items-center gap-1 text-xs text-indigo-300"><Download className="h-3.5 w-3.5" /> Download</button></div>)}
            <div className="flex justify-end"><button type="button" onClick={() => remove(item.id)} disabled={busy} className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300"><Trash2 className="h-3.5 w-3.5" /> Delete record</button></div>
          </article>
        ))}
      </div>
    </section>
  );
}
