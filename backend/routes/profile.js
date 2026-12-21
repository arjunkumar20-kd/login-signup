import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { createUserClient } from '../lib/supabase.js';

const router = Router();

const PROFILE_COLUMNS = 'id, full_name, email, created_at';

function fallbackProfile(user) {
  const metadata = user.user_metadata || {};
  const email = user.email || '';
  const fullName = (metadata.full_name || '').trim() || email.split('@')[0] || '';

  return {
    id: user.id,
    full_name: fullName,
    email,
  };
}

// GET /api/profile
// Returns the profile of the signed-in user. Requires a valid Supabase access token.
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const supabase = createUserClient(req.accessToken);

    const { data: profile, error } = await supabase
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .eq('id', req.user.id)
      .maybeSingle();

    if (error) throw error;

    if (profile) {
      return res.json({ profile });
    }

    // Self-heal: if the signup trigger did not create the row yet, create it
    // now. The RLS insert policy only allows the user's own id.
    const newProfile = fallbackProfile(req.user);
    const { data: created, error: insertError } = await supabase
      .from('profiles')
      .insert(newProfile)
      .select(PROFILE_COLUMNS)
      .single();

    if (insertError) {
      return res.status(404).json({ error: 'Profile not found for this account.' });
    }

    return res.json({ profile: created });
  } catch (err) {
    return next(err);
  }
});

export default router;
