import { supabase, isSupabaseConfigured, PPT_BUCKET } from './lib/supabase';

const API_BASE = '/api';
export const BACKEND_MODE = isSupabaseConfigured ? 'supabase' : 'local';

// --- Helpers ---
async function handleResponse(res) {
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    const error = new Error(err.error || 'Request failed');
    error.status = res.status;
    throw error;
  }
  return res.json();
}

function mapSupabaseUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    name: u.user_metadata?.name || u.email?.split('@')[0] || 'User',
    email: u.email,
    createdAt: u.created_at,
  };
}

function rowToHackathon(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name || '',
    platform: row.platform || '',
    organizer: row.organizer || '',
    status: row.status || 'applied',
    mode: row.mode || 'Online',
    location: row.location || '',
    theme: row.theme || '',
    prizePool: row.prize_pool || '',
    result: row.result || '',
    appliedDate: row.applied_date || '',
    deadlineDate: row.deadline_date || '',
    eventDate: row.event_date || '',
    hackathonUrl: row.hackathon_url || '',
    discordUrl: row.discord_url || '',
    project: row.project || {
      name: '',
      tagline: '',
      description: '',
      techStack: [],
      githubUrl: '',
      demoUrl: '',
      videoUrl: '',
      submissionUrl: '',
    },
    team: row.team || { name: '', inviteCode: '', members: [] },
    pptLink: row.ppt_link || '',
    pptNotes: row.ppt_notes || '',
    pptFile: row.ppt_file || null,
    notes: row.notes || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function hackathonToRow(data) {
  return {
    name: data.name || 'Untitled Hackathon',
    platform: data.platform || '',
    organizer: data.organizer || '',
    status: data.status || 'applied',
    mode: data.mode || 'Online',
    location: data.location || '',
    theme: data.theme || '',
    prize_pool: data.prizePool || '',
    result: data.result || '',
    applied_date: data.appliedDate || '',
    deadline_date: data.deadlineDate || '',
    event_date: data.eventDate || '',
    hackathon_url: data.hackathonUrl || '',
    discord_url: data.discordUrl || '',
    project: data.project || {},
    team: data.team || { name: '', inviteCode: '', members: [] },
    ppt_link: data.pptLink || '',
    ppt_notes: data.pptNotes || '',
    notes: data.notes || '',
  };
}

async function getSupabaseUserOrThrow() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) {
    const err = new Error('Authentication required');
    err.status = 401;
    throw err;
  }
  return data.user;
}

// --- Auth API ---
export async function fetchCurrentUser() {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data?.user) return null;
    return mapSupabaseUser(data.user);
  }
  const res = await fetch(`${API_BASE}/auth/me`, { credentials: 'same-origin' });
  if (res.status === 401) return null;
  const data = await handleResponse(res);
  return data.user;
}

export async function registerUser({ name, email, password }) {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    });
    if (error) throw new Error(error.message);
    if (!data.session) {
      throw new Error(
        'Account created! Please check your email to confirm your account, then sign in.'
      );
    }
    return mapSupabaseUser(data.user);
  }
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ name, email, password }),
  });
  const data = await handleResponse(res);
  return data.user;
}

export async function loginUser({ email, password }) {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw new Error(error.message);
    return mapSupabaseUser(data.user);
  }
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ email, password }),
  });
  const data = await handleResponse(res);
  return data.user;
}

export async function logoutUser() {
  if (isSupabaseConfigured) {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
    return { ok: true };
  }
  const res = await fetch(`${API_BASE}/auth/logout`, {
    method: 'POST',
    credentials: 'same-origin',
  });
  return handleResponse(res);
}

// --- Hackathons API ---
export async function fetchHackathons() {
  if (isSupabaseConfigured) {
    await getSupabaseUserOrThrow();
    const { data, error } = await supabase
      .from('hackathons')
      .select('*')
      .order('updated_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map(rowToHackathon);
  }
  const res = await fetch(`${API_BASE}/hackathons`, { credentials: 'same-origin' });
  return handleResponse(res);
}

export async function createHackathon(data) {
  if (isSupabaseConfigured) {
    const user = await getSupabaseUserOrThrow();
    const { data: row, error } = await supabase
      .from('hackathons')
      .insert({ ...hackathonToRow(data), user_id: user.id })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return rowToHackathon(row);
  }
  const res = await fetch(`${API_BASE}/hackathons`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(data),
  });
  return handleResponse(res);
}

