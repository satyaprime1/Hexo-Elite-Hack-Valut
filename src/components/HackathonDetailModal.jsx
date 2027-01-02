import React, { useState } from 'react';
import {
  X,
  Edit3,
  Trash2,
  ExternalLink,
  FolderGit2,
  Globe,
  PlayCircle,
  Send,
  Users,
  Copy,
  Check,
  FileText,
  Download,
  Eye,
  Calendar,
  MapPin,
  Trophy,
  MessageSquare,
} from 'lucide-react';
import { formatBytes, getDeadlineBadge, getStatusMeta } from '../constants';
import { resolvePptUrl } from '../api';
import SubmissionPanel from './SubmissionPanel';

export default function HackathonDetailModal({
  hackathon,
  onClose,
  onEdit,
  onDelete,
}) {
  const [copiedKey, setCopiedKey] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [previewPdf, setPreviewPdf] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState('');
  const [pptLoading, setPptLoading] = useState(false);

  if (!hackathon) return null;

  const statusMeta = getStatusMeta(hackathon.status);
  const deadlineBadge = getDeadlineBadge(hackathon.deadlineDate, hackathon.status);
  const members = hackathon.team?.members?.filter((m) => m.name?.trim()) || [];
  const isPdf = hackathon.pptFile?.originalName?.toLowerCase().endsWith('.pdf');

  const copyText = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleDownloadPpt = async () => {
    try {
      setPptLoading(true);
      const url = await resolvePptUrl(hackathon.pptFile, true);
      const a = document.createElement('a');
      a.href = url;
      a.download = hackathon.pptFile.originalName || 'deck';
      a.target = '_blank';
      a.rel = 'noreferrer';
      a.click();
    } catch (err) {
      console.error('Failed to download PPT:', err);
    } finally {
      setPptLoading(false);
    }
  };

  const handleTogglePreview = async () => {
    if (previewPdf) {
      setPreviewPdf(false);
      return;
    }
    try {
      setPptLoading(true);
      const url = await resolvePptUrl(hackathon.pptFile, false);
      setPdfPreviewUrl(url);
      setPreviewPdf(true);
    } catch (err) {
      console.error('Failed to preview PDF:', err);
    } finally {
      setPptLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 px-6 py-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusMeta.color}`}
              >
                {statusMeta.label}
              </span>
              {hackathon.platform && (
                <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs text-slate-300">
                  {hackathon.platform}
                </span>
              )}
              {deadlineBadge && (
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${deadlineBadge.tone}`}
                >
                  {deadlineBadge.text}
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-slate-100 break-words">
              {hackathon.name}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
              {hackathon.organizer && <span>By {hackathon.organizer}</span>}
              <span className="inline-flex items-center gap-1">
                <Globe className="h-3.5 w-3.5" />
                {hackathon.mode || 'Online'}
              </span>
              {hackathon.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {hackathon.location}
                </span>
              )}
              {hackathon.theme && <span>Track: {hackathon.theme}</span>}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onEdit(hackathon)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Dates & Quick Links */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <span className="text-[11px] uppercase tracking-wider text-slate-500">
                Applied Date
              </span>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-200">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                {hackathon.appliedDate || '—'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <span className="text-[11px] uppercase tracking-wider text-slate-500">
                Submission Deadline
              </span>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-200">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                {hackathon.deadlineDate || '—'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <span className="text-[11px] uppercase tracking-wider text-slate-500">
                Event / Pitch Date
              </span>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-200">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                {hackathon.eventDate || '—'}
              </p>
            </div>
          </div>

          {(hackathon.result || hackathon.prizePool || hackathon.hackathonUrl || hackathon.discordUrl) && (
            <div className="flex flex-wrap items-center gap-2.5">
              {hackathon.result && (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300">
                  <Trophy className="h-3.5 w-3.5" />
                  {hackathon.result}
                </span>
              )}
              {hackathon.prizePool && (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300">
                  <Trophy className="h-3.5 w-3.5" />
                  Prize Pool: {hackathon.prizePool}
                </span>
              )}
              {hackathon.hackathonUrl && (
                <a
                  href={hackathon.hackathonUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-indigo-400" />
                  Hackathon Page
                </a>
              )}
              {hackathon.discordUrl && (
                <a
                  href={hackathon.discordUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-indigo-400" />
                  Community / Discord
                </a>
              )}
            </div>
          )}

          <SubmissionPanel hackathonId={hackathon.id} />

          {/* Project Uploaded */}
          <section className="rounded-2xl border border-slate-800 bg-slate-950/50 p-4.5">
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              <FolderGit2 className="h-4 w-4 text-indigo-400" />
              Project Uploaded
            </h3>
            {hackathon.project?.name ? (
              <div className="space-y-3">
                <div>
                  <h4 className="text-base font-semibold text-slate-100">
                    {hackathon.project.name}
                  </h4>
                  {hackathon.project.tagline && (
                    <p className="mt-0.5 text-sm text-slate-300">
                      {hackathon.project.tagline}
                    </p>
                  )}
                </div>
                {hackathon.project.description && (
                  <p className="text-sm text-slate-400 whitespace-pre-wrap leading-relaxed">
                    {hackathon.project.description}
                  </p>
                )}
                {hackathon.project.techStack?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {hackathon.project.techStack.map((tech, idx) => (
                      <span
                        key={idx}
                        className="rounded-lg border border-slate-700/80 bg-slate-800/80 px-2.5 py-0.5 text-xs text-slate-300"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap gap-2 pt-1">
                  {hackathon.project.githubUrl && (
                    <a
                      href={hackathon.project.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-indigo-500/50"
                    >
                      <FolderGit2 className="h-3.5 w-3.5 text-indigo-400" />
                      GitHub Repo
                    </a>
                  )}
                  {hackathon.project.demoUrl && (
                    <a
                      href={hackathon.project.demoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-indigo-500/50"
                    >
                      <Globe className="h-3.5 w-3.5 text-emerald-400" />
                      Live Demo
                    </a>
                  )}
                  {hackathon.project.videoUrl && (
                    <a
                      href={hackathon.project.videoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-indigo-500/50"
                    >
                      <PlayCircle className="h-3.5 w-3.5 text-rose-400" />
                      Video Demo
                    </a>
                  )}
                  {hackathon.project.submissionUrl && (
                    <a
                      href={hackathon.project.submissionUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-indigo-500/50"
                    >
                      <Send className="h-3.5 w-3.5 text-sky-400" />
                      Submission Link
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm italic text-slate-500">
                No project details added yet. Click Edit to add your project.
              </p>
            )}
          </section>

          {/* PPT & Pitch Deck */}
          <section className="rounded-2xl border border-slate-800 bg-slate-950/50 p-4.5">
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              <FileText className="h-4 w-4 text-indigo-400" />
              PPT & Pitch Deck
            </h3>

            {hackathon.pptFile ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-3.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="h-6 w-6 text-indigo-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-100">
                        {hackathon.pptFile.originalName}
                      </p>
                      <p className="text-xs text-slate-400">
                        {formatBytes(hackathon.pptFile.size)} • Uploaded{' '}
                        {new Date(hackathon.pptFile.uploadedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isPdf && (
                      <button
                        type="button"
                        disabled={pptLoading}
                        onClick={handleTogglePreview}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-slate-900 px-3 py-1.5 text-xs font-medium text-indigo-200 hover:bg-slate-800 disabled:opacity-60"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {previewPdf ? 'Hide Preview' : 'Preview PDF'}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={pptLoading}
                      onClick={handleDownloadPpt}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </button>
                  </div>
                </div>

                {previewPdf && isPdf && pdfPreviewUrl && (
                  <iframe
                    src={pdfPreviewUrl}
                    title="PDF Pitch Preview"
                    className="h-96 w-full rounded-xl border border-slate-800 bg-white"
                  />
                )}
              </div>
            ) : null}

            {hackathon.pptLink && (
              <div className="mt-2.5">
                <a
                  href={hackathon.pptLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-indigo-300 hover:border-indigo-500/50"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open Online Slides / Canva Deck
                </a>
              </div>
            )}

            {hackathon.pptNotes && (
              <p className="mt-2.5 text-xs text-slate-400 whitespace-pre-wrap">
                {hackathon.pptNotes}
              </p>
            )}

            {!hackathon.pptFile && !hackathon.pptLink && !hackathon.pptNotes && (
              <p className="text-sm italic text-slate-500">
                No PPT uploaded or linked yet.
              </p>
            )}
          </section>

          {/* Team Details */}
          <section className="rounded-2xl border border-slate-800 bg-slate-950/50 p-4.5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <Users className="h-4 w-4 text-indigo-400" />
                Team Details
                {hackathon.team?.name && (
                  <span className="normal-case text-slate-200 font-semibold">
                    — {hackathon.team.name}
                  </span>
                )}
              </h3>
              {hackathon.team?.inviteCode && (
                <button
                  type="button"
                  onClick={() => copyText(hackathon.team.inviteCode, 'inviteCode')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
                >
                  Code: <span className="font-mono text-indigo-300">{hackathon.team.inviteCode}</span>
                  {copiedKey === 'inviteCode' ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Copy className="h-3 w-3 text-slate-400" />
                  )}
                </button>
              )}
            </div>

            {members.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {members.map((m, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 flex flex-col justify-between gap-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm text-slate-100">
                        {m.name}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {m.isLead && (
                          <span className="rounded bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                            Lead
                          </span>
                        )}
                        {m.role && (
                          <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                            {m.role}
                          </span>
                        )}
                      </div>
                    </div>
                    {(m.contact || m.github) && (
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                        {m.contact && (
                          <button
                            type="button"
                            onClick={() => copyText(m.contact, `contact-${idx}`)}
                            className="inline-flex items-center gap-1 hover:text-slate-200"
                            title="Copy contact"
                          >
                            {m.contact}
                            {copiedKey === `contact-${idx}` ? (
                              <Check className="h-3 w-3 text-emerald-400" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        )}
                        {m.github && (
                          <span className="text-indigo-400">{m.github}</span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm italic text-slate-500">
                No team members listed.
              </p>
            )}
          </section>

          {/* Notes */}
          {hackathon.notes && (
            <section className="rounded-2xl border border-slate-800 bg-slate-950/50 p-4.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Notes
              </h3>
              <p className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
                {hackathon.notes}
              </p>
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-800 bg-slate-950/60 px-6 py-3.5">
          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-rose-300">Delete this hackathon permanently?</span>
              <button
                type="button"
                onClick={() => onDelete(hackathon.id)}
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-500"
              >
                Yes, Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-rose-400 hover:bg-rose-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-700 px-4 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
