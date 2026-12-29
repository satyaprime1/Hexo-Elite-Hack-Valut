const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Load .env locally if present (Node 20.12+ / 24+)
try {
  if (fs.existsSync(path.join(__dirname, '.env'))) {
    process.loadEnvFile(path.join(__dirname, '.env'));
  }
} catch (err) {
  console.warn('Could not load .env:', err.message);
}

const app = express();
const PORT = process.env.PORT || 3001;

const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'hackathons.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');
const DIST_DIR = path.join(__dirname, 'dist');

const SESSION_COOKIE = 'hackvault_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

// Ensure data directories and JSON stores exist
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
for (const file of [DB_FILE, USERS_FILE, SESSIONS_FILE]) {
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, JSON.stringify([], null, 2), 'utf8');
  }
}

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));

// --- JSON Storage Helpers (atomic writes) ---
function readJson(filePath) {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error(`Error reading ${filePath}:`, err);
    return [];
  }
}

function writeJson(filePath, data) {
  const tmpFile = `${filePath}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, filePath);
}

const readHackathons = () => readJson(DB_FILE);
const writeHackathons = (data) => writeJson(DB_FILE, data);
const readUsers = () => readJson(USERS_FILE);
const writeUsers = (data) => writeJson(USERS_FILE, data);
const readSessions = () => readJson(SESSIONS_FILE);
const writeSessions = (data) => writeJson(SESSIONS_FILE, data);

function removeUploadedFile(filename) {
  if (!filename) return;
  const safeName = path.basename(filename);
  const fullPath = path.join(UPLOADS_DIR, safeName);
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch (err) {
      console.error('Failed to delete file:', fullPath, err);
    }
  }
}

// --- Password & Session Helpers ---
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password, salt, expectedHash) {
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

function parseCookies(cookieHeader) {
  const result = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

function setSessionCookie(res, token) {
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  const secureFlag = process.env.COOKIE_SECURE === 'true' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secureFlag}`
  );
}

