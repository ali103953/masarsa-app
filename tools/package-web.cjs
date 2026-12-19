const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Script } = require('node:vm');

const root = path.resolve(__dirname, '..');
const input = name => fs.readFileSync(path.join(root, 'web', name), 'utf8');
const audioDirectory = 'meeting-phrases-audio-v2';
const assets = path.join(root, 'assets', 'release-web');
const privateMarkers = /\b(?:aon|lra|firebase)\b|Director Career Discussion|Day 1 Final Prep|testflight-20261216|masarsa\.online|https?:\/\//i;

function checked(name) {
  const source = input(name);
  assert.doesNotMatch(source, privateMarkers, name);
  return source;
}

const phrasesJson = checked('phrases.json');
const data = JSON.parse(phrasesJson);
assert.equal(data.phrases.length, 48);
assert.equal(data.categories.length, 8);
assert(data.phrases.every(phrase => /^(opening|progress|schedule|risks|clarification|alternatives|actions|closing)-0[1-6]$/.test(phrase.id)));
const audio = fs.readdirSync(path.join(assets, audioDirectory), { withFileTypes: true });
assert(audio.every(entry => entry.isFile()));
assert.deepEqual(audio.map(entry => entry.name).sort(), data.phrases.map(phrase => `${phrase.id}.mp3`).sort());

const content = checked('content.js').replace(/^export const /gm, 'const ');
const meetingPrep = checked('meeting-prep-text.js').replace(/^export /gm, '');
const js = checked('app.js')
  .replace(/^import \{ scenarios, emailTemplates \} from '\.\/content\.js';\r?\n/, '')
  .replace(/^import \{ meetingTypes, meetingExample, formatMeetingDraft \} from '\.\/meeting-prep-text\.js';\r?\n/m, '')
  .replace(/const dataResponse = await fetch\('\.\/phrases\.json'\);\r?\nif \(!dataResponse\.ok\) throw new Error\('Meeting phrases could not load'\);\r?\nconst \{ categories, phrases \} = await dataResponse\.json\(\);/, 'const { categories, phrases } = phraseCatalog;');
assert(!/\b(?:import|export|fetch)\b/.test(js), 'No network requests or module imports in the bundled web app');
const bundle = `(() => {\n'use strict';\nconst phraseCatalog = ${JSON.stringify(data).replaceAll('<', '\\u003c')};\n${content}\n${meetingPrep}\n${js}\n})();`;
new Script(bundle);
assert(!/<\/script/i.test(bundle));
const html = checked('index.html')
  .replace('<link rel="stylesheet" href="styles.css">', () => `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; media-src file:; base-uri 'none'; form-action 'none'">\n  <style>\n${checked('styles.css')}\n</style>`)
  .replace('<script type="module" src="app.js"></script>', () => `<script>\n${bundle}\n</script>`);
assert(html.includes(bundle));
assert(html.includes("connect-src") || html.includes("default-src 'none'"));
assert.doesNotMatch(html, privateMarkers);
fs.writeFileSync(path.join(assets, 'index.html'), html, 'utf8');
console.log('Public iOS assets verified: one bundled page and 48 MP3 files.');
