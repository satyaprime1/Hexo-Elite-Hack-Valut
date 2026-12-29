import React from 'react';
import {
  Calendar,
  ExternalLink,
  FileText,
  FolderGit2,
  MapPin,
  Presentation,
  Trophy,
  Users,
  Globe,
} from 'lucide-react';
import { getDeadlineBadge, getStatusMeta } from '../constants';
import { resolvePptUrl } from '../api';

export default function HackathonCard({ hackathon, onSelect }) {
  const statusMeta = getStatusMeta(hackathon.status);
  const deadlineBadge = getDeadlineBadge(hackathon.deadlineDate, hackathon.status);
  const members = hackathon.team?.members?.filter((m) => m.name?.trim()) || [];
  const techStack = hackathon.project?.techStack || [];
  const hasPpt = Boolean(hackathon.pptFile || hackathon.pptLink);

  return (
    <div
      onClick={() => onSelect(hackathon)}
      className="group relative flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-slate-900/70 p-5 transition-all duration-200 hover:border-indigo-500/50 hover:bg-slate-900 hover:shadow-lg hover:shadow-indigo-950/30 cursor-pointer"
    >
      <div>
        {/* Top Row: Status & Deadline */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusMeta.color}`}>
              {statusMeta.label}
            </span>
            {hackathon.platform && (
              <span className="inline-flex items-center rounded-full bg-slate-800/90 px-2.5 py-0.5 text-xs text-slate-300 border border-slate-700/80">
                {hackathon.platform}
              </span>
            )}
          </div>
          {deadlineBadge && (
            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${deadlineBadge.tone}`}>
              {deadlineBadge.text}
            </span>
          )}
        </div>

        {/* Hackathon Title & Mode */}
        <h3 className="text-lg font-semibold text-slate-100 group-hover:text-indigo-300 transition-colors line-clamp-1">
          {hackathon.name || 'Untitled Hackathon'}
        </h3>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Globe className="h-3.5 w-3.5 text-slate-500" />
            {hackathon.mode || 'Online'}
          </span>
          {hackathon.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-slate-500" />
              {hackathon.location}
            </span>
          )}
          {hackathon.deadlineDate && (
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-slate-500" />
              Due {hackathon.deadlineDate}
            </span>
          )}
        </div>

        {/* Result / Prize Highlight */}
        {hackathon.result && (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 text-xs font-medium text-emerald-300">
            <Trophy className="h-3.5 w-3.5" />
            {hackathon.result}
          </div>
        )}

        {/* Project Box */}
        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Project Uploaded
            </span>
            {hackathon.project?.githubUrl && (
              <a
                href={hackathon.project.githubUrl}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300"
              >
                <FolderGit2 className="h-3.5 w-3.5" />
                Repo
              </a>
            )}
          </div>
          {hackathon.project?.name ? (
            <>
              <p className="mt-1 font-medium text-slate-200 line-clamp-1">
                {hackathon.project.name}
              </p>
              {hackathon.project.tagline && (
                <p className="mt-0.5 text-xs text-slate-400 line-clamp-2">
                  {hackathon.project.tagline}
                </p>
              )}
              {techStack.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {techStack.slice(0, 4).map((tech, idx) => (
                    <span
                      key={idx}
                      className="rounded-md bg-slate-800/90 px-2 py-0.5 text-[11px] text-slate-300 border border-slate-700/70"
                    >
                      {tech}
                    </span>
                  ))}
                  {techStack.length > 4 && (
                    <span className="rounded-md bg-slate-800/60 px-2 py-0.5 text-[11px] text-slate-400">
                      +{techStack.length - 4}
                    </span>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="mt-1 text-xs italic text-slate-500">No project added yet</p>
          )}
        </div>
      </div>

      {/* Footer: Team & PPT */}
      <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 text-slate-300 min-w-0">
          <Users className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          {hackathon.team?.name ? (
            <span className="truncate font-medium">
              {hackathon.team.name}
              {members.length > 0 ? ` (${members.length})` : ''}
            </span>
          ) : members.length > 0 ? (
            <span className="truncate">
              {members.length} {members.length === 1 ? 'member' : 'members'}
            </span>
          ) : (
            <span className="text-slate-500">Solo / No team</span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {hackathon.pptFile ? (
            <button
              type="button"
              onClick={async (e) => {
                e.stopPropagation();
                try {
                  const url = await resolvePptUrl(hackathon.pptFile, true);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = hackathon.pptFile.originalName || 'deck';
                  a.target = '_blank';
                  a.rel = 'noreferrer';
                  a.click();
                } catch (err) {
                  console.error('PPT download failed:', err);
                }
              }}
              title={`Download ${hackathon.pptFile.originalName}`}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 px-2 py-1 text-[11px] font-medium text-indigo-300 hover:bg-indigo-500/25"
            >
              <Presentation className="h-3 w-3" />
              PPT
            </button>
          ) : hackathon.pptLink ? (
            <a
              href={hackathon.pptLink}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 px-2 py-1 text-[11px] font-medium text-indigo-300 hover:bg-indigo-500/25"
            >
              <FileText className="h-3 w-3" />
              Slides
            </a>
          ) : (
            !hasPpt && (
              <span className="text-[11px] text-slate-600">No PPT</span>
            )
          )}

          {hackathon.hackathonUrl && (
            <a
              href={hackathon.hackathonUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              title="Open hackathon page"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
