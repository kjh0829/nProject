import { language, languageUrl, msg, rememberLanguage } from './locale.mjs';

document.documentElement.lang = language;
if (new URL(location.href).searchParams.get('lang') === language) rememberLanguage(language);

// Translate the document's original markup once, before the app renders saved or user-authored content.
function translateDocument() {
  const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      return node.nodeType === Node.ELEMENT_NODE &&
        (['SCRIPT','STYLE'].includes(node.tagName) || node.hasAttribute('data-original-language'))
        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
    }
  });
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.data.trim();
      if (text && msg(text) !== text) node.data = node.data.replace(text, () => msg(text));
    } else {
      if (node.tagName === 'OPTION' && !node.hasAttribute('value')) node.value = node.textContent;
      for (const attr of ['aria-label','title','placeholder','alt','content']) {
        const original = node.getAttribute(attr);
        if (original && msg(original) !== original) node.setAttribute(attr, msg(original));
      }
    }
  }
}

if (language === 'en') translateDocument();

for (const picker of document.querySelectorAll('[data-language],[data-first-language]')) {
  picker.value = language;
  picker.addEventListener('change', () => {
    rememberLanguage(picker.value);
    window.dispatchEvent(new Event('teum-language-changing'));
    location.replace(languageUrl(location.href, picker.value));
  });
}

// Preserve an explicit selection on ordinary links between site documents even if storage is blocked.
for (const link of document.querySelectorAll('a[href]')) {
  const href = link.getAttribute('href');
  if (href.startsWith('#') || link.origin !== location.origin || link.hasAttribute('download')) continue;
  if (language === 'en' && /(?:\/|\.html)$/.test(link.pathname)) link.href = languageUrl(link.href);
}