export async function updateHackathon(id, data) {
  if (isSupabaseConfigured) {
    await getSupabaseUserOrThrow();
    const { data: row, error } = await supabase
      .from('hackathons')
      .update(hackathonToRow(data))
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return rowToHackathon(row);
  }
  const res = await fetch(`${API_BASE}/hackathons/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(data),
  });
  return handleResponse(res);
}

export async function deleteHackathon(id) {
  if (isSupabaseConfigured) {
    await getSupabaseUserOrThrow();
    const { data: existing } = await supabase
      .from('hackathons')
      .select('ppt_file')
      .eq('id', id)
      .single();
    if (existing?.ppt_file?.storagePath) {
      await supabase.storage.from(PPT_BUCKET).remove([existing.ppt_file.storagePath]);
    }
    const { error } = await supabase.from('hackathons').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { deleted: true, id };
  }
  const res = await fetch(`${API_BASE}/hackathons/${id}`, {
    method: 'DELETE',
    credentials: 'same-origin',
  });
  return handleResponse(res);
}

// --- PPT / Pitch Deck Upload API ---
export async function uploadPptFile(id, file) {
  if (isSupabaseConfigured) {
    const user = await getSupabaseUserOrThrow();

    // Remove previous file if replacing
    const { data: existing } = await supabase
      .from('hackathons')
      .select('ppt_file')
      .eq('id', id)
      .single();
    if (existing?.ppt_file?.storagePath) {
      await supabase.storage.from(PPT_BUCKET).remove([existing.ppt_file.storagePath]);
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${user.id}/${id}/${Date.now()}-${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from(PPT_BUCKET)
      .upload(storagePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type || 'application/octet-stream',
      });
    if (uploadError) throw new Error(uploadError.message);

    const pptFile = {
      originalName: file.name,
      storagePath,
      size: file.size,
      mimeType: file.type || 'application/octet-stream',
      uploadedAt: new Date().toISOString(),
    };

    const { data: row, error } = await supabase
      .from('hackathons')
      .update({ ppt_file: pptFile })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return rowToHackathon(row);
  }

  const formData = new FormData();
  formData.append('ppt', file);
  const res = await fetch(`${API_BASE}/hackathons/${id}/ppt`, {
    method: 'POST',
    credentials: 'same-origin',
    body: formData,
  });
  return handleResponse(res);
}

export async function deletePptFile(id) {
  if (isSupabaseConfigured) {
    await getSupabaseUserOrThrow();
    const { data: existing } = await supabase
      .from('hackathons')
      .select('ppt_file')
      .eq('id', id)
      .single();
    if (existing?.ppt_file?.storagePath) {
      await supabase.storage.from(PPT_BUCKET).remove([existing.ppt_file.storagePath]);
    }
    const { data: row, error } = await supabase
      .from('hackathons')
      .update({ ppt_file: null })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return rowToHackathon(row);
  }
  const res = await fetch(`${API_BASE}/hackathons/${id}/ppt`, {
    method: 'DELETE',
    credentials: 'same-origin',
  });
  return handleResponse(res);
}

export function getPptUrl(pptFile, download = false) {
  if (!pptFile?.storedName) return '#';
  const base = `${API_BASE}/uploads/${encodeURIComponent(pptFile.storedName)}`;
  if (download) {
    return `${base}?download=1&name=${encodeURIComponent(pptFile.originalName)}`;
  }
  return base;
}

export async function resolvePptUrl(pptFile, download = false) {
  if (!pptFile) return '#';
  if (isSupabaseConfigured && pptFile.storagePath) {
    const options = download ? { download: pptFile.originalName || true } : undefined;
    const { data, error } = await supabase.storage
      .from(PPT_BUCKET)
      .createSignedUrl(pptFile.storagePath, 3600, options);
    if (error) throw new Error(error.message);
    return data.signedUrl;
  }
  return getPptUrl(pptFile, download);
}

// --- Backup & Import ---
export function exportBackup(hackathons) {
  if (isSupabaseConfigured) {
    const blob = new Blob([JSON.stringify(hackathons, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hackathon-tracker-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    return;
  }
  window.location.href = `${API_BASE}/export`;
}

export async function importBackup(items) {
  if (isSupabaseConfigured) {
    const user = await getSupabaseUserOrThrow();
    const list = Array.isArray(items) ? items : items?.hackathons;
    if (!Array.isArray(list)) {
      throw new Error('Invalid backup format: expected an array');
    }
    const rows = list
      .filter((item) => item && typeof item === 'object' && item.name)
      .map((item) => ({
        ...hackathonToRow(item),
        user_id: user.id,
      }));
    if (rows.length === 0) return { imported: 0, total: 0 };
    const { error } = await supabase.from('hackathons').insert(rows);
    if (error) throw new Error(error.message);
    return { imported: rows.length };
  }
  const res = await fetch(`${API_BASE}/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(items),
  });
  return handleResponse(res);
}

// --- AI Agent Extraction API ---
export async function extractHackathonWithAI({ text, imageDataUrl }) {
  const headers = { 'Content-Type': 'application/json' };
  if (isSupabaseConfigured) {
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    if (!token) {
      const err = new Error('Please sign in to use the AI Agent.');
      err.status = 401;
      throw err;
    }
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}/extract-hackathon`, {
    method: 'POST',
    headers,
    credentials: 'same-origin',
    body: JSON.stringify({ text, imageDataUrl }),
  });
  return handleResponse(res);
}
