import { supabase, isSupabaseConfigured } from '../lib/supabase.js';
import {
  validateFullName,
  validateEmail,
  validatePassword,
  validatePasswordMatch,
} from '../lib/validation.js';
import {
  showAlert,
  hideAlert,
  setFieldError,
  setButtonLoading,
  setupPasswordToggle,
  updateStrengthMeter,
  clearFieldErrorOnInput,
} from '../lib/ui.js';

const form = document.getElementById('signup-form');
const fullNameInput = document.getElementById('fullname');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const confirmInput = document.getElementById('confirm-password');
const alertBox = document.getElementById('form-alert');
const submitButton = document.getElementById('submit-button');
const fullNameError = document.getElementById('fullname-error');
const emailError = document.getElementById('email-error');
const passwordError = document.getElementById('password-error');
const confirmError = document.getElementById('confirm-password-error');
const strengthBox = document.getElementById('strength');
const strengthLabel = document.getElementById('password-strength-label');

function friendlySignupError(error) {
  const message = (error && error.message) || '';

  if (/already registered|already exists/i.test(message)) {
    return 'An account with this email already exists. Please log in instead.';
  }
  if (/rate limit|too many/i.test(message)) {
    return 'Too many signup attempts. Please wait a moment and try again.';
  }
  if (/failed to fetch|network|load failed/i.test(message)) {
    return 'Could not reach the authentication server. Check your internet connection and try again.';
  }
  return message || 'Signup failed. Please try again.';
}

function init() {
  setupPasswordToggle(document.getElementById('toggle-password'));
  setupPasswordToggle(document.getElementById('toggle-confirm-password'));

  clearFieldErrorOnInput(fullNameInput, fullNameError);
  clearFieldErrorOnInput(emailInput, emailError);
  clearFieldErrorOnInput(passwordInput, passwordError);
  clearFieldErrorOnInput(confirmInput, confirmError);

  updateStrengthMeter(strengthBox, strengthLabel, '');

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

  if (!isSupabaseConfigured) {
    showAlert(
      alertBox,
      'error',
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file, then restart the dev server.'
    );
    submitButton.disabled = true;
    return;
  }

  // A signed-in user does not need the signup page.
  supabase.auth.getSession().then(({ data }) => {
    if (data.session) {
      window.location.replace('dashboard.html');
    }
  });
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideAlert(alertBox);

  const fullName = fullNameInput.value.trim();
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  const confirm = confirmInput.value;

  const errors = {
    fullName: validateFullName(fullName),
    email: validateEmail(email),
    password: validatePassword(password),
    confirm: validatePasswordMatch(password, confirm),
  };

  setFieldError(fullNameInput, fullNameError, errors.fullName);
  setFieldError(emailInput, emailError, errors.email);
  setFieldError(passwordInput, passwordError, errors.password);
  setFieldError(confirmInput, confirmError, errors.confirm);

  const fields = [
    [fullNameInput, errors.fullName],
    [emailInput, errors.email],
    [passwordInput, errors.password],
    [confirmInput, errors.confirm],
  ];
  const firstInvalid = fields.find(([, message]) => message);

  if (firstInvalid) {
    firstInvalid[0].focus();
    return;
  }

  setButtonLoading(submitButton, true, 'Creating account...');

  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/login.html?verified=1`,
      },
    });

    if (error) {
      showAlert(alertBox, 'error', friendlySignupError(error));
      return;
    }

    // When email confirmation is on, Supabase does not reveal that an email
    // is already registered. It returns a user without identities instead.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      showAlert(
        alertBox,
        'error',
        'An account with this email already exists. Please log in instead.'
      );
      return;
    }

    // Happens when "Confirm email" is turned off in Supabase: the user is
    // signed in right away.
    if (data.session) {
      showAlert(alertBox, 'success', 'Account created. Taking you to your dashboard...');
      window.location.replace('dashboard.html');
      return;
    }

    form.reset();
    updateStrengthMeter(strengthBox, strengthLabel, '');
    showAlert(
      alertBox,
      'success',
      `Account created. We sent a verification link to ${email}. Verify your email, then log in.`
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