function clearSessionCookie(res) {
  const secureFlag = process.env.COOKIE_SECURE === 'true' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`
  );
}

function createSession(userId) {
  const now = Date.now();
  const sessions = readSessions().filter((s) => s.expiresAt > now);
  const token = crypto.randomBytes(32).toString('hex');
  sessions.push({
    token,
    userId,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
  });
  writeSessions(sessions);
  return token;
}

function getSessionFromReq(req) {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;

  const now = Date.now();
  const sessions = readSessions();
  const session = sessions.find((s) => s.token === token && s.expiresAt > now);
  if (!session) return null;

  const user = readUsers().find((u) => u.id === session.userId);
  if (!user) return null;

  return { token, user };
}

function requireAuth(req, res, next) {
  const active = getSessionFromReq(req);
  if (!active) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  req.user = active.user;
  req.sessionToken = active.token;
  next();
}

// Multer setup for PPT / Pitch Deck uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const safeOriginal = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeOriginal}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB
});

// --- Health Check ---
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    users: readUsers().length,
    hackathons: readHackathons().length,
  });
});

// --- Auth Routes ---
app.get('/api/auth/me', (req, res) => {
  const active = getSessionFromReq(req);
  if (!active) {
    return res.status(401).json({ error: 'Not signed in' });
  }
  res.json({ user: sanitizeUser(active.user) });
});

app.post('/api/auth/register', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!name) {
    return res.status(400).json({ error: 'Please enter your name.' });
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const users = readUsers();
  if (users.some((u) => u.email === email)) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const isFirstUser = users.length === 0;
  const { salt, hash } = hashPassword(password);
  const user = {
    id: crypto.randomUUID(),
    name,
    email,
    salt,
    passwordHash: hash,
    createdAt: new Date().toISOString(),
  };

  users.push(user);
  writeUsers(users);

  // Claim any pre-auth legacy hackathons for the first registered user
  if (isFirstUser) {
    const hackathons = readHackathons();
    let changed = false;
    const migrated = hackathons.map((h) => {
      if (!h.userId) {
        changed = true;
        return { ...h, userId: user.id };
      }
      return h;
    });
    if (changed) {
      writeHackathons(migrated);
    }
  }

  const token = createSession(user.id);
  setSessionCookie(res, token);
  res.status(201).json({ user: sanitizeUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const user = readUsers().find((u) => u.email === email);
  if (!user || !verifyPassword(password, user.salt, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = createSession(user.id);
  setSessionCookie(res, token);
  res.json({ user: sanitizeUser(user) });
});

app.post('/api/auth/logout', (req, res) => {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE];
  if (token) {
    const sessions = readSessions().filter((s) => s.token !== token);
    writeSessions(sessions);
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

// --- Protected Hackathon Routes (scoped to logged-in user) ---

app.get('/api/hackathons', requireAuth, (req, res) => {
  const hackathons = readHackathons().filter((h) => h.userId === req.user.id);
  res.json(hackathons);
});

app.post('/api/hackathons', requireAuth, (req, res) => {
  const hackathons = readHackathons();
  const now = new Date().toISOString();
  const newItem = {
    ...req.body,
    id: crypto.randomUUID(),
    userId: req.user.id,
    createdAt: now,
    updatedAt: now,
  };
  hackathons.unshift(newItem);
  writeHackathons(hackathons);
  res.status(201).json(newItem);
});

app.put('/api/hackathons/:id', requireAuth, (req, res) => {
  const { id } = req.params;
  const hackathons = readHackathons();
  const idx = hackathons.findIndex((h) => h.id === id && h.userId === req.user.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Hackathon not found' });
  }
  const updated = {
    ...hackathons[idx],
    ...req.body,
    id,
    userId: req.user.id,
    createdAt: hackathons[idx].createdAt,
    updatedAt: new Date().toISOString(),
  };
  hackathons[idx] = updated;
  writeHackathons(hackathons);
  res.json(updated);
});

app.delete('/api/hackathons/:id', requireAuth, (req, res) => {
  const { id } = req.params;
  const hackathons = readHackathons();
  const target = hackathons.find((h) => h.id === id && h.userId === req.user.id);
  if (!target) {
    return res.status(404).json({ error: 'Hackathon not found' });
  }
  if (target.pptFile?.storedName) {
    removeUploadedFile(target.pptFile.storedName);
  }
  const filtered = hackathons.filter((h) => h.id !== id);
  writeHackathons(filtered);
  res.json({ deleted: true, id });
});

app.post('/api/hackathons/:id/ppt', requireAuth, upload.single('ppt'), (req, res) => {
  const { id } = req.params;
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  const hackathons = readHackathons();
  const idx = hackathons.findIndex((h) => h.id === id && h.userId === req.user.id);
  if (idx === -1) {
    removeUploadedFile(req.file.filename);
    return res.status(404).json({ error: 'Hackathon not found' });
  }

  if (hackathons[idx].pptFile?.storedName) {
    removeUploadedFile(hackathons[idx].pptFile.storedName);
  }

  const pptFile = {
    originalName: req.file.originalname,
    storedName: req.file.filename,
    size: req.file.size,
    mimeType: req.file.mimetype,
    uploadedAt: new Date().toISOString(),
  };

  hackathons[idx] = {
    ...hackathons[idx],
    pptFile,
    updatedAt: new Date().toISOString(),
  };
  writeHackathons(hackathons);
  res.json(hackathons[idx]);
});

app.delete('/api/hackathons/:id/ppt', requireAuth, (req, res) => {
  const { id } = req.params;
  const hackathons = readHackathons();
  const idx = hackathons.findIndex((h) => h.id === id && h.userId === req.user.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Hackathon not found' });
  }
  if (hackathons[idx].pptFile?.storedName) {
    removeUploadedFile(hackathons[idx].pptFile.storedName);
  }
  hackathons[idx] = {
    ...hackathons[idx],
    pptFile: null,
    updatedAt: new Date().toISOString(),
  };
  writeHackathons(hackathons);
  res.json(hackathons[idx]);
});

app.get('/api/uploads/:filename', requireAuth, (req, res) => {
  const safeName = path.basename(req.params.filename);
  const owner = readHackathons().find(
    (h) => h.userId === req.user.id && h.pptFile?.storedName === safeName
  );
  if (!owner) {
    return res.status(404).json({ error: 'File not found' });
  }

  const fullPath = path.join(UPLOADS_DIR, safeName);
  if (!fs.existsSync(fullPath)) {
    return res.status(404).json({ error: 'File not found' });
  }
  if (req.query.download === '1') {
    const originalName = req.query.name ? String(req.query.name) : owner.pptFile.originalName || safeName;
    return res.download(fullPath, originalName);
  }
  res.sendFile(fullPath);
});

app.get('/api/export', requireAuth, (req, res) => {
  const hackathons = readHackathons().filter((h) => h.userId === req.user.id);
  res.setHeader('Content-Disposition', 'attachment; filename="hackathon-tracker-backup.json"');
  res.json(hackathons);
});

app.post('/api/import', requireAuth, (req, res) => {
  const incoming = Array.isArray(req.body) ? req.body : req.body?.hackathons;
  if (!Array.isArray(incoming)) {
    return res.status(400).json({ error: 'Invalid backup format: expected an array' });
  }
  const existing = readHackathons();
  const userIds = new Set(existing.filter((h) => h.userId === req.user.id).map((h) => h.id));
  const allIds = new Set(existing.map((h) => h.id));
  let added = 0;

  for (const item of incoming) {
    if (item && typeof item === 'object' && item.name) {
      if (item.id && userIds.has(item.id)) continue;
      const id = item.id && !allIds.has(item.id) ? item.id : crypto.randomUUID();
      existing.push({ ...item, id, userId: req.user.id });
      userIds.add(id);
      allIds.add(id);
      added++;
    }
  }
  writeHackathons(existing);
  res.json({ imported: added, total: userIds.size });
});

// --- AI Hackathon Extraction (delegates to api/extract-hackathon.mjs) ---
app.post('/api/extract-hackathon', async (req, res) => {
  try {
    const mod = await import('./api/extract-hackathon.mjs');
    const headers = new Headers();
    if (req.headers.authorization) {
      headers.set('authorization', req.headers.authorization);
    }
    headers.set('content-type', 'application/json');
    const webReq = new Request(`http://localhost:${PORT}/api/extract-hackathon`, {
      method: 'POST',
      headers,
      body: JSON.stringify(req.body || {}),
    });
    const webRes = await mod.POST(webReq);
    const data = await webRes.text();
    res.status(webRes.status).type(webRes.headers.get('content-type') || 'application/json').send(data);
  } catch (err) {
    console.error('Local AI route error:', err);
    res.status(500).json({ error: err.message || 'Local AI extraction error' });
  }
});

// Serve built frontend in production
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`HackVault server running at http://localhost:${PORT}`);
});
