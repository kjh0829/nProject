import { language, languageUrl, msg, rememberLanguage } from './locale.mjs';

document.documentElement.lang = language;
if (new URL(location.href).searchParams.get('lang') === language) rememberLanguage(language);

// Translate the document's original markup once, before the app renders saved or user-authored content.
function translateDocument(articleText = {}) {
  const translate = key => Object.hasOwn(articleText, key) ? articleText[key] : msg(key);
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
      if (text && translate(text) !== text) node.data = node.data.replace(text, () => translate(text));
    } else {
      if (node.matches('[data-en-src]')) node.src = node.dataset.enSrc;
      if (node.tagName === 'OPTION' && !node.hasAttribute('value')) node.value = node.textContent;
      for (const attr of ['aria-label','title','placeholder','alt','content']) {
        const original = node.getAttribute(attr);
        if (original && translate(original) !== original) node.setAttribute(attr, translate(original));
      }
    }
  }
}

if (language === 'en') {
  if (document.querySelector('[data-journal]')) {
    import('./journal/en.mjs').then(({articles}) => translateDocument(articles));
  } else {
    translateDocument();
  }
}

for (const picker of document.querySelectorAll('[data-language]')) {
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
