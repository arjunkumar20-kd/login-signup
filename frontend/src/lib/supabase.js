import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured) {
  console.error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env in the project root, fill in your Supabase URL and anon key, then restart the dev server.'
  );
}

// ---------------------------------------------------------------------------
// "Remember me" support
// ---------------------------------------------------------------------------
// When "Remember me" is on, the session lives in localStorage and survives a
// browser restart. When it is off, the session lives in sessionStorage and is
// removed when the browser closes.
const REMEMBER_KEY = 'auth-app:remember';

export function setRememberMe(remember) {
  try {
    localStorage.setItem(REMEMBER_KEY, remember ? 'true' : 'false');
  } catch {
    // Storage can be blocked (for example in strict private mode). The app
    // still works with Supabase's in-memory fallback.
  }
}

export function getRememberMe() {
  try {
    return localStorage.getItem(REMEMBER_KEY) !== 'false';
  } catch {
    return true;
  }
}

const authStorage = {
  getItem(key) {
    const remembered = getRememberMe();
    const primary = remembered ? window.localStorage : window.sessionStorage;
    const secondary = remembered ? window.sessionStorage : window.localStorage;
    return primary.getItem(key) ?? secondary.getItem(key);
  },
  setItem(key, value) {
    const remembered = getRememberMe();
    const target = remembered ? window.localStorage : window.sessionStorage;
    const other = remembered ? window.sessionStorage : window.localStorage;
    target.setItem(key, value);
    other.removeItem(key);
  },
  removeItem(key) {
    window.localStorage.removeItem(key);
    window.sessionStorage.removeItem(key);
  },
};

// Placeholder values keep the module importable when env vars are missing, so
// each page can show a clear configuration message instead of crashing.
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
  {
    auth: {
      storage: authStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

// Base URL of the Express API. Empty means "same origin" (/api/...), which is
// what the Vite dev proxy and the single-service production setup use.
export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
