import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Trophy,
  Clock,
  CheckCircle2,
  Layers,
  LayoutGrid,
  List,
  Download,
  Upload,
  Presentation,
  Users,
  ExternalLink,
  LogOut,
  Loader2,
  Database,
  HardDrive,
  Sparkles,
} from 'lucide-react';
import {
  BACKEND_MODE,
  fetchCurrentUser,
  logoutUser,
  fetchHackathons,
  createHackathon,
  updateHackathon,
  deleteHackathon,
  uploadPptFile,
  deletePptFile,
  exportBackup,
  importBackup,
  resolvePptUrl,
} from './api';
import { STATUS_OPTIONS, MODE_OPTIONS, getStatusMeta, getDeadlineBadge } from './constants';
import AuthPage from './components/AuthPage';
import HackathonCard from './components/HackathonCard';
import HackathonFormModal from './components/HackathonFormModal';
import HackathonDetailModal from './components/HackathonDetailModal';
import AIAgentModal from './components/AIAgentModal';

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [hackathons, setHackathons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modeFilter, setModeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('updated');
  const [viewMode, setViewMode] = useState('grid');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [editingHackathon, setEditingHackathon] = useState(null);
  const [selectedHackathon, setSelectedHackathon] = useState(null);
  const [toast, setToast] = useState(null);

  const importInputRef = useRef(null);

  const showToast = (message, tone = 'success') => {
    setToast({ message, tone });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await fetchHackathons();
      setHackathons(data);
    } catch (err) {
      if (err.status === 401) {
        setUser(null);
        setHackathons([]);
        return;
      }
      showToast(err.message || 'Failed to load hackathons', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const currentUser = await fetchCurrentUser();
        setUser(currentUser);
      } catch {
        setUser(null);
      } finally {
        setAuthChecking(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (user) {
      loadData();
    } else {
      setHackathons([]);
      setSelectedHackathon(null);
      setEditingHackathon(null);
      setFormModalOpen(false);
    }
  }, [user]);

  const handleLogout = async () => {
    try {
      await logoutUser();
    } finally {
      setUser(null);
      setHackathons([]);
      setAiModalOpen(false);
      showToast('Signed out');
    }
  };

  const handleAIQuickAdd = async (extractedHackathon) => {
    const saved = await createHackathon(extractedHackathon);
    setHackathons((prev) => [saved, ...prev]);
    setAiModalOpen(false);
    showToast(`Added "${saved.name}" with AI!`);
  };

  const handleSave = async (formData, pendingPptFile, removeExistingPpt) => {
    let saved;
    if (formData.id) {
      saved = await updateHackathon(formData.id, formData);
    } else {
      saved = await createHackathon(formData);
    }

    if (removeExistingPpt && saved.pptFile && !pendingPptFile) {
      saved = await deletePptFile(saved.id);
    }

    if (pendingPptFile) {
      saved = await uploadPptFile(saved.id, pendingPptFile);
    }

    setHackathons((prev) => {
      const exists = prev.some((h) => h.id === saved.id);
      if (exists) {
        return prev.map((h) => (h.id === saved.id ? saved : h));
      }
      return [saved, ...prev];
    });

    if (selectedHackathon?.id === saved.id) {
      setSelectedHackathon(saved);
    }

    setFormModalOpen(false);
    setEditingHackathon(null);
    showToast(formData.id ? 'Hackathon updated!' : 'Hackathon saved!');
  };

  const handleDelete = async (id) => {
    try {
      await deleteHackathon(id);
      setHackathons((prev) => prev.filter((h) => h.id !== id));
      setSelectedHackathon(null);
      showToast('Hackathon deleted');
    } catch (err) {
      showToast(err.message || 'Delete failed', 'error');
    }
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await importBackup(parsed);
      await loadData();
      showToast(`Imported ${res.imported} hackathon(s)`);
    } catch (err) {
      showToast(err.message || 'Invalid backup JSON file', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const stats = useMemo(() => {
    const total = hackathons.length;
    const active = hackathons.filter((h) =>
      ['wishlist', 'applied', 'in_progress'].includes(h.status)
    ).length;
    const submitted = hackathons.filter((h) => h.status === 'submitted').length;
    const winsOrShortlisted = hackathons.filter((h) =>
      ['shortlisted', 'won'].includes(h.status)
    ).length;
    return { total, active, submitted, winsOrShortlisted };
  }, [hackathons]);

  const filteredHackathons = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = hackathons.filter((h) => {
      if (statusFilter !== 'all' && h.status !== statusFilter) return false;
      if (modeFilter !== 'all' && h.mode !== modeFilter) return false;
      if (!q) return true;

      const haystack = [
        h.name,
        h.platform,
        h.organizer,
        h.theme,
        h.location,
        h.result,
        h.project?.name,
        h.project?.tagline,
        ...(h.project?.techStack || []),
        h.team?.name,
        ...(h.team?.members?.map((m) => `${m.name} ${m.role} ${m.contact}`) || []),
        h.pptFile?.originalName,
        h.notes,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'deadline') {
        if (!a.deadlineDate && !b.deadlineDate) return 0;
        if (!a.deadlineDate) return 1;
        if (!b.deadlineDate) return -1;
        return a.deadlineDate.localeCompare(b.deadlineDate);
      }
      if (sortBy === 'applied') {
        return (b.appliedDate || '').localeCompare(a.appliedDate || '');
      }
      return (b.updatedAt || '').localeCompare(a.updatedAt || '');
    });
  }, [hackathons, search, statusFilter, modeFilter, sortBy]);

  if (authChecking) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-3 text-slate-400">
        <img
          src="/hexo-elite-logo.jpg"
          alt="Hexo Elite Hack Vault"
          className="h-12 w-12 rounded-xl border border-slate-800 bg-black object-cover"
        />
        <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
        <p className="text-sm">Loading Hexo Elite Hack Vault...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthPage onAuthenticated={(loggedInUser) => setUser(loggedInUser)} />;
  }

  const userInitial = (user.name || user.email || '?').trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl border border-slate-700/80 bg-black shadow-lg shadow-black/40 shrink-0">
              <img
                src="/hexo-elite-logo.jpg"
                alt="Hexo Elite Logo"
                className="h-full w-full object-contain scale-110"
              />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-100">
                Hexo Elite Hack Vault
              </h1>
              <p className="text-xs text-slate-400 flex items-center gap-2">
                <span>Hackathons, Projects, Teams & PPTs</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                    BACKEND_MODE === 'supabase'
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                  }`}
                  title={
                    BACKEND_MODE === 'supabase'
                      ? 'Connected to Supabase Postgres & Storage'
                      : 'Using local server storage — see SETUP.md to connect Supabase'
                  }
                >
                  {BACKEND_MODE === 'supabase' ? (
                    <>
                      <Database className="h-2.5 w-2.5" />
                      Supabase DB
                    </>
                  ) : (
                    <>
                      <HardDrive className="h-2.5 w-2.5" />
                      Local Mode
                    </>
                  )}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => exportBackup(hackathons)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
              title="Download JSON backup"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Backup</span>
            </button>

            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
              title="Restore from JSON backup"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Import</span>
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleImportFile}
            />

            <button
              type="button"
              onClick={() => setAiModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3.5 py-2 text-sm font-medium text-indigo-200 hover:bg-indigo-500/25 transition-colors"
              title="Extract hackathon from a poster or text"
            >
              <Sparkles className="h-4 w-4" />
              <span className="hidden sm:inline">AI Add</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingHackathon(null);
                setFormModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Add Hackathon</span>
              <span className="sm:hidden">Add</span>
            </button>

            <div className="hidden sm:flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/90 pl-2 pr-1.5 py-1">
              <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-500/20 text-xs font-semibold text-indigo-300">
                {userInitial}
              </div>
              <span className="max-w-[120px] truncate text-xs text-slate-200" title={user.email}>
                {user.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              className="sm:hidden inline-flex items-center justify-center rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-300 hover:text-rose-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
        {/* Stats Bar */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-4">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium">Total Hackathons</span>
              <Layers className="h-4 w-4 text-indigo-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-100">{stats.total}</p>
          </div>
          <div className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-4">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium">Active / Applied</span>
              <Clock className="h-4 w-4 text-sky-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-100">{stats.active}</p>
          </div>
          <div className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-4">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium">Submitted</span>
              <CheckCircle2 className="h-4 w-4 text-indigo-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-100">{stats.submitted}</p>
          </div>
          <div className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-4">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium">Shortlisted / Won</span>
              <Trophy className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-100">
              {stats.winsOrShortlisted}
            </p>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search hackathons, projects, teammates, tech stack, or PPT name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-900/80 py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2.5 text-xs font-medium text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>

            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className="rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2.5 text-xs font-medium text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">All Modes</option>
              {MODE_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2.5 text-xs font-medium text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              <option value="updated">Sort: Recently Updated</option>
              <option value="deadline">Sort: Deadline Soonest</option>
              <option value="applied">Sort: Applied Date</option>
            </select>

            <div className="flex rounded-xl border border-slate-800 bg-slate-900/80 p-1">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`rounded-lg p-1.5 ${
                  viewMode === 'grid'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Grid view"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`rounded-lg p-1.5 ${
                  viewMode === 'table'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Table view"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="py-20 text-center text-sm text-slate-400">
            Loading your hackathons...
          </div>
        ) : filteredHackathons.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/30 py-16 px-6 text-center">
            <Trophy className="mx-auto h-10 w-10 text-indigo-400/70 mb-3" />
            <h3 className="text-base font-semibold text-slate-200">
              {hackathons.length === 0
                ? 'No hackathons tracked yet'
                : 'No hackathons match your search'}
            </h3>
            <p className="mt-1 text-sm text-slate-400 max-w-md mx-auto">
              {hackathons.length === 0
                ? 'Add your first hackathon to keep track of your project, team members, deadlines, and uploaded PPTs in one place.'
                : 'Try clearing your search query or changing the status filter.'}
            </p>
            {hackathons.length === 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setAiModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-4 py-2.5 text-sm font-medium text-indigo-200 hover:bg-indigo-500/25"
                >
                  <Sparkles className="h-4 w-4" />
                  Add from Poster (AI)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingHackathon(null);
                    setFormModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500"
                >
                  <Plus className="h-4 w-4" />
                  Add Manually
                </button>
              </div>
            )}
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredHackathons.map((h) => (
              <HackathonCard
                key={h.id}
                hackathon={h}
                onSelect={(item) => setSelectedHackathon(item)}
              />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Hackathon</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Project</th>
                  <th className="px-4 py-3 font-medium">Team</th>
                  <th className="px-4 py-3 font-medium">PPT</th>
                  <th className="px-4 py-3 font-medium">Deadline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredHackathons.map((h) => {
                  const statusMeta = getStatusMeta(h.status);
                  const deadlineBadge = getDeadlineBadge(h.deadlineDate, h.status);
                  const members = h.team?.members?.filter((m) => m.name?.trim()) || [];
                  return (
                    <tr
                      key={h.id}
                      onClick={() => setSelectedHackathon(h)}
                      className="hover:bg-slate-800/40 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-slate-100">{h.name}</div>
                        <div className="text-xs text-slate-400">
                          {[h.platform, h.mode].filter(Boolean).join(' • ')}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusMeta.color}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        {h.project?.name ? (
                          <div className="text-slate-200">{h.project.name}</div>
                        ) : (
                          <span className="text-xs text-slate-500">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-300">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-slate-500" />
                          {h.team?.name || (members.length > 0 ? `${members.length} members` : 'Solo')}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        {h.pptFile ? (
                          <button
                            type="button"
                            onClick={async (e) => {
                              e.stopPropagation();
                              try {
                                const url = await resolvePptUrl(h.pptFile, true);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = h.pptFile.originalName || 'deck';
                                a.target = '_blank';
                                a.rel = 'noreferrer';
                                a.click();
                              } catch (err) {
                                showToast(err.message || 'Download failed', 'error');
                              }
                            }}
                            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-300 hover:underline"
                          >
                            <Presentation className="h-3.5 w-3.5" />
                            Download
                          </button>
                        ) : h.pptLink ? (
                          <a
                            href={h.pptLink}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-300 hover:underline"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Slides
                          </a>
                        ) : (
                          <span className="text-xs text-slate-500">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-300">
                        <div className="flex items-center gap-2">
                          <span>{h.deadlineDate || '—'}</span>
                          {deadlineBadge && (
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] ${deadlineBadge.tone}`}
                            >
                              {deadlineBadge.text}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* Modals */}
      {aiModalOpen && (
        <AIAgentModal
          onClose={() => setAiModalOpen(false)}
          onQuickAdd={handleAIQuickAdd}
          onReviewInForm={(extracted) => {
            setAiModalOpen(false);
            setEditingHackathon(extracted);
            setFormModalOpen(true);
          }}
        />
      )}

      {formModalOpen && (
        <HackathonFormModal
          initialData={editingHackathon}
          onClose={() => {
            setFormModalOpen(false);
            setEditingHackathon(null);
          }}
          onSave={handleSave}
        />
      )}

      {selectedHackathon && (
        <HackathonDetailModal
          hackathon={selectedHackathon}
          onClose={() => setSelectedHackathon(null)}
          onEdit={(item) => {
            setEditingHackathon(item);
            setFormModalOpen(true);
          }}
          onDelete={handleDelete}
        />
      )}

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 rounded-xl border px-4 py-2.5 text-sm font-medium shadow-xl ${
            toast.tone === 'error'
              ? 'border-rose-500/40 bg-rose-950/90 text-rose-200'
              : 'border-emerald-500/40 bg-emerald-950/90 text-emerald-200'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
