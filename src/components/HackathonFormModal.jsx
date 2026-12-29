import React, { useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Upload,
  FileText,
  Users,
  FolderGit2,
  Trophy,
  StickyNote,
  Check,
  Loader2,
} from 'lucide-react';
import {
  STATUS_OPTIONS,
  MODE_OPTIONS,
  PLATFORM_SUGGESTIONS,
  createEmptyHackathon,
  formatBytes,
} from '../constants';

const TABS = [
  { id: 'general', label: 'Hackathon', icon: Trophy },
  { id: 'project', label: 'Project', icon: FolderGit2 },
  { id: 'team', label: 'Team', icon: Users },
  { id: 'ppt', label: 'PPT & Deck', icon: FileText },
  { id: 'notes', label: 'Notes', icon: StickyNote },
];

export default function HackathonFormModal({ initialData, onClose, onSave }) {
  const isEditing = Boolean(initialData?.id);
  const [form, setForm] = useState(() => {
    if (!initialData) return createEmptyHackathon();
    const base = createEmptyHackathon();
    return {
      ...base,
      ...initialData,
      project: { ...base.project, ...(initialData.project || {}) },
      team: {
        ...base.team,
        ...(initialData.team || {}),
        members:
          initialData.team?.members?.length > 0
            ? initialData.team.members
            : base.team.members,
      },
    };
  });

  const [activeTab, setActiveTab] = useState('general');
  const [techInput, setTechInput] = useState('');
  const [pendingPptFile, setPendingPptFile] = useState(null);
  const [removeExistingPpt, setRemoveExistingPpt] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const updateProject = (key, value) => {
    setForm((prev) => ({
      ...prev,
      project: { ...prev.project, [key]: value },
    }));
  };

  const updateTeam = (key, value) => {
    setForm((prev) => ({
      ...prev,
      team: { ...prev.team, [key]: value },
    }));
  };

  const addTechTag = () => {
    const trimmed = techInput.trim();
    if (!trimmed) return;
    const newTags = trimmed
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t && !form.project.techStack.includes(t));
    if (newTags.length > 0) {
      updateProject('techStack', [...form.project.techStack, ...newTags]);
    }
    setTechInput('');
  };

  const removeTechTag = (tag) => {
    updateProject(
      'techStack',
      form.project.techStack.filter((t) => t !== tag)
    );
  };

  const addMember = () => {
    updateTeam('members', [
      ...form.team.members,
      { name: '', role: '', contact: '', github: '', isLead: false },
    ]);
  };

  const updateMember = (idx, key, value) => {
    const next = form.team.members.map((m, i) =>
      i === idx ? { ...m, [key]: value } : m
    );
    updateTeam('members', next);
  };

  const removeMember = (idx) => {
    const next = form.team.members.filter((_, i) => i !== idx);
    updateTeam(
      'members',
      next.length > 0
        ? next
        : [{ name: '', role: 'Team Lead', contact: '', github: '', isLead: true }]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Please enter the hackathon name.');
      setActiveTab('general');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSave(form, pendingPptFile, removeExistingPpt);
    } catch (err) {
      setError(err.message || 'Failed to save hackathon.');
      setSaving(false);
    }
  };

  const inputCls =
    'w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500';
  const labelCls = 'block text-xs font-medium text-slate-300 mb-1.5';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">
              {isEditing ? 'Edit Hackathon' : 'Add New Hackathon'}
            </h2>
            <p className="text-xs text-slate-400">
              Save hackathon info, project links, team roster, and your uploaded PPT.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 overflow-x-auto border-b border-slate-800 bg-slate-950/40 px-6 pt-2.5">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'border-indigo-500 text-indigo-300'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                {error}
              </div>
            )}

            {/* TAB 1: GENERAL */}
            {activeTab === 'general' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className={labelCls}>Hackathon Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Smart India Hackathon 2026 / ETHIndia"
                    value={form.name}
                    onChange={(e) => updateField('name', e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Platform / Portal</label>
                  <input
                    type="text"
                    list="platform-suggestions"
                    placeholder="e.g., Devfolio, Unstop, Devpost"
                    value={form.platform}
                    onChange={(e) => updateField('platform', e.target.value)}
                    className={inputCls}
                  />
                  <datalist id="platform-suggestions">
                    {PLATFORM_SUGGESTIONS.map((p) => (
                      <option key={p} value={p} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className={labelCls}>Organizer</label>
                  <input
                    type="text"
                    placeholder="e.g., IIT Delhi, Google, MLH"
                    value={form.organizer}
                    onChange={(e) => updateField('organizer', e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => updateField('status', e.target.value)}
                    className={inputCls}
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Mode</label>
                  <select
                    value={form.mode}
                    onChange={(e) => updateField('mode', e.target.value)}
                    className={inputCls}
                  >
                    {MODE_OPTIONS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Location / Venue</label>
                  <input
                    type="text"
                    placeholder="e.g., Bengaluru / Online"
                    value={form.location}
                    onChange={(e) => updateField('location', e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Theme / Track</label>
                  <input
                    type="text"
                    placeholder="e.g., GenAI, FinTech, Open Innovation"
                    value={form.theme}
                    onChange={(e) => updateField('theme', e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Applied Date</label>
                  <input
                    type="date"
                    value={form.appliedDate}
                    onChange={(e) => updateField('appliedDate', e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Submission Deadline</label>
                  <input
                    type="date"
                    value={form.deadlineDate}
                    onChange={(e) => updateField('deadlineDate', e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Event / Pitch Date</label>
                  <input
                    type="date"
                    value={form.eventDate}
                    onChange={(e) => updateField('eventDate', e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Result / Placement</label>
                  <input
                    type="text"
                    placeholder="e.g., Top 10 Finalist, 1st Place"
                    value={form.result}
                    onChange={(e) => updateField('result', e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Hackathon Website URL</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={form.hackathonUrl}
                    onChange={(e) => updateField('hackathonUrl', e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Discord / WhatsApp / Slack Link</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={form.discordUrl}
                    onChange={(e) => updateField('discordUrl', e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
            )}

            {/* TAB 2: PROJECT */}
            {activeTab === 'project' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className={labelCls}>Project Name</label>
                  <input
                    type="text"
                    placeholder="e.g., MediScan AI"
                    value={form.project.name}
                    onChange={(e) => updateProject('name', e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelCls}>One-line Tagline</label>
                  <input
                    type="text"
                    placeholder="e.g., Instant prescription reader & drug interaction checker"
                    value={form.project.tagline}
                    onChange={(e) => updateProject('tagline', e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelCls}>Project Description (What you built)</label>
                  <textarea
                    rows={4}
                    placeholder="Problem statement, your solution, key features..."
                    value={form.project.description}
                    onChange={(e) => updateProject('description', e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelCls}>Tech Stack</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Add tech (e.g., React, FastAPI, Supabase) & press Enter"
                      value={techInput}
                      onChange={(e) => setTechInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTechTag();
                        }
                      }}
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={addTechTag}
                      className="rounded-xl border border-slate-700 bg-slate-800 px-4 text-xs font-medium text-slate-200 hover:bg-slate-700 shrink-0"
                    >
                      Add
                    </button>
                  </div>
                  {form.project.techStack.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {form.project.techStack.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-1 text-xs text-indigo-200"
                        >
                          {tag}
                          <button
                            type="button"
                            onClick={() => removeTechTag(tag)}
                            className="text-indigo-300 hover:text-white"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className={labelCls}>GitHub Repository URL</label>
                  <input
                    type="url"
                    placeholder="https://github.com/..."
                    value={form.project.githubUrl}
                    onChange={(e) => updateProject('githubUrl', e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Live Demo URL</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={form.project.demoUrl}
                    onChange={(e) => updateProject('demoUrl', e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Demo Video URL (YouTube / Loom)</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={form.project.videoUrl}
                    onChange={(e) => updateProject('videoUrl', e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Submission URL (Devpost / Devfolio)</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={form.project.submissionUrl}
                    onChange={(e) => updateProject('submissionUrl', e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
            )}

            {/* TAB 3: TEAM */}
            {activeTab === 'team' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>Team Name</label>
                    <input
                      type="text"
                      placeholder="e.g., ByteBuilders"
                      value={form.team.name}
                      onChange={(e) => updateTeam('name', e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Team Code / Invite Code</label>
                    <input
                      type="text"
                      placeholder="e.g., #BYTE-492"
                      value={form.team.inviteCode}
                      onChange={(e) => updateTeam('inviteCode', e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-medium text-slate-300">
                      Team Members ({form.team.members.length})
                    </label>
                    <button
                      type="button"
                      onClick={addMember}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-1 text-xs font-medium text-indigo-300 hover:bg-indigo-500/25"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Member
                    </button>
                  </div>

                  <div className="space-y-3">
                    {form.team.members.map((member, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(member.isLead)}
                              onChange={(e) =>
                                updateMember(idx, 'isLead', e.target.checked)
                              }
                              className="rounded border-slate-700 bg-slate-900 text-indigo-500 focus:ring-indigo-500"
                            />
                            Team Lead
                          </label>
                          <button
                            type="button"
                            onClick={() => removeMember(idx)}
                            className="text-slate-500 hover:text-rose-400"
                            title="Remove member"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            placeholder="Member Name"
                            value={member.name}
                            onChange={(e) =>
                              updateMember(idx, 'name', e.target.value)
                            }
                            className={inputCls}
                          />
                          <input
                            type="text"
                            placeholder="Role (e.g., Frontend, ML, Pitch)"
                            value={member.role}
                            onChange={(e) =>
                              updateMember(idx, 'role', e.target.value)
                            }
                            className={inputCls}
                          />
                          <input
                            type="text"
                            placeholder="Email / Phone / Discord"
                            value={member.contact}
                            onChange={(e) =>
                              updateMember(idx, 'contact', e.target.value)
                            }
                            className={inputCls}
                          />
                          <input
                            type="text"
                            placeholder="GitHub / LinkedIn handle"
                            value={member.github}
                            onChange={(e) =>
                              updateMember(idx, 'github', e.target.value)
                            }
                            className={inputCls}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: PPT & DECK */}
            {activeTab === 'ppt' && (
              <div className="space-y-5">
                <div>
                  <label className={labelCls}>
                    Upload PPT / PDF Pitch Deck (Stored locally on disk)
                  </label>

                  {/* Existing uploaded file */}
                  {form.pptFile && !removeExistingPpt && !pendingPptFile && (
                    <div className="mb-3 flex items-center justify-between rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-3.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="h-5 w-5 text-indigo-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-100">
                            {form.pptFile.originalName}
                          </p>
                          <p className="text-xs text-slate-400">
                            {formatBytes(form.pptFile.size)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setRemoveExistingPpt(true)}
                        className="rounded-lg px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/15"
                      >
                        Remove
                      </button>
                    </div>
                  )}

                  {/* Newly selected file */}
                  {pendingPptFile && (
                    <div className="mb-3 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <Check className="h-5 w-5 text-emerald-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-100">
                            {pendingPptFile.name}
                          </p>
                          <p className="text-xs text-emerald-300">
                            Ready to upload ({formatBytes(pendingPptFile.size)})
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPendingPptFile(null)}
                        className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-700 bg-slate-950/50 p-6 text-center transition-colors hover:border-indigo-500/60 hover:bg-slate-950">
                    <Upload className="h-7 w-7 text-indigo-400 mb-2" />
                    <span className="text-sm font-medium text-slate-200">
                      Click to choose your PPT, PPTX, or PDF file
                    </span>
                    <span className="mt-1 text-xs text-slate-500">
                      Up to 50 MB — saved safely in your local data/uploads folder
                    </span>
                    <input
                      type="file"
                      accept=".ppt,.pptx,.pdf,.key,.odp,.doc,.docx"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setPendingPptFile(file);
                          setRemoveExistingPpt(false);
                        }
                      }}
                    />
                  </label>
                </div>

                <div>
                  <label className={labelCls}>
                    Online Slides Link (Google Slides / Canva / Figma Pitch)
                  </label>
                  <input
                    type="url"
                    placeholder="https://docs.google.com/presentation/..."
                    value={form.pptLink}
                    onChange={(e) => updateField('pptLink', e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>PPT / Round Notes</label>
                  <textarea
                    rows={3}
                    placeholder="e.g., Submitted v2 deck for Round 1 Idea Screening..."
                    value={form.pptNotes}
                    onChange={(e) => updateField('pptNotes', e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
            )}

            {/* TAB 5: NOTES */}
            {activeTab === 'notes' && (
              <div>
                <label className={labelCls}>General Notes, Login Reminders & Judge Feedback</label>
                <textarea
                  rows={8}
                  placeholder="Anything else you don't want to forget about this hackathon..."
                  value={form.notes}
                  onChange={(e) => updateField('notes', e.target.value)}
                  className={inputCls}
                />
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 border-t border-slate-800 bg-slate-950/60 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Save Changes' : 'Save Hackathon'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
