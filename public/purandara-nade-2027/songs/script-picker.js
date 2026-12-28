import { readings } from './lyric-scripts.js';

const picker = document.querySelector('#lyric-script');
const blocks = [...document.querySelectorAll('.practice-song [lang="kn"], .sheet [lang="kn"]')];
const entries = [];
for (const block of blocks) {
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (Object.hasOwn(readings, node.data)) entries.push({ node, original: node.data });
  }
}

// Use familiar English spellings for the existing Kannada pronunciation.
function singAlong(roman) {
  const sounds = { 'ā': 'aa', 'ī': 'ee', 'ū': 'oo', 'ē': 'e', 'ō': 'o',
    'ś': 'sh', 'ṣ': 'sh', 'c': 'ch', 'ch': 'chh', 'ñ': 'ny', 'ṅ': 'ng',
    'r̥': 'ri', '॥': '||' };
  return roman.replace(/ṁ(?=[kgcjṭḍtd])/gu, 'n').replace(/ch|r̥|[āīūēōśṣcñṅ॥]/gu, sound => sounds[sound])
    .normalize('NFD').replace(/\p{M}/gu, '');
}

function display(script) {
  if (![...picker.options].some(option => option.value === script)) script = 'Knda';
  picker.value = script;
  for (const { node, original } of entries) {
    const reading = readings[original];
    node.data = script === 'English' ? singAlong(reading.Latn) : reading[script] ?? original;
  }
  for (const block of blocks) block.lang = 'kn-' + (script === 'English' ? 'Latn' : script);
}

let saved;
try { saved = localStorage.getItem('nade-lyrics-script'); } catch {}
display(saved);
picker.closest('.script-choice').hidden = false;
picker.addEventListener('change', () => {
  display(picker.value);
  try { localStorage.setItem('nade-lyrics-script', picker.value); } catch {}
});
