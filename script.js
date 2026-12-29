/* Set this to the full API Gateway POST URL, including its stage and route. */
const CONTACT_API_URL = 'https://sxe7pylr44.execute-api.us-east-2.amazonaws.com/default/sendProjectEmail';
const form = document.querySelector('#contact-form');
const status = document.querySelector('#form-status');
const fields = ['firstName', 'lastName', 'email', 'phone', 'service', 'message'];
let submitting = false;
let submitted = false;
const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');

menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('open', open);
});
navigation.addEventListener('click', event => {
  if (event.target.closest('a')) {
    menu.setAttribute('aria-expanded', 'false');
    navigation.classList.remove('open');
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    menu.setAttribute('aria-expanded', 'false');
    navigation.classList.remove('open');
    menu.focus();
  }
});
function validationMessage(id, value) {
  if (!value && ['lastName', 'service', 'message'].includes(id)) return '';
  if (['firstName', 'lastName'].includes(id) && (value.length < 1 || value.length > 80 || !/\p{L}/u.test(value) || /[\r\n<>]/.test(value))) return 'Please enter a name (1–80 characters).';
  if (id === 'email' && (value.length > 254 || !/^[A-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?\.)+[A-Z]{2,63}$/i.test(value))) return 'Enter a valid email, such as you@example.com.';
  if (id === 'phone' && (!/^[+\d\s().-]+$/.test(value) || value.replace(/\D/g, '').length < 10 || value.replace(/\D/g, '').length > 15 || value.length > 25)) return 'Enter a phone number with 10–15 digits.';
  if (id === 'service' && !Array.from(form.elements.service.options).some(option => option.value && option.value === value)) return 'Please select a service.';
  if (id === 'message' && value.length > 2000) return 'Please use 2,000 characters or fewer.';
  return '';
}

function validate(id) {
  const input = form.elements[id];
  const error = validationMessage(id, input.value.trim());
  document.getElementById(`${id}-error`).textContent = error;
  input.setAttribute('aria-invalid', String(Boolean(error)));
  return !error;
}
(form ? fields : []).forEach(id => {
  const input = form.elements[id];
  input.addEventListener('blur', () => validate(id));
  input.addEventListener('input', () => {
    status.textContent = '';
    if (input.getAttribute('aria-invalid') === 'true') validate(id);
  });
});

form?.addEventListener('submit', async event => {
  event.preventDefault();
  if (submitting || submitted) return;
  status.textContent = '';
  if (form.elements.website.value) {
    status.textContent = 'Unable to submit this request. Please contact Vito by phone or email.';
    return;
  }
  const invalid = fields.filter(id => !validate(id));
  if (invalid.length) {
    status.textContent = 'Please check the highlighted fields.';
    form.elements[invalid[0]].focus();
    return;
  }
  if (!CONTACT_API_URL) {
    status.textContent = 'Online submission is not available yet. Please contact us directly.';
    return;
  }
  const value = id => form.elements[id].value.trim();
  const optionalValue = id => value(id) || 'left empty';
  const payload = {
    firstName: value('firstName'),
    lastName: optionalValue('lastName'),
    email: value('email'),
    phone: value('phone'),
    project: `Service: ${optionalValue('service')}\n\n${optionalValue('message')}`
  };
  // Offer pages and the standalone estimate page supply promotion details.
  const estimateContext = window.VitoEstimateContext;
  if (estimateContext) {
    const offer = estimateContext.offer;
    payload.project += '\n\nEstimate request context\n' + [
      `Offer: ${JSON.stringify(offer?.id || 'Not specified')}`,
      `Offer project type: ${JSON.stringify(offer?.projectType || 'Not specified')}`,
      `Promotion: ${JSON.stringify(offer?.savings || 'Not specified')}`,
      `Advertising attribution: ${JSON.stringify(estimateContext.attribution)}`,
      `Submitted at (browser time): ${new Date().toISOString()}`
    ].join('\n');
  }
  submitting = true;
  const button = form.querySelector('[type="submit"]');
  const buttonLabel = button.textContent;
  button.disabled = true;
  button.textContent = 'Sending...';
  form.setAttribute('aria-busy', 'true');
  status.textContent = 'Sending your project request...';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(CONTACT_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    if (!response.ok) {
      status.textContent = response.status === 400
        ? 'Please check your details and try again. Your information has been kept.'
        : 'We could not submit your request. Please try again later or contact us directly. Your information has been kept.';
      return;
    }
    const result = await response.json();
    if (result.message !== 'Project request received') throw new Error('Unexpected response');
    submitted = true;
    // A confirmed email acceptance counts as an estimate conversion.
    // Tracking failures must not change the successful submission state.
    try { estimateContext?.onEmailAccepted?.(); } catch {}
    form.classList.add('is-submitted');
    for (const child of form.children) {
      if (child !== status) child.inert = true;
    }
    status.textContent = 'Email received, Thank you!';
    status.setAttribute('tabindex', '-1');
    setTimeout(() => {
      const hint = document.createElement('small');
      hint.className = 'submission-reload-hint';
      hint.textContent = '(reload to send another email)';
      status.append(hint);
    }, 1000);
    // Keep the confirmation in view on offer pages, where reviews precede the form.
    if (!estimateContext) setTimeout(() => {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      document.querySelector('#google-reviews')?.scrollIntoView({
        behavior: reducedMotion ? 'instant' : 'smooth',
        block: 'start'
      });
    }, 4000);
  } catch {
    status.textContent = 'We could not confirm your submission. Your information has been kept. Please contact us directly before trying again to avoid a duplicate request.';
  } finally {
    clearTimeout(timeout);
    submitting = false;
    button.disabled = submitted;
    button.textContent = buttonLabel;
    form.removeAttribute('aria-busy');
    if (submitted) status.focus();
  }
});
if (form && CONTACT_API_URL) {
  form.querySelector('.form-note').textContent = 'Submit your details to request a free consultation.';
}
const yearLabel = document.querySelector('#year');
if (yearLabel) yearLabel.textContent = new Date().getFullYear();

document.querySelectorAll('.copy-phone').forEach(button => {
  const number = button.querySelector('span');
  const feedback = button.parentElement.querySelector('.copy-status');
  let resetTimer;
  button.addEventListener('click', async () => {
    // Let visitors select part of the number without replacing their clipboard.
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed && number.contains(selection.anchorNode)) return;
    clearTimeout(resetTimer);
    try {
      await navigator.clipboard.writeText(number.textContent.trim());
      feedback.textContent = 'Copied!';
    } catch {
      feedback.textContent = 'Select the number and copy it manually.';
    }
    resetTimer = setTimeout(() => { feedback.textContent = ''; }, 3000);
  });
});

// Hover disclosure on desktop; native details retains click/touch and keyboard support.
document.querySelectorAll('.offers-dropdown').forEach(dropdown => {
  let closeTimer;
  const cancelClose = () => clearTimeout(closeTimer);
  const close = () => { cancelClose(); dropdown.open = false; };
  dropdown.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse') return;
    cancelClose();
    dropdown.open = true;
  });
  dropdown.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse') return;
    closeTimer = setTimeout(() => {
      if (!dropdown.contains(document.activeElement)) close();
    }, 150);
  });
  dropdown.addEventListener('focusin', cancelClose);
  dropdown.addEventListener('focusout', event => {
    if (!dropdown.contains(event.relatedTarget) && !dropdown.matches(':hover')) close();
  });
  dropdown.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
      dropdown.querySelector('summary').focus();
    }
  });
  document.addEventListener('click', event => {
    if (!dropdown.contains(event.target)) close();
  });
});

