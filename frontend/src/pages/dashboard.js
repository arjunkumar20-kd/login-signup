import { supabase, API_URL, isSupabaseConfigured } from '../lib/supabase.js';
import { setButtonLoading } from '../lib/ui.js';

const loadingState = document.getElementById('dashboard-loading');
const errorState = document.getElementById('dashboard-error');
const errorMessage = document.getElementById('dashboard-error-message');
const content = document.getElementById('dashboard-content');
const retryButton = document.getElementById('retry-button');
const logoutButton = document.getElementById('logout-button');

const welcomeTitle = document.getElementById('welcome-title');
const welcomeSubtitle = document.getElementById('welcome-subtitle');
const avatar = document.getElementById('avatar');
const profileName = document.getElementById('profile-name');
const profileEmail = document.getElementById('profile-email');
const profileCreated = document.getElementById('profile-created');

let currentSession = null;
let loading = false;

function showState(state) {
  loadingState.hidden = state !== 'loading';
  errorState.hidden = state !== 'error';
  content.hidden = state !== 'content';
}

function getInitials(value) {
  const parts = String(value || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0] || '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

function renderProfile(profile, user) {
  const metadata = user.user_metadata || {};
  const fullName = String(profile.full_name || metadata.full_name || '').trim();
  const email = profile.email || user.email || '';
  const displayName = fullName || email.split('@')[0] || 'there';
  const firstName = displayName.split(/\s+/)[0];

  welcomeTitle.textContent = `Welcome, ${firstName}!`;
  welcomeSubtitle.textContent = 'You are signed in. Here is the profile linked to your account.';
  avatar.textContent = getInitials(fullName || email);
  profileName.textContent = fullName || 'Not set';
  profileEmail.textContent = email;
  profileCreated.textContent = formatDate(profile.created_at || user.created_at);
}

async function fetchProfile(session) {
  const response = await fetch(`${API_URL}/api/profile`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      Accept: 'application/json',
    },
    cache: 'no-store',
  });

  if (response.status === 401) {
    return { unauthorized: true };
  }

  if (!response.ok) {
    let message = `The server answered with status ${response.status}.`;
    try {
      const body = await response.json();
      if (body && body.error) message = body.error;
    } catch {
      // Keep the status message when the body is not JSON.
    }
    throw new Error(message);
  }

  const body = await response.json();
  if (!body || !body.profile) {
    throw new Error('The server did not return a profile.');
  }

  return { profile: body.profile };
}

async function loadDashboard(session) {
  if (loading) return;
  loading = true;
  currentSession = session;
  showState('loading');

  try {
    let result = await fetchProfile(session);

    if (result.unauthorized) {
      // The access token may have just expired. Refresh it once and retry.
      const { data, error } = await supabase.auth.refreshSession();

      if (error || !data.session) {
        await supabase.auth.signOut();
        window.location.replace('login.html');
        return;
      }

      currentSession = data.session;
      result = await fetchProfile(data.session);

      if (result.unauthorized) {
        await supabase.auth.signOut();
        window.location.replace('login.html');
        return;
      }
    }

    renderProfile(result.profile, currentSession.user);
    showState('content');
  } catch (err) {
    errorMessage.textContent =
      err instanceof TypeError
        ? 'Could not reach the backend API. Make sure it is running and VITE_API_URL points to it.'
        : err.message || 'Could not load your profile.';
    showState('error');
  } finally {
    loading = false;
  }
}

async function init() {
  if (!isSupabaseConfigured) {
    errorMessage.textContent =
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file, then restart the dev server.';
    showState('error');
    return;
  }

  const { data } = await supabase.auth.getSession();

  if (!data.session) {
    window.location.replace('login.html?next=dashboard.html');
    return;
  }

  await loadDashboard(data.session);

  supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') {
      window.location.replace('login.html');
    }
  });
}

logoutButton.addEventListener('click', async () => {
  setButtonLoading(logoutButton, true, 'Logging out...');
  try {
    await supabase.auth.signOut();
  } catch {
    // Local session data is cleared by signOut even when the network call fails.
  }
  window.location.replace('login.html');
});

retryButton.addEventListener('click', () => {
  if (currentSession) {
    loadDashboard(currentSession);
  } else {
    window.location.reload();
  }
});

init();
