import { passwordStrength } from './validation.js';

export function showAlert(element, type, message) {
  if (!element) return;
  element.hidden = false;
  element.className = `alert alert--${type}`;
  element.textContent = message;
  element.setAttribute('role', type === 'error' ? 'alert' : 'status');
}

export function hideAlert(element) {
  if (!element) return;
  element.hidden = true;
  element.textContent = '';
}

export function setFieldError(input, errorElement, message) {
  if (!input) return;
  const field = input.closest('.field');

  if (message) {
    input.classList.add('is-invalid');
    input.setAttribute('aria-invalid', 'true');
    if (field) field.classList.add('has-error');
    if (errorElement) errorElement.textContent = message;
  } else {
    input.classList.remove('is-invalid');
    input.removeAttribute('aria-invalid');
    if (field) field.classList.remove('has-error');
    if (errorElement) errorElement.textContent = '';
  }
}

export function setButtonLoading(button, isLoading, loadingText) {
  if (!button) return;
  const label = button.querySelector('.btn-label');
  if (label && !button.dataset.defaultLabel) {
    button.dataset.defaultLabel = label.textContent;
  }

  button.disabled = isLoading;
  button.classList.toggle('is-loading', isLoading);
  button.setAttribute('aria-busy', String(isLoading));

  if (label) {
    label.textContent = isLoading
      ? loadingText || 'Please wait...'
      : button.dataset.defaultLabel || label.textContent;
  }
}

export function setupPasswordToggle(button) {
  if (!button) return;
  const input = document.getElementById(button.dataset.toggle);
  if (!input) return;

  button.addEventListener('click', () => {
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    button.textContent = show ? 'Hide' : 'Show';
    button.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    button.setAttribute('aria-pressed', String(show));
  });
}

export function updateStrengthMeter(container, label, password) {
  if (!container || !label) return;
  const strength = passwordStrength(password);
  container.dataset.score = String(strength.score);

  if (!password) {
    label.textContent = 'Use at least 8 characters, with letters and numbers.';
    return;
  }

  label.textContent = `${strength.label}: ${strength.hint}`;
}

export function clearFieldErrorOnInput(input, errorElement) {
  if (!input) return;
  input.addEventListener('input', () => {
    if (input.classList.contains('is-invalid')) {
      setFieldError(input, errorElement, '');
    }
  });
}
