const AI_GATEWAY_URL = 'https://ai-gateway.vercel.sh/v1/chat/completions';
const DEFAULT_MODEL = 'google/gemini-2.5-flash';
const ALLOWED_STATUSES = new Set([
  'wishlist',
  'applied',
  'in_progress',
  'submitted',
  'shortlisted',
  'won',
  'not_selected',
]);
const ALLOWED_MODES = new Set(['Online', 'In-Person', 'Hybrid']);

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function verifySupabaseUser(authHeader) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const supabaseUrl =
    process.env.VITE_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Supabase environment variables are missing on the server.');
  }

  const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: supabaseKey,
    },
  });

  if (!res.ok) return null;
  return res.json();
}

function normalizeDate(value) {
  if (!value || typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toISOString().slice(0, 10);
}

function sanitizeString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function sanitizeHackathon(raw, today) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const statusRaw = sanitizeString(src.status).toLowerCase();
  const modeRaw = sanitizeString(src.mode);
  let mode = 'Online';
  if (ALLOWED_MODES.has(modeRaw)) {
    mode = modeRaw;
  } else if (/hybrid/i.test(modeRaw)) {
    mode = 'Hybrid';
  } else if (/offline|in[-\s]?person|onsite|campus|venue/i.test(modeRaw)) {
    mode = 'In-Person';
  }

  const projectRaw = src.project && typeof src.project === 'object' ? src.project : {};
  const teamRaw = src.team && typeof src.team === 'object' ? src.team : {};
  const membersRaw = Array.isArray(teamRaw.members) ? teamRaw.members : [];
  const members = membersRaw
    .filter((m) => m && typeof m === 'object' && sanitizeString(m.name))
    .map((m, idx) => ({
      name: sanitizeString(m.name),
      role: sanitizeString(m.role) || (idx === 0 && m.isLead ? 'Team Lead' : ''),
      contact: sanitizeString(m.contact),
      github: sanitizeString(m.github),
      isLead: Boolean(m.isLead),
    }));

  const techStack = Array.isArray(projectRaw.techStack)
    ? projectRaw.techStack.map((t) => sanitizeString(t)).filter(Boolean).slice(0, 20)
    : [];

  return {
    name: sanitizeString(src.name),
    platform: sanitizeString(src.platform),
    organizer: sanitizeString(src.organizer),
    status: ALLOWED_STATUSES.has(statusRaw) ? statusRaw : 'wishlist',
    mode,
    location: sanitizeString(src.location),
    theme: sanitizeString(src.theme),
    prizePool: sanitizeString(src.prizePool),
    result: sanitizeString(src.result),
    appliedDate: normalizeDate(src.appliedDate) || today,
    deadlineDate: normalizeDate(src.deadlineDate),
    eventDate: normalizeDate(src.eventDate),
    hackathonUrl: sanitizeString(src.hackathonUrl),
    discordUrl: sanitizeString(src.discordUrl),
    project: {
      name: sanitizeString(projectRaw.name),
      tagline: sanitizeString(projectRaw.tagline),
      description: sanitizeString(projectRaw.description),
      techStack,
      githubUrl: sanitizeString(projectRaw.githubUrl),
      demoUrl: sanitizeString(projectRaw.demoUrl),
      videoUrl: sanitizeString(projectRaw.videoUrl),
      submissionUrl: sanitizeString(projectRaw.submissionUrl),
    },
    team: {
      name: sanitizeString(teamRaw.name),
      inviteCode: sanitizeString(teamRaw.inviteCode),
      members:
        members.length > 0
          ? members
          : [{ name: '', role: 'Team Lead', contact: '', github: '', isLead: true }],
    },
    pptLink: sanitizeString(src.pptLink),
    pptNotes: sanitizeString(src.pptNotes),
    pptFile: null,
    notes: sanitizeString(src.notes),
  };
}

function extractJsonObject(text) {
  if (!text) return null;
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced) {
      return JSON.parse(fenced[1].trim());
    }
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error('Could not parse AI response as JSON.');
  }
}

