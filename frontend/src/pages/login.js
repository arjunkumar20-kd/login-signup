import {
  supabase,
  isSupabaseConfigured,
  setRememberMe,
  getRememberMe,
} from '../lib/supabase.js';
import { validateEmail } from '../lib/validation.js';
import {
  showAlert,
  hideAlert,
  setFieldError,
  setButtonLoading,
  setupPasswordToggle,
  clearFieldErrorOnInput,
} from '../lib/ui.js';

const form = document.getElementById('login-form');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const rememberInput = document.getElementById('remember');
const alertBox = document.getElementById('form-alert');
const submitButton = document.getElementById('submit-button');
const emailError = document.getElementById('email-error');
const passwordError = document.getElementById('password-error');

let redirecting = false;

function goToDashboard() {
  if (redirecting) return;
  redirecting = true;

  const next = new URLSearchParams(window.location.search).get('next');
  const target =
    next && /^[a-z0-9-]+\.html$/i.test(next) && next !== 'login.html' ? next : 'dashboard.html';

  window.location.replace(target);
}

function friendlyLoginError(error) {
  const message = (error && error.message) || '';

  if (/invalid login credentials/i.test(message)) {
    return 'Incorrect email or password. Please try again.';
  }
  if (/email not confirmed/i.test(message)) {
    return 'Please verify your email address first. Check your inbox for the verification link.';
  }
  if (/rate limit|too many/i.test(message)) {
    return 'Too many login attempts. Please wait a moment and try again.';
  }
  if (/failed to fetch|network|load failed/i.test(message)) {
    return 'Could not reach the authentication server. Check your internet connection and try again.';
  }
  return message || 'Login failed. Please try again.';
}

async function init() {
  setupPasswordToggle(document.getElementById('toggle-password'));
  rememberInput.checked = getRememberMe();

  clearFieldErrorOnInput(emailInput, emailError);
  clearFieldErrorOnInput(passwordInput, passwordError);

  if (!isSupabaseConfigured) {
    showAlert(
      alertBox,
      'error',
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file, then restart the dev server.'
    );
    submitButton.disabled = true;
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const verifiedFlag = params.get('verified') === '1';
  const errorDescription = params.get('error_description') || hash.get('error_description');

  if (errorDescription) {
    showAlert(alertBox, 'error', `Email verification failed: ${errorDescription.replace(/\+/g, ' ')}`);
    window.history.replaceState(null, '', window.location.pathname);
    return;
  }

  // supabase-js reads the email verification / magic link from the URL when
  // the client is created. getSession() waits for that to finish.
  const { data } = await supabase.auth.getSession();

  if (data.session) {
    if (verifiedFlag) {
      showAlert(alertBox, 'success', 'Your email is verified. Taking you to your dashboard...');
      window.setTimeout(goToDashboard, 700);
    } else {
      goToDashboard();
    }
    return;
  }

  if (verifiedFlag) {
    showAlert(
      alertBox,
      'error',
      'We could not verify this email link. It may have expired or was already used. Try logging in.'
    );
    window.history.replaceState(null, '', window.location.pathname);
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideAlert(alertBox);

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  const emailMessage = validateEmail(email);
  const passwordMessage = password ? '' : 'Please enter your password.';

  setFieldError(emailInput, emailError, emailMessage);
  setFieldError(passwordInput, passwordError, passwordMessage);

  if (emailMessage || passwordMessage) {
    (emailMessage ? emailInput : passwordInput).focus();
    return;
  }

  setRememberMe(rememberInput.checked);
  setButtonLoading(submitButton, true, 'Logging in...');

  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      showAlert(alertBox, 'error', friendlyLoginError(error));
      return;
    }

    if (data.session) {
      showAlert(alertBox, 'success', 'Login successful. Taking you to your dashboard...');
      goToDashboard();
    }
  } catch {
    showAlert(
      alertBox,
      'error',
      'Could not reach the authentication server. Check your internet connection and try again.'
    );
  } finally {
    setButtonLoading(submitButton, false);
  }
});

init();
