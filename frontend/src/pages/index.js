import { supabase, isSupabaseConfigured } from '../lib/supabase.js';

async function redirect() {
  if (!isSupabaseConfigured) {
    window.location.replace('login.html');
    return;
  }

  const { data } = await supabase.auth.getSession();
  window.location.replace(data.session ? 'dashboard.html' : 'login.html');
}

redirect();
