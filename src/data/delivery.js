// Contact form delivery: the visitor's email app, Web3Forms, or any HTTPS form endpoint.

const WEB3FORMS = 'https://api.web3forms.com/submit';

export const isHttps = url => /^https:\/\/[^\s/]+\.[^\s]+$/i.test(url || '');

/** Returns what is wrong with the settings, or an empty string when the form can deliver. */
export function formProblem(contact) {
  if (contact.formMode === 'web3forms') return contact.formKey?.trim() ? '' : 'Web3Forms needs an access key';
  if (contact.formMode === 'endpoint') return isHttps(contact.formEndpoint) ? '' : 'The form endpoint must be an https:// address';
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact.email || '') ? '' : 'A valid contact email is required';
}

export function mailtoUrl(email, form) {
  const subject = `Portfolio enquiry: ${form.project || form.name}`;
  const body = `${form.message}\n\n${form.name}\n${form.email}`;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** Resolves to 'sent' or 'mailto'; throws when a service rejects the message. */
export async function deliver(contact, form, openUrl) {
  if (formProblem(contact)) throw new Error(formProblem(contact));
  if (contact.formMode !== 'web3forms' && contact.formMode !== 'endpoint') {
    openUrl(mailtoUrl(contact.email, form));
    return 'mailto';
  }
  const web3 = contact.formMode === 'web3forms';
  const res = await fetch(web3 ? WEB3FORMS : contact.formEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(web3 ? { access_key: contact.formKey.trim(), ...form } : form),
    signal: AbortSignal.timeout(15000),
  });
  const reply = await res.json().catch(() => ({}));
  if (!res.ok || reply.success === false) throw new Error(`Form service refused the message (${res.status})`);
  return 'sent';
}
