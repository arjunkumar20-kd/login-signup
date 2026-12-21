import { supabase, isSupabaseConfigured } from '../lib/supabase.js';
import { validatePassword, validatePasswordMatch } from '../lib/validation.js';
import {
  showAlert,
  hideAlert,
  setFieldError,
  setButtonLoading,
  setupPasswordToggle,
  updateStrengthMeter,
  clearFieldErrorOnInput,
} from '../lib/ui.js';

const loadingView = document.getElementById('reset-loading');
const formView = document.getElementById('reset-form-view');
const invalidView = document.getElementById('reset-invalid-view');
const successView = document.getElementById('reset-success-view');
const invalidMessage = document.getElementById('reset-invalid-message');

const form = document.getElementById('reset-form');
const passwordInput = document.getElementById('password');
const confirmInput = document.getElementById('confirm-password');
const passwordError = document.getElementById('password-error');
const confirmError = document.getElementById('confirm-password-error');
const alertBox = document.getElementById('form-alert');
const submitButton = document.getElementById('submit-button');
const strengthBox = document.getElementById('strength');
const strengthLabel = document.getElementById('password-strength-label');

let resolved = false;

function showForm() {
  if (resolved) return;
  resolved = true;
  loadingView.hidden = true;
  formView.hidden = false;
  passwordInput.focus();
}

function showInvalid(message) {
  if (resolved) return;
  resolved = true;
  loadingView.hidden = true;
  invalidView.hidden = false;
  if (message) invalidMessage.textContent = message;
}

function friendlyResetError(error) {
  const message = (error && error.message) || '';

  if (/should be different from the old password/i.test(message)) {
    return 'Your new password must be different from your old password.';
  }
  if (/session|expired|not authenticated/i.test(message)) {
    return 'Your reset session has expired. Please request a new reset link.';
  }
  if (/failed to fetch|network|load failed/i.test(message)) {
    return 'Could not reach the authentication server. Check your internet connection and try again.';
  }
  return message || 'Could not update your password. Please try again.';
}

async function init() {
  setupPasswordToggle(document.getElementById('toggle-password'));
  setupPasswordToggle(document.getElementById('toggle-confirm-password'));

  clearFieldErrorOnInput(passwordInput, passwordError);
  clearFieldErrorOnInput(confirmInput, confirmError);

  passwordInput.addEventListener('input', () => {
    updateStrengthMeter(strengthBox, strengthLabel, passwordInput.value);
    if (confirmInput.value) {
      setFieldError(
        confirmInput,
        confirmError,
        validatePasswordMatch(passwordInput.value, confirmInput.value)
      );
    }
  });

  updateStrengthMeter(strengthBox, strengthLabel, '');

  if (!isSupabaseConfigured) {
    showInvalid(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file, then restart the dev server.'
    );
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const errorDescription = params.get('error_description') || hash.get('error_description');

  if (errorDescription) {
    showInvalid('This reset link is invalid or has expired. Request a new link from the Forgot password page.');
    return;
  }

  // With the implicit flow, Supabase sends a recovery token in the URL hash
  // and supabase-js emits PASSWORD_RECOVERY after it reads the token.
  supabase.auth.onAuthStateChange((event, session) => {
    if (session && (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN')) {
      showForm();
    }
  });

  // With the PKCE flow, supabase-js exchanges the ?code= value on startup.
  const { data } = await supabase.auth.getSession();
  if (data.session) {
    showForm();
  }

  // If no recovery session appears, the link is missing, expired or already used.
  window.setTimeout(() => {
    if (!resolved) {
      showInvalid('This reset link is invalid or has expired. Request a new link from the Forgot password page.');
    }
  }, 4000);
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideAlert(alertBox);

  const password = passwordInput.value;
  const confirm = confirmInput.value;

  const passwordMessage = validatePassword(password);
  const confirmMessage = validatePasswordMatch(password, confirm);

  setFieldError(passwordInput, passwordError, passwordMessage);
  setFieldError(confirmInput, confirmError, confirmMessage);

  if (passwordMessage || confirmMessage) {
    (passwordMessage ? passwordInput : confirmInput).focus();
    return;
  }

  setButtonLoading(submitButton, true, 'Updating password...');

  try {
    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      showAlert(alertBox, 'error', friendlyResetError(error));
      return;
    }

    // End the recovery session so the user logs in again with the new password.
    try {
      await supabase.auth.signOut();
    } catch {
      // The password is already updated. A failed sign-out is not critical.
    }

    formView.hidden = true;
    successView.hidden = false;
    successView.querySelector('a')?.focus();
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
