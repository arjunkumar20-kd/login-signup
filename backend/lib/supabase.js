import { createClient } from '@supabase/supabase-js';

// Env values are read when a function is called, after dotenv has loaded them.
function getConfig() {
  return {
    url: process.env.SUPABASE_URL,
    anonKey: process.env.SUPABASE_ANON_KEY,
  };
}

export function assertSupabaseConfig() {
  const { url, anonKey } = getConfig();
  const missing = [];
  if (!url) missing.push('SUPABASE_URL');
  if (!anonKey) missing.push('SUPABASE_ANON_KEY');

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

const clientOptions = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
};

/**
 * Public client used to verify access tokens with Supabase Auth.
 */
export function createAuthClient() {
  assertSupabaseConfig();
  const { url, anonKey } = getConfig();
  return createClient(url, anonKey, clientOptions);
}

/**
 * Client that acts as the signed-in user. Every query runs with the user's
 * access token, so Row Level Security applies to it.
 */
export function createUserClient(accessToken) {
  assertSupabaseConfig();
  const { url, anonKey } = getConfig();
  return createClient(url, anonKey, {
    ...clientOptions,
    global: {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  });
}
