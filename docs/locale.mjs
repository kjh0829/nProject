const preferenceKey = 'alchankki-language';
const supported = value => value === 'ko' || value === 'en';

function preferredLanguage() {
  if (typeof location === 'undefined') return 'ko';
  const requested = new URL(location.href).searchParams.get('lang');
  if (supported(requested)) return requested;
  try { return localStorage.getItem(preferenceKey) === 'en' ? 'en' : 'ko'; }
  catch { return 'ko'; }
}

export const language = preferredLanguage();
// Resolve the selected dictionary before any translated module constants.
const english = language === 'en' ? (await import('./locales/en.mjs')).english : null;
export const formatLocale = language === 'en' ? 'en-US' : 'ko-KR';

export function msg(source, ...values) {
  const text = language === 'en' && Object.hasOwn(english, source) ? english[source] : source;
  return values.length ? text.replace(/\{(\d+)\}/g, (_, i) => String(values[i])) : text;
}

export function rememberLanguage(value) {
  if (!supported(value)) return;
  try { localStorage.setItem(preferenceKey, value); } catch { /* URL also carries the selection. */ }
}

export function languageUrl(href, value = language) {
  const url = new URL(href);
  url.searchParams.set('lang', value);
  return url.href;
}