export async function POST(request) {
  try {
    // 1. Authenticate user via Supabase JWT
    const user = await verifySupabaseUser(request.headers.get('authorization'));
    if (!user) {
      return jsonResponse({ error: 'Please sign in to use the AI Agent.' }, 401);
    }

    // 2. Parse request body
    const body = await request.json().catch(() => null);
    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    const imageDataUrl =
      typeof body?.imageDataUrl === 'string' ? body.imageDataUrl.trim() : '';

    if (!text && !imageDataUrl) {
      return jsonResponse(
        { error: 'Please upload a hackathon poster image or paste hackathon details.' },
        400
      );
    }

    if (imageDataUrl && !/^data:image\/(png|jpe?g|webp|gif);base64,/.test(imageDataUrl)) {
      return jsonResponse(
        { error: 'Unsupported image format. Please use PNG, JPG, or WEBP.' },
        400
      );
    }

    if (imageDataUrl.length > 4_000_000) {
      return jsonResponse(
        { error: 'Image is too large. Please upload a smaller poster image.' },
        413
      );
    }

    // 3. Authenticate to Vercel AI Gateway (OIDC token on Vercel, or AI_GATEWAY_API_KEY)
    const gatewayToken = process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN;
    if (!gatewayToken) {
      return jsonResponse(
        {
          error:
            'AI Gateway credentials are not configured. Redeploy on Vercel or set AI_GATEWAY_API_KEY.',
        },
        503
      );
    }

    const today = new Date().toISOString().slice(0, 10);
    const model = process.env.AI_GATEWAY_MODEL || DEFAULT_MODEL;

    const systemPrompt = `You are the Hexo Elite Hack Vault AI Agent. Extract structured hackathon details from posters, flyers, announcements, screenshots, or pasted text.
Today's date is ${today}.

Return ONLY valid JSON with this exact schema (use "" for unknown strings, [] for unknown arrays):
{
  "summary": "Short 1-sentence confirmation of what you extracted",
  "missingFields": ["list of useful fields not found, e.g. submission deadline, team members, registration link"],
  "hackathon": {
    "name": "Official hackathon name",
    "platform": "Devfolio | Unstop | Devpost | MLH | ETHGlobal | HackerEarth | Lablab.ai | College / University | Company / Direct | or exact platform mentioned",
    "organizer": "Organizer, college, or company name",
    "status": "wishlist | applied | in_progress | submitted | shortlisted | won | not_selected (default to wishlist for upcoming posters unless the text says applied/submitted/won)",
    "mode": "Online | In-Person | Hybrid",
    "location": "City/venue if mentioned",
    "theme": "Tracks or themes joined with commas",
    "prizePool": "Prize pool amount if shown, e.g. ₹1,00,000 or $10,000",
    "result": "Award/placement if mentioned",
    "appliedDate": "YYYY-MM-DD if explicitly mentioned, else ${today}",
    "deadlineDate": "YYYY-MM-DD registration or submission deadline (use current/next plausible year based on ${today})",
    "eventDate": "YYYY-MM-DD hackathon start/pitch date if mentioned",
    "hackathonUrl": "Full URL starting with https:// if shown",
    "discordUrl": "Discord/WhatsApp/Slack invite URL if shown",
    "project": {
      "name": "Project name if user mentions what they built/submitted",
      "tagline": "Short project tagline if mentioned",
      "description": "Project description if mentioned",
      "techStack": ["Tech1", "Tech2"],
      "githubUrl": "GitHub repo URL if shown",
      "demoUrl": "Live demo URL if shown",
      "videoUrl": "Demo video URL if shown",
      "submissionUrl": "Submission page URL if shown"
    },
    "team": {
      "name": "Team name if mentioned",
      "inviteCode": "Team code/invite code if mentioned",
      "members": [
        { "name": "Full name", "role": "Role", "contact": "Email/phone/handle", "github": "GitHub handle", "isLead": true }
      ]
    },
    "pptLink": "Online slides/Canva/Figma URL if shown",
    "pptNotes": "Any PPT or round submission notes",
    "notes": "Extra useful details from the poster (team size limits, eligibility, perks, entry fee, schedule highlights, contact info, QR/registration code)"
  }
}

Rules:
- Read ALL text carefully from posters including small print, headers, dates, prize amounts, venue, organizer logos, URLs, and contact info.
- Keep prizePool, team size, entry fee, eligibility, and perks clearly written in prizePool/notes so nothing important from the poster is lost.
- Do NOT invent fake URLs, emails, or names.`;

    const userContent = [];
    if (text) {
      userContent.push({ type: 'text', text: `Extract hackathon details from this text:\n\n${text}` });
    } else {
      userContent.push({
        type: 'text',
        text: 'Extract all hackathon details from this poster image.',
      });
    }
    if (imageDataUrl) {
      userContent.push({
        type: 'image_url',
        image_url: { url: imageDataUrl },
      });
    }

    const aiRes = await fetch(AI_GATEWAY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${gatewayToken}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent },
        ],
      }),
    });

    if (!aiRes.ok) {
      const errBody = await aiRes.json().catch(() => ({}));
      const errMsg = errBody?.error?.message || errBody?.message || aiRes.statusText;
      console.error('AI Gateway error:', aiRes.status, errBody?.error?.type || errMsg);

      if (aiRes.status === 402 || aiRes.status === 403) {
        return jsonResponse(
          {
            error:
              errMsg ||
              'Vercel AI Gateway requires credits or payment verification on your team.',
            code: errBody?.error?.type || 'gateway_billing',
          },
          aiRes.status
        );
      }
      if (aiRes.status === 429) {
        return jsonResponse(
          { error: 'Too many AI requests right now. Please wait a moment and try again.' },
          429
        );
      }
      return jsonResponse({ error: `AI extraction failed: ${errMsg}` }, 502);
    }

    const aiData = await aiRes.json();
    const content = aiData?.choices?.[0]?.message?.content;
    const parsed = extractJsonObject(content);

    const hackathon = sanitizeHackathon(parsed?.hackathon || parsed, today);
    const summary =
      sanitizeString(parsed?.summary) ||
      (hackathon.name ? `Extracted "${hackathon.name}".` : 'Extracted hackathon details.');
    const missingFields = Array.isArray(parsed?.missingFields)
      ? parsed.missingFields.map((f) => sanitizeString(f)).filter(Boolean).slice(0, 8)
      : [];

    return jsonResponse({
      hackathon,
      summary,
      missingFields,
      model: aiData?.model || model,
    });
  } catch (err) {
    console.error('extract-hackathon error:', err);
    return jsonResponse({ error: err.message || 'Unexpected error extracting hackathon.' }, 500);
  }
}
