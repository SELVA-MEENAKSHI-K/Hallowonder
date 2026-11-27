/** Child-safe free-text validation. Blocks URLs, emails and phone-like numbers. */
const URL_RE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|me|co|app|xyz)\b)/i;
const EMAIL_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const PHONE_RE = /(\+?\d[\s().-]?){7,}/;

export interface ValidationResult {
  ok: boolean;
  value: string;
  message?: string;
}

export function looksLikeContactInfo(text: string): boolean {
  return URL_RE.test(text) || EMAIL_RE.test(text) || PHONE_RE.test(text);
}

export function validateName(raw: string, label = 'name', max = 24): ValidationResult {
  const value = raw.replace(/\s+/g, ' ').trim();
  if (!value) return { ok: false, value, message: `Please give your ${label} a name.` };
  if (value.length > max) return { ok: false, value, message: `Please keep the ${label} to ${max} letters or fewer.` };
  if (looksLikeContactInfo(value))
    return { ok: false, value, message: 'Please do not use web links, emails or phone numbers. Pick a magical name instead!' };
  return { ok: true, value };
}

export function validateText(raw: string, label = 'message', max = 280, required = true): ValidationResult {
  const value = raw.replace(/[ \t]+/g, ' ').trim();
  if (!value && required) return { ok: false, value, message: `Please write your ${label}.` };
  if (value.length > max) return { ok: false, value, message: `Please keep the ${label} under ${max} letters.` };
  if (looksLikeContactInfo(value))
    return { ok: false, value, message: 'Please do not include web links, emails or phone numbers.' };
  return { ok: true, value };
}
