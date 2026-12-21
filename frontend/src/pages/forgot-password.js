import { supabase, isSupabaseConfigured } from '../lib/supabase.js';
import { validateEmail } from '../lib/validation.js';
import {
  showAlert,
  hideAlert,
  setFieldError,
  setButtonLoading,
  clearFieldErrorOnInput,
} from '../lib/ui.js';

const form = document.getElementById('forgot-form');
const emailInput = document.getElementById('email');
const emailError = document.getElementById('email-error');
const alertBox = document.getElementById('form-alert');
const submitButton = document.getElementById('submit-button');

function init() {
  clearFieldErrorOnInput(emailInput, emailError);

  if (!isSupabaseConfigured) {
    showAlert(
      alertBox,
      'error',
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file, then restart the dev server.'
    );
    submitButton.disabled = true;
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideAlert(alertBox);

  const email = emailInput.value.trim();
  const message = validateEmail(email);
  setFieldError(emailInput, emailError, message);

  if (message) {
    emailInput.focus();
    return;
  }

  setButtonLoading(submitButton, true, 'Sending link...');

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password.html`,
    });

    if (error && /rate limit|too many/i.test(error.message)) {
      showAlert(alertBox, 'error', 'Too many requests. Please wait a moment and try again.');
      return;
    }

    if (error && /failed to fetch|network|load failed/i.test(error.message)) {
      showAlert(
        alertBox,
        'error',
        'Could not reach the authentication server. Check your internet connection and try again.'
      );
      return;
    }

    // Same message for every email so the page does not reveal which addresses
    // have accounts.
    showAlert(
      alertBox,
      'success',
      `If an account exists for ${email}, we sent a password reset link. Check your inbox and spam folder.`
    );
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
