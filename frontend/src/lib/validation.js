const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateFullName(value) {
  const name = String(value || '').trim();
  if (!name) return 'Please enter your full name.';
  if (name.length < 2) return 'Your name must be at least 2 characters long.';
  if (name.length > 80) return 'Your name must be 80 characters or fewer.';
  return '';
}

export function validateEmail(value) {
  const email = String(value || '').trim();
  if (!email) return 'Please enter your email address.';
  if (!EMAIL_PATTERN.test(email)) return 'Please enter a valid email address, like you@example.com.';
  return '';
}

export function validatePassword(value) {
  const password = String(value || '');
  if (!password) return 'Please enter a password.';
  if (password.length < 8) return 'Your password must be at least 8 characters long.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Your password must include at least one letter and one number.';
  }
  return '';
}

export function validatePasswordMatch(password, confirm) {
  if (!confirm) return 'Please confirm your password.';
  if (password !== confirm) return 'Passwords do not match.';
  return '';
}

/**
 * Returns a score from 1 (weak) to 4 (strong), plus a label and a hint.
 * Score 0 means the field is empty.
 */
export function passwordStrength(password) {
  if (!password) {
    return { score: 0, label: '', hint: 'Use at least 8 characters, with letters and numbers.' };
  }

  let points = 0;
  if (password.length >= 8) points += 1;
  if (password.length >= 12) points += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) points += 1;
  if (/\d/.test(password)) points += 1;
  if (/[^A-Za-z0-9]/.test(password)) points += 1;

  let score;
  if (password.length < 8) score = 1;
  else if (points <= 2) score = 2;
  else if (points === 3) score = 3;
  else score = 4;

  const labels = { 1: 'Weak', 2: 'Fair', 3: 'Good', 4: 'Strong' };
  const hints = {
    1: 'Use at least 8 characters.',
    2: 'Add uppercase letters, numbers or symbols.',
    3: 'Good. Add a symbol or more length to make it stronger.',
    4: 'Strong password.',
  };

  return { score, label: labels[score], hint: hints[score] };
}
