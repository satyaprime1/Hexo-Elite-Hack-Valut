export const STATUS_OPTIONS = [
  { value: 'wishlist', label: 'Wishlist', color: 'bg-slate-700/70 text-slate-200 border-slate-600' },
  { value: 'applied', label: 'Applied', color: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  { value: 'in_progress', label: 'In Progress', color: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  { value: 'submitted', label: 'Submitted', color: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30' },
  { value: 'shortlisted', label: 'Shortlisted', color: 'bg-purple-500/15 text-purple-300 border-purple-500/30' },
  { value: 'won', label: 'Won / Prize', color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  { value: 'not_selected', label: 'Not Selected', color: 'bg-rose-500/15 text-rose-300 border-rose-500/30' },
];

export const MODE_OPTIONS = ['Online', 'In-Person', 'Hybrid'];

export const PLATFORM_SUGGESTIONS = [
  'Devfolio',
  'Unstop',
  'Devpost',
  'MLH',
  'ETHGlobal',
  'HackerEarth',
  'Lablab.ai',
  'College / University',
  'Company / Direct',
];

export function getStatusMeta(status) {
  return STATUS_OPTIONS.find((s) => s.value === status) || STATUS_OPTIONS[0];
}

export function createEmptyHackathon() {
  return {
    name: '',
    platform: '',
    organizer: '',
    status: 'applied',
    mode: 'Online',
    location: '',
    theme: '',
    prizePool: '',
    result: '',
    appliedDate: new Date().toISOString().slice(0, 10),
    deadlineDate: '',
    eventDate: '',
    hackathonUrl: '',
    discordUrl: '',
    project: {
      name: '',
      tagline: '',
      description: '',
      techStack: [],
      githubUrl: '',
      demoUrl: '',
      videoUrl: '',
      submissionUrl: '',
    },
    team: {
      name: '',
      inviteCode: '',
      members: [
        { name: '', role: 'Team Lead', contact: '', github: '', isLead: true },
      ],
    },
    pptLink: '',
    pptNotes: '',
    pptFile: null,
    notes: '',
  };
}

export function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function getDeadlineBadge(dateStr, status) {
  if (!dateStr) return null;
  if (['submitted', 'won', 'not_selected'].includes(status)) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr + 'T00:00:00');
  const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return { text: `${Math.abs(diffDays)}d overdue`, tone: 'text-rose-300 bg-rose-500/15 border-rose-500/30' };
  }
  if (diffDays === 0) {
    return { text: 'Due today', tone: 'text-amber-300 bg-amber-500/20 border-amber-500/40' };
  }
  if (diffDays <= 7) {
    return { text: `${diffDays}d left`, tone: 'text-amber-300 bg-amber-500/15 border-amber-500/30' };
  }
  return { text: `${diffDays}d left`, tone: 'text-slate-300 bg-slate-800 border-slate-700' };
}
