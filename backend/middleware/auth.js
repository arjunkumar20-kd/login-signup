import { createAuthClient } from '../lib/supabase.js';

/**
 * Checks the "Authorization: Bearer <access_token>" header.
 * Supabase Auth verifies the token and returns the matching user.
 */
export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header.' });
  }

  const token = match[1].trim();

  try {
    const supabase = createAuthClient();
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data?.user) {
      return res.status(401).json({
        error: 'Your session is invalid or has expired. Please log in again.',
      });
    }

    req.user = data.user;
    req.accessToken = token;
    return next();
  } catch (err) {
    return next(err);
  }
}
