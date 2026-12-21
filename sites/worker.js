// Sites deployment entry point for the Login & Signup app.
// Serves the built frontend from env.ASSETS and handles /api/health and
// /api/profile with the same behavior as the Express backend.

const SUPABASE_URL = 'https://osstdmudulonrlrnypjq.supabase.co';
// Public (anon) key. It is safe to ship to browsers and RLS still applies.
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9zc3RkbXVkdWxvbnJscm55cGpxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4NjM1MjAsImV4cCI6MjExMzQzOTUyMH0.cn8wzWyauyJ2dtvKUNVWJYx3T8sdLCsp6Pv7lnMhx7w';

const PROFILE_COLUMNS = 'id,full_name,email,created_at';

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function fallbackProfile(user) {
  const metadata = user.user_metadata || {};
  const email = user.email || '';
  const fullName = (metadata.full_name || '').trim() || email.split('@')[0] || '';
  return { id: user.id, full_name: fullName, email };
}

async function handleProfile(request) {
  const header = request.headers.get('Authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return json({ error: 'Missing or invalid Authorization header.' }, 401);
  }

  const token = match[1].trim();

  // Verify the access token with Supabase Auth and get the matching user.
  const userResponse = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` },
  });

  if (!userResponse.ok) {
    return json({ error: 'Your session is invalid or has expired. Please log in again.' }, 401);
  }

  const user = await userResponse.json();
  if (!user || !user.id) {
    return json({ error: 'Your session is invalid or has expired. Please log in again.' }, 401);
  }

  // Act as the signed-in user so Row Level Security applies.
  const authHeaders = {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${token}`,
    Accept: 'application/json',
  };

  const query = await fetch(
    `${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=${encodeURIComponent(PROFILE_COLUMNS)}`,
    { headers: authHeaders }
  );

  if (!query.ok) {
    throw new Error(`Profile query failed with status ${query.status}`);
  }

  const rows = await query.json();
  if (Array.isArray(rows) && rows[0]) {
    return json({ profile: rows[0] });
  }

  // Self-heal: if the signup trigger did not create the row yet, create it now.
  // The RLS insert policy only allows the user's own id.
  const insert = await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
    method: 'POST',
    headers: { ...authHeaders, 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: JSON.stringify(fallbackProfile(user)),
  });

  if (!insert.ok) {
    return json({ error: 'Profile not found for this account.' }, 404);
  }

  const created = await insert.json();
  const profile = Array.isArray(created) ? created[0] : created;

  if (!profile) {
    return json({ error: 'Profile not found for this account.' }, 404);
  }

  return json({ profile });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return json({ error: 'Method not allowed.' }, 405);
      }
      return json({
        status: 'ok',
        service: 'auth-app-backend',
        timestamp: new Date().toISOString(),
      });
    }

    if (url.pathname === '/api/profile') {
      if (request.method !== 'GET') {
        return json({ error: 'Method not allowed.' }, 405);
      }
      try {
        return await handleProfile(request);
      } catch (err) {
        console.error('[api/profile]', err);
        return json({ error: 'Internal server error.' }, 500);
      }
    }

    if (url.pathname.startsWith('/api/')) {
      return json({ error: 'API route not found.' }, 404);
    }

    return env.ASSETS.fetch(request);
  },
};
