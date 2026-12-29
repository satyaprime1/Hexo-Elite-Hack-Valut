import React, { useEffect, useState } from 'react';
import {
  X,
  Sparkles,
  ImagePlus,
  Loader2,
  CheckCircle2,
  Edit3,
  AlertCircle,
  Calendar,
  MapPin,
  Trophy,
  Globe,
  Users,
  FolderGit2,
  Trash2,
} from 'lucide-react';
import { extractHackathonWithAI } from '../api';
import { getStatusMeta } from '../constants';

// Compress uploaded poster images in-browser so payloads stay fast & under 4.5 MB
function compressImageToDataUrl(file, maxDimension = 1600, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const scale = maxDimension / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function AIAgentModal({ onClose, onQuickAdd, onReviewInForm }) {
  const [text, setText] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [imageName, setImageName] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null); // { hackathon, summary, missingFields }

  const handleImageFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please drop or select a PNG, JPG, or WEBP poster image.');
      return;
    }
    setError('');
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setImageDataUrl(dataUrl);
      setImageName(file.name || 'pasted-poster.jpg');
    } catch (err) {
      setError(err.message || 'Failed to load image.');
    }
  };

  // Allow Ctrl+V / Cmd+V pasting a screenshot directly into the modal
  useEffect(() => {
    const onPaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            handleImageFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  const handleExtract = async (e) => {
    e?.preventDefault();
    if (!text.trim() && !imageDataUrl) {
      setError('Upload a poster image or paste hackathon details first.');
      return;
    }
    setError('');
    setExtracting(true);
    try {
      const extracted = await extractHackathonWithAI({
        text: text.trim(),
        imageDataUrl,
      });
      setResult(extracted);
    } catch (err) {
      setError(err.message || 'Could not extract hackathon details.');
    } finally {
      setExtracting(false);
    }
  };

  const handleQuickAdd = async () => {
    if (!result?.hackathon) return;
    setSaving(true);
    setError('');
    try {
      await onQuickAdd(result.hackathon);
    } catch (err) {
      setError(err.message || 'Failed to save hackathon.');
      setSaving(false);
    }
  };

  const extracted = result?.hackathon;
  const members = extracted?.team?.members?.filter((m) => m.name?.trim()) || [];
  const statusMeta = extracted ? getStatusMeta(extracted.status) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-gradient-to-r from-indigo-950/60 via-slate-900 to-slate-900 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-500/40 bg-indigo-500/15 text-indigo-300">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                AI Hackathon Agent
              </h2>
              <p className="text-xs text-slate-400">
                Drop a poster, paste a screenshot (Ctrl+V), or paste announcement text.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {!result ? (
            <form onSubmit={handleExtract} className="space-y-4">
              {/* Poster Dropzone */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Hackathon Poster / Screenshot (optional)
                </label>

                {imageDataUrl ? (
                  <div className="relative overflow-hidden rounded-2xl border border-indigo-500/40 bg-slate-950 p-3">
                    <div className="flex items-center gap-4">
                      <img
                        src={imageDataUrl}
                        alt="Poster preview"
                        className="h-28 w-28 rounded-xl border border-slate-800 object-cover shrink-0 bg-black"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-100">
                          {imageName}
                        </p>
                        <p className="mt-1 text-xs text-emerald-300">
                          Ready for AI extraction
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setImageDataUrl('');
                          setImageName('');
                        }}
                        className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                        title="Remove image"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <label
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) handleImageFile(file);
                    }}
                    className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
                      isDragging
                        ? 'border-indigo-400 bg-indigo-500/10'
                        : 'border-slate-700 bg-slate-950/50 hover:border-indigo-500/60 hover:bg-slate-950'
                    }`}
                  >
                    <ImagePlus className="h-7 w-7 text-indigo-400 mb-2" />
                    <span className="text-sm font-medium text-slate-200">
                      Drop poster here, click to upload, or press Ctrl+V
                    </span>
                    <span className="mt-1 text-xs text-slate-500">
                      PNG, JPG, or WEBP — auto-compressed before scanning
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageFile(file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                )}
              </div>

              {/* Text Details */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Paste Details (WhatsApp message, Unstop/Devfolio text, team names, project idea)
                </label>
                <textarea
                  rows={5}
                  placeholder={`e.g. "Applied to Smart India Hackathon 2026 on Unstop, deadline 15 Jan 2027, team ByteBuilders with Rahul (ML) and Priya (Frontend), building MediScan AI..."`}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={extracting || (!text.trim() && !imageDataUrl)}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-500 disabled:opacity-60"
                >
                  {extracting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Reading Poster & Details...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Extract Hackathon
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Agent Summary */}
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">{result.summary}</p>
                  {result.missingFields?.length > 0 && (
                    <p className="mt-1 text-emerald-300/80">
                      Not found: {result.missingFields.join(', ')} (you can add them in Edit).
                    </p>
                  )}
                </div>
              </div>

              {/* Extracted Preview Card */}
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusMeta.color}`}
                  >
                    {statusMeta.label}
                  </span>
                  {extracted.platform && (
                    <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs text-slate-300">
                      {extracted.platform}
                    </span>
                  )}
                  {extracted.prizePool && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs text-amber-300">
                      <Trophy className="h-3 w-3" />
                      {extracted.prizePool}
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-lg font-bold text-slate-100">
                    {extracted.name || 'Untitled Hackathon'}
                  </h3>
                  {extracted.organizer && (
                    <p className="text-xs text-slate-400">By {extracted.organizer}</p>
                  )}
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <Globe className="h-3.5 w-3.5 text-slate-500" />
                    {extracted.mode}
                  </span>
                  {extracted.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-500" />
                      {extracted.location}
                    </span>
                  )}
                  {extracted.deadlineDate && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-500" />
                      Deadline: {extracted.deadlineDate}
                    </span>
                  )}
                  {extracted.eventDate && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-500" />
                      Event: {extracted.eventDate}
                    </span>
                  )}
                </div>

                {extracted.theme && (
                  <p className="text-xs text-slate-400">
                    <span className="text-slate-300 font-medium">Tracks:</span> {extracted.theme}
                  </p>
                )}

                {extracted.project?.name && (
                  <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-300">
                      <FolderGit2 className="h-3.5 w-3.5" />
                      {extracted.project.name}
                    </div>
                    {extracted.project.tagline && (
                      <p className="mt-0.5 text-xs text-slate-400">
                        {extracted.project.tagline}
                      </p>
                    )}
                  </div>
                )}

                {(extracted.team?.name || members.length > 0) && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                    <Users className="h-3.5 w-3.5 text-slate-500" />
                    {extracted.team?.name && (
                      <span className="font-medium">{extracted.team.name}</span>
                    )}
                    {members.length > 0 && (
                      <span className="text-slate-400">
                        ({members.map((m) => m.name).join(', ')})
                      </span>
                    )}
                  </div>
                )}

                {extracted.hackathonUrl && (
                  <p className="truncate text-xs text-indigo-400">
                    {extracted.hackathonUrl}
                  </p>
                )}

                {extracted.notes && (
                  <p className="text-xs text-slate-400 whitespace-pre-wrap border-t border-slate-800 pt-2.5">
                    {extracted.notes}
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setError('');
                  }}
                  className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  Try Again
                </button>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onReviewInForm(extracted)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-4 py-2 text-sm font-medium text-indigo-200 hover:bg-indigo-500/20"
                  >
                    <Edit3 className="h-4 w-4" />
                    Review & Edit
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleQuickAdd}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
                  >
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    Add to Vault
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
