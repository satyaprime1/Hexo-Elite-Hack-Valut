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


// --- Round-aware submission capture ---
const SUBMISSION_BUCKET = 'hackathon-submissions';

function mapRound(row) {
  return { id: row.id, hackathonId: row.hackathon_id, name: row.name, roundNumber: row.round_number, deadlineAt: row.deadline_at, createdAt: row.created_at };
}

function mapSubmission(row) {
  return {
    id: row.id,
    hackathonId: row.hackathon_id,
    roundId: row.round_id,
    round: row.round || null,
    title: row.title,
    submissionType: row.submission_type,
    status: row.status,
    submittedAt: row.submitted_at,
    platformSubmissionId: row.platform_submission_id || '',
    receiptUrl: row.receipt_url || '',
    receiptReference: row.receipt_reference || '',
    sourceUrl: row.source_url || '',
    notes: row.notes || '',
    files: (row.files || []).map((file) => ({
      id: file.id,
      originalName: file.original_name,
      storagePath: file.storage_path,
      mimeType: file.mime_type,
      size: Number(file.size_bytes || 0),
      uploadedAt: file.uploaded_at,
    })),
  };
}

export async function fetchHackathonRounds(hackathonId) {
  if (!isSupabaseConfigured) throw new Error('Submission capture requires the Supabase database connection.');
  await getSupabaseUserOrThrow();
  const { data, error } = await supabase.from('hackathon_rounds').select('*').eq('hackathon_id', hackathonId).order('round_number', { ascending: true }).order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  return (data || []).map(mapRound);
}

export async function createHackathonRound(hackathonId, { name, deadlineAt }) {
  if (!isSupabaseConfigured) throw new Error('Submission capture requires the Supabase database connection.');
  const user = await getSupabaseUserOrThrow();
  const { data, error } = await supabase.from('hackathon_rounds').insert({
    hackathon_id: hackathonId, user_id: user.id, name,
    deadline_at: deadlineAt || null,
  }).select('*').single();
  if (error) throw new Error(error.message);
  return mapRound(data);
}

export async function fetchHackathonSubmissions(hackathonId) {
  if (!isSupabaseConfigured) throw new Error('Submission capture requires the Supabase database connection.');
  await getSupabaseUserOrThrow();
  const { data, error } = await supabase.from('hackathon_submissions')
    .select('*, round:hackathon_rounds(id,name), files:hackathon_submission_files(*)')
    .eq('hackathon_id', hackathonId).order('submitted_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []).map(mapSubmission);
}

export async function createHackathonSubmission(hackathonId, input) {
  if (!isSupabaseConfigured) throw new Error('Submission capture requires the Supabase database connection.');
  const user = await getSupabaseUserOrThrow();
  if (input.file && input.file.size > 50 * 1024 * 1024) throw new Error('Files must be 50 MB or smaller.');

  const { data: row, error } = await supabase.from('hackathon_submissions').insert({
    hackathon_id: hackathonId,
    round_id: input.roundId || null,
    user_id: user.id,
    title: input.title,
    submission_type: input.submissionType || 'other',
    status: input.status || 'submitted',
    receipt_url: input.receiptUrl || '',
    receipt_reference: input.receiptReference || '',
    source_url: input.sourceUrl || '',
    notes: input.notes || '',
    submitted_at: new Date().toISOString(),
  }).select('*').single();
  if (error) throw new Error(error.message);

  if (input.file) {
    const safeName = input.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${user.id}/${hackathonId}/${row.id}/${Date.now()}-${safeName}`;
    const { error: uploadError } = await supabase.storage.from(SUBMISSION_BUCKET).upload(storagePath, input.file, {
      cacheControl: '3600', upsert: false, contentType: input.file.type || 'application/octet-stream',
    });
    if (uploadError) {
      await supabase.from('hackathon_submissions').delete().eq('id', row.id);
      throw new Error(uploadError.message);
    }
    const { error: metadataError } = await supabase.from('hackathon_submission_files').insert({
      submission_id: row.id, hackathon_id: hackathonId, user_id: user.id,
      original_name: input.file.name, storage_path: storagePath,
      mime_type: input.file.type || 'application/octet-stream', size_bytes: input.file.size,
    });
    if (metadataError) {
      await supabase.storage.from(SUBMISSION_BUCKET).remove([storagePath]);
      await supabase.from('hackathon_submissions').delete().eq('id', row.id);
      throw new Error(metadataError.message);
    }
  }

  const { data: complete, error: readError } = await supabase.from('hackathon_submissions')
    .select('*, round:hackathon_rounds(id,name), files:hackathon_submission_files(*)')
    .eq('id', row.id).single();
  if (readError) throw new Error(readError.message);
  return mapSubmission(complete);
}

export async function resolveSubmissionFileUrl(file) {
  if (!isSupabaseConfigured || !file?.storagePath) throw new Error('Stored file is unavailable.');
  await getSupabaseUserOrThrow();
  const { data, error } = await supabase.storage.from(SUBMISSION_BUCKET).createSignedUrl(file.storagePath, 3600, {
    download: file.originalName || true,
  });
  if (error) throw new Error(error.message);
  return data.signedUrl;
}

export async function deleteHackathonSubmission(submissionId) {
  if (!isSupabaseConfigured) throw new Error('Submission capture requires the Supabase database connection.');
  await getSupabaseUserOrThrow();
  const { data: files, error: readError } = await supabase.from('hackathon_submission_files')
    .select('storage_path').eq('submission_id', submissionId);
  if (readError) throw new Error(readError.message);
  if (files?.length) {
    const { error: storageError } = await supabase.storage.from(SUBMISSION_BUCKET).remove(files.map((file) => file.storage_path));
    if (storageError) throw new Error(storageError.message);
  }
  const { error } = await supabase.from('hackathon_submissions').delete().eq('id', submissionId);
  if (error) throw new Error(error.message);
  return { deleted: true };
}
