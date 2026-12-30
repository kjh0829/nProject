import {language} from './locale.mjs';

// Keep labels and the original controls usable even if the atlas fails to load.
const image = new Image();
image.onload = enableIllustrations;
image.src = window.runway?.art?.['/icons/controls.svg'] || new URL('./icons/controls.svg', import.meta.url).href;

function enableIllustrations() {
  const root = document.documentElement;
  const key = 'runway-tool-labels';
  const switches = document.querySelectorAll('[data-tool-labels]');
  const captions = {
    dye: ['염색', 'Dye'], shuffle: ['랜덤', 'Mix'], face: ['외모', 'Face'],
    scene: ['배경', 'Scene'], save: ['코디함', 'Looks'], camera: ['사진', 'Photo'],
    zoom: ['확대', 'Zoom']
  };
  for (const button of document.querySelectorAll('[data-pin]')) {
    const caption = captions[button.dataset.pin];
    if (!caption) continue; // Camera framing follows the selected garment in avatar.mjs.
    button.dataset.caption = caption[language === 'en' ? 1 : 0];
    button.title = button.getAttribute('aria-label');
  }

  for (const button of document.querySelectorAll('#avatar-undo,#avatar-preview-cancel,#puzzle-settings summary')) {
    button.title = button.getAttribute('aria-label') || button.textContent;
  }

  // A display preference only. Never write a game slot or hide labels on a timer.
  let choice;
  try { choice = localStorage.getItem(key); } catch {}
  let used = false;
  function display(show, remember = false) {
    root.classList.toggle('tool-names', show);
    for (const button of switches) {
      button.hidden = false;
      button.setAttribute('aria-pressed', String(show));
    }
    if (remember) {
      choice = show ? 'on' : 'off';
      try { localStorage.setItem(key, choice); } catch {}
    }
  }
  display(choice !== 'off');
  for (const button of switches) {
    button.onclick = () => display(!root.classList.contains('tool-names'), true);
  }
  document.querySelector('.avatar-room').addEventListener('click', event => {
    if (event.target.closest('[data-pin]')) used = true;
  });
  function finishIntroduction() {
    if (!choice && used) display(false, true);
  }
  window.addEventListener('hashchange', () => {
    if (!location.hash.startsWith('#avatar')) finishIntroduction();
  });
  window.addEventListener('pagehide', finishIntroduction);
  root.classList.add('illustrated');
}

const tools = new Image();
tools.onload=()=>document.documentElement.classList.add('tool-art');
tools.src=window.runway?.art?.['/icons/tools.svg']||new URL('./icons/tools.svg',import.meta.url).href;
