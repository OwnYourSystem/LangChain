// LangChain, one pipeline: demo logic. No dependencies, no build step.
// Live mode calls https://api.anthropic.com directly with the reader's own key.
'use strict';
{
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------- Sample data (fictional) ----------
const HANDBOOK = `# Larkspur Studio team handbook

## Vacation
Full-time staff get 25 vacation days a year. Book vacation in the team calendar at least 2 weeks before the first day. Up to 5 unused days move to the next year. Other unused days are lost on 31 December.

## Sick days
Tell your lead before 9:00 on the first sick day. From the 4th sick day in a row, you need a note from a doctor.

## Expenses
Keep every receipt. Submit expenses in the finance app within 30 days. Meals on work trips are covered up to 400 DKK a day. Ask your lead before you spend more than 2,000 DKK on one item.

## Equipment
New staff get a laptop, 1 monitor and a headset. Report a broken device to IT on the same day. Do not install software that IT has not approved.

## Remote work
You can work from home up to 3 days a week. Core hours are 10:00 to 15:00, when everyone must be available. Keep your camera on in team meetings.

## Security
Use the password manager for all work accounts. Turn on two-factor sign-in everywhere it is offered. Report a lost phone or laptop to IT within 1 hour, also outside work hours.

## Learning budget
Each person has 8,000 DKK a year for courses, books and conferences. Ask your lead first, then submit the receipt as an expense.`;

const SECTIONS = HANDBOOK.split('\n## ').slice(1).map(s => {
  const i = s.indexOf('\n');
  return { title: s.slice(0, i).trim(), text: s.slice(i + 1).trim() };
});

// ---------- Live mode: key handling and the API call ----------
const S = { key: null, model: 'claude-haiku-5-5', docs: [], chunks: [] };
const store = {
  get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { sessionStorage.removeItem(k); } catch (e) {} },
};

function setKey(k) {
  S.key = k || null;
  $('#kstat').textContent = S.key ? `Key set for this tab. Live calls use ${S.model}.` : 'No key. The demos use sample data.';
}
S.model = store.get('lc_model') || S.model;
$('#model').value = S.model;
setKey(store.get('lc_key'));

$('#kform').addEventListener('submit', e => {
  e.preventDefault();
  const k = $('#key').value.trim();
  S.model = $('#model').value.trim() || 'claude-haiku-5-5';
  store.set('lc_model', S.model);
  if (!k) { $('#kstat').textContent = 'Paste a key first.'; return; }
  store.set('lc_key', k);
  $('#key').value = '';
  setKey(k);
});
$('#kforget').addEventListener('click', () => { store.del('lc_key'); $('#key').value = ''; setKey(null); });

async function claude(body) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': S.key,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({ model: S.model, max_tokens: 400, ...body }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((d.error && d.error.message) || `HTTP ${r.status}`);
  return d;
}
const textOf = d => (d.content || []).filter(b => b.type === 'text').map(b => b.text).join('').trim();

function errText(e) {
  if (e instanceof TypeError) return 'The call was blocked before it reached Anthropic. If you opened this page inside claude.ai or another site, open the GitHub Pages version; that host allows calls to api.anthropic.com.';
  return 'Error from the API: ' + e.message;
}

// Without a key, keep the sample visible and show a hint above it.
function noKey(out) {
  if (S.key) return false;
  const prev = out.previousElementSibling;
  if (!(prev && prev.classList.contains('hint'))) {
    const h = document.createElement('div');
    h.className = 'hint';
    h.innerHTML = 'Add your API key in <a href="#live">Live mode</a> to run this live. The sample below stays until then.';
    out.before(h);
  }
  return true;
}

async function run(btn, out, fn) {
  if (noKey(out)) return;
  const label = btn.textContent;
  btn.disabled = true; btn.textContent = 'Running…';
  try { await fn(); }
  catch (e) { out.textContent = errText(e); }
  finally { btn.disabled = false; btn.textContent = label; }
}

function group(attr, fn) {
  const bs = $$('[' + attr + ']');
  bs.forEach(b => b.addEventListener('click', () => {
    bs.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    fn(b.getAttribute(attr));
  }));
}

// Copy buttons
for (const p of $$('.cb pre')) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = 'Copy';
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(p.innerText); b.textContent = 'Copied'; }
    catch (e) { b.textContent = 'Select and copy'; }
    setTimeout(() => { b.textContent = 'Copy'; }, 1500);
  });
  p.parentNode.appendChild(b);
}

// ---------- Models ----------
const WORDS = [['Compass', 3.0], ['Hub', 2.6], ['Handbook', 2.2], ['Atlas', 1.6], ['Lighthouse', 0.8], ['Bob', -0.5]];
function drawTemp() {
  const t = +$('#tmp').value;
  $('#tmpv').textContent = t.toFixed(1);
  const e = WORDS.map(([w, l]) => [w, Math.exp(l / t)]);
  const sum = e.reduce((a, [, v]) => a + v, 0);
  $('#bars').innerHTML = e.map(([w, v]) => {
    const p = v / sum * 100;
    return `<div class="bar"><span>${w}</span><i style="width:${Math.max(p, 0.5)}%"></i><em>${p.toFixed(p < 1 ? 1 : 0)}%</em></div>`;
  }).join('');
}
$('#tmp').addEventListener('input', drawTemp);
drawTemp();

$('#m-run').addEventListener('click', e => {
  const out = $('#m-out');
  run(e.currentTarget, out, async () => {
    const temperature = Math.min(+$('#tmp').value, 1);
    out.textContent = `Calling 3 times at temperature ${temperature}…`;
    const ask = () => claude({ temperature, max_tokens: 30, messages: [{ role: 'user', content: 'Suggest one short name for a team wiki. Reply with the name only.' }] });
    const rs = await Promise.all([ask(), ask(), ask()]);
    out.textContent = `temperature ${temperature}:\n` + rs.map((d, i) => `${i + 1}. ${textOf(d)}`).join('\n');
  });
});

// ---------- Messages ----------
$('#sy-run').addEventListener('click', e => {
  const out = $('#sy-out');
  run(e.currentTarget, out, async () => {
    out.textContent = 'Calling…';
    const d = await claude({
      system: $('#sy-in').value + '\n\nHandbook:\n' + HANDBOOK,
      messages: [{ role: 'user', content: $('#hu-in').value }],
    });
    out.textContent = textOf(d) + `\n\n(usage: ${d.usage.input_tokens} in, ${d.usage.output_tokens} out)`;
  });
});

// ---------- Prompt templates ----------
const fillSelect = sel => {
  sel.innerHTML = SECTIONS.map((s, i) => `<option value="${i}">${esc(s.title)}</option>`).join('');
};
fillSelect($('#pr-sec'));
$('#pr-sec').value = String(SECTIONS.findIndex(s => s.title === 'Expenses'));
const promptParts = () => {
  const s = SECTIONS[+$('#pr-sec').value];
  return { system: 'Answer only from this handbook text:\n' + s.text, human: $('#pr-q').value || '{question}' };
};
function renderPrompt() {
  const p = promptParts();
  $('#pr-render').textContent = `SystemMessage:\n${p.system}\n\nHumanMessage:\n${p.human}`;
}
$('#pr-sec').addEventListener('change', renderPrompt);
$('#pr-q').addEventListener('input', renderPrompt);
renderPrompt();
$('#pr-run').addEventListener('click', e => {
  const out = $('#pr-out');
  run(e.currentTarget, out, async () => {
    out.textContent = 'Calling…';
    const p = promptParts();
    const d = await claude({ system: p.system, messages: [{ role: 'user', content: p.human }] });
    out.textContent = textOf(d);
  });
});

// ---------- Output parsers ----------
const PARSE_SAMPLES = {
  good: '{"answer": "No. Meals are covered up to 400 DKK a day.", "section": "Expenses", "confident": true}',
  bad: 'Here is your JSON:\n{"answer": "No. Meals are covered up to 400 DKK a day.", "section": "Expenses", "confident": true}\nLet me know if you need more!',
};
// A strict parser, like a JSON parser that expects only JSON.
function strictParse(raw) {
  let t = raw.trim();
  const fence = t.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  if (fence) t = fence[1];
  const v = JSON.parse(t);
  const ok = v && typeof v.answer === 'string' && typeof v.section === 'string' && typeof v.confident === 'boolean';
  if (!ok) throw new Error('JSON does not match the Answer schema');
  return v;
}
function showParse(raw) {
  $('#pa-raw').textContent = raw;
  try {
    const v = strictParse(raw);
    $('#pa-val').innerHTML = `<span class="ok">Parsed OK</span> · type: dict\n` + esc(JSON.stringify(v, null, 1));
  } catch (err) {
    $('#pa-val').innerHTML = `<span class="bad">OutputParserException</span>\n` + esc(err.message);
  }
}
group('data-p', k => showParse(PARSE_SAMPLES[k]));
showParse(PARSE_SAMPLES.good);
const FORMAT_INSTRUCTIONS = 'The output should be formatted as a JSON instance that conforms to this schema:\n{"answer": "string, short answer for the employee", "section": "string, handbook section used", "confident": "boolean, false if the handbook does not say"}\nReturn only the JSON.';
$('#pa-run').addEventListener('click', e => {
  const out = $('#pa-val');
  run(e.currentTarget, out, async () => {
    $('#pa-raw').textContent = 'Calling…'; out.textContent = '';
    $$('[data-p]').forEach(x => x.setAttribute('aria-pressed', 'false'));
    const d = await claude({
      system: `Answer from the handbook.\n${FORMAT_INSTRUCTIONS}\n\n${HANDBOOK}`,
      messages: [{ role: 'user', content: $('#pa-q').value }],
    });
    showParse(textOf(d));
  });
});

// ---------- Loaders ----------
function setDocs(docs) {
  S.docs = docs;
  $('#ld-docs').innerHTML = docs.map((d, i) =>
    `<div class="doc"><b>docs[${i}]</b>page_content: "${esc(d.text.slice(0, 110).replace(/\s+/g, ' '))}…"<br><span>metadata: ${esc(JSON.stringify(d.meta))}</span></div>`
  ).join('') + `<p class="note" style="margin:4px 0 0">len(docs) = ${docs.length} · ${docs.reduce((a, d) => a + d.text.length, 0)} characters</p>`;
  split();
  findHits();
}
const LOADS = {
  txt: () => [{ text: HANDBOOK, meta: { source: 'handbook.md' } }],
  pdf: () => {
    const per = Math.ceil(SECTIONS.length / 3);
    return [0, 1, 2].map(p => ({
      text: SECTIONS.slice(p * per, p * per + per).map(s => s.title + '\n' + s.text).join('\n\n'),
      meta: { source: 'handbook.pdf', page: p },
    }));
  },
};
group('data-l', k => setDocs(LOADS[k]()));
$('#ld-file').addEventListener('change', async e => {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  if (f.size > 2_000_000) { $('#ld-docs').textContent = 'That file is larger than 2 MB. Use a smaller text file.'; return; }
  const text = await f.text();
  $$('[data-l]').forEach(x => x.setAttribute('aria-pressed', 'false'));
  setDocs([{ text, meta: { source: f.name } }]);
});

// ---------- Splitter (simplified RecursiveCharacterTextSplitter) ----------
function pieces(t, size, seps) {
  if (t.length <= size) return [t];
  if (!seps.length) { const out = []; for (let i = 0; i < t.length; i += size) out.push(t.slice(i, i + size)); return out; }
  return t.split(seps[0]).filter(x => x.trim()).flatMap(p => pieces(p.trim(), size, seps.slice(1)));
}
function rsplit(text, size, overlap) {
  const ps = pieces(text, size, ['\n\n', '\n', ' ']);
  const out = []; let cur = [], len = 0;
  const lenOf = arr => arr.reduce((a, p) => a + p.length, 0) + Math.max(arr.length - 1, 0);
  for (const p of ps) {
    if (cur.length && len + 1 + p.length > size) {
      out.push(cur.join(' '));
      while (cur.length && (lenOf(cur) > overlap || lenOf(cur) + 1 + p.length > size)) cur.shift();
    }
    cur.push(p); len = lenOf(cur);
  }
  if (cur.length) out.push(cur.join(' '));
  return out;
}
function split() {
  const size = +$('#cs').value, ov = Math.min(+$('#co').value, size - 20);
  $('#csv').textContent = size; $('#cov').textContent = ov;
  S.chunks = S.docs.flatMap(d => rsplit(d.text, size, ov).map(t => ({ text: t, meta: d.meta })));
  $('#sp-n').textContent = `${S.chunks.length} chunks from ${S.docs.length} Document${S.docs.length === 1 ? '' : 's'}`;
  $('#sp-list').innerHTML = S.chunks.slice(0, 6).map((c, i) =>
    `<div class="k${i % 2}"><small>chunks[${i}] · ${c.text.length} chars · ${esc(JSON.stringify(c.meta))}</small>${esc(c.text)}</div>`
  ).join('');
}
$('#cs').addEventListener('input', () => { split(); findHits(); });
$('#co').addEventListener('input', () => { split(); findHits(); });

// ---------- Vector store toy map ----------
const PTS = [['25 vacation days a year', 70, 60], ['Unused days move to next year', 120, 95], ['Tell your lead when sick', 60, 130],
  ['Meals up to 400 DKK', 290, 55], ['Ask before 2,000 DKK', 335, 100], ['8,000 DKK learning budget', 300, 140],
  ['Home up to 3 days a week', 120, 215], ['Two-factor sign-in', 310, 215]];
const QS = { 'time off': [95, 85], 'money': [315, 90], 'working from home': [140, 195] };
function vsearch(q) {
  const [qx, qy] = QS[q];
  const r = PTS.map(([t, x, y]) => [t, x, y, Math.hypot(x - qx, y - qy)]).sort((a, b) => a[3] - b[3]);
  const top = r.slice(0, 2).map(a => a[0]);
  $('#vmap').innerHTML = PTS.map(([t, x, y]) => {
    const hit = top.includes(t);
    return `${hit ? `<line x1="${qx}" y1="${qy}" x2="${x}" y2="${y}" stroke="#00a86b" stroke-width="2"/>` : ''}<circle cx="${x}" cy="${y}" r="7" fill="${hit ? '#00a86b' : 'none'}" stroke="currentColor" stroke-width="1.5"/>`;
  }).join('') + `<rect x="${qx - 8}" y="${qy - 8}" width="16" height="16" fill="#ffd6e0" stroke="#5b1730" stroke-width="2"/><text x="10" y="250">Square = your question. Filled = the 2 nearest chunks.</text>`;
  $('#vres').innerHTML = r.slice(0, 2).map(([t, , , d], i) => `<div><b>${i + 1}.</b> ${esc(t)} <span style="color:var(--mute)">· distance ${Math.round(d)}</span></div>`).join('');
}
$('#v-btn').innerHTML = Object.keys(QS).map((k, i) => `<button type="button" data-q="${esc(k)}" aria-pressed="${i === 0}">"${esc(k)}"</button>`).join('');
group('data-q', vsearch);
vsearch('time off');

// ---------- Retriever: TF-IDF over the current chunks ----------
const STOP = new Set('a an and are as at be before by can do does for from get go how i if in is it its me must my of on or our than that the their then there this to up we what when where which who why will with you your'.split(' '));
const toks = t => (t.toLowerCase().match(/[a-z0-9æøå]+/g) || []).filter(w => !STOP.has(w)).map(w => w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w);
function retrieve(q, k = 3) {
  const docs = S.chunks.map(c => toks(c.text));
  const N = docs.length || 1;
  const df = new Map();
  docs.forEach(ws => new Set(ws).forEach(w => df.set(w, (df.get(w) || 0) + 1)));
  const qs = [...new Set(toks(q))];
  return S.chunks.map((c, i) => {
    const ws = docs[i];
    const score = qs.reduce((a, w) => {
      const tf = ws.filter(x => x === w).length;
      return a + (tf ? (tf / Math.sqrt(ws.length)) * Math.log(1 + N / (df.get(w) || 1)) : 0);
    }, 0);
    return { ...c, score };
  }).filter(c => c.score > 0).sort((a, b) => b.score - a.score).slice(0, k);
}
function findHits() {
  const hits = retrieve($('#rq').value);
  $('#r-hits').innerHTML = hits.length
    ? hits.map((h, i) => `<div class="hit"><small>${i + 1} · score ${h.score.toFixed(2)} · ${esc(JSON.stringify(h.meta))}</small>${esc(h.text)}</div>`).join('')
    : '<div class="hit">No chunk shares a word with the question. An embedding search could still find one.</div>';
  return hits;
}
$('#r-find').addEventListener('click', findHits);
$('#rq').addEventListener('keydown', e => { if (e.key === 'Enter') findHits(); });
$('#r-run').addEventListener('click', e => {
  const out = $('#r-out');
  run(e.currentTarget, out, async () => {
    const hits = findHits();
    out.textContent = 'Calling…';
    const context = hits.map(h => h.text).join('\n\n') || '(nothing found)';
    const d = await claude({
      system: 'Answer only from this handbook text. If the text does not answer the question, say so.\n\n' + context,
      messages: [{ role: 'user', content: $('#rq').value }],
    });
    out.textContent = textOf(d);
  });
});

// ---------- Memory ----------
const SAMPLE_CHAT = [
  ["Hi, I'm Maja and I started on Monday.", 'Welcome, Maja! Ask me anything about the handbook.'],
  ['What do I get as new staff?', 'You get a laptop, 1 monitor and a headset.'],
  ["What's my name?", 'Your name is Maja. You told me in your first message.'],
];
let history = [];
let sampleStep = 0;
function drawChat(note) {
  $('#chat').innerHTML = history.map(m => `<div class="${m.role === 'user' ? 'u' : 'a'}"><small>${m.role === 'user' ? 'Human' : 'AI'}</small>${esc(m.content)}</div>`).join('');
  $('#mstat').textContent = note || (history.length ? '' : 'No messages yet.');
}
drawChat();
$('#m-send').addEventListener('click', async e => {
  const btn = e.currentTarget, input = $('#m-in');
  if (!S.key) {
    if (sampleStep >= SAMPLE_CHAT.length) { drawChat('Sample finished. Add a key to chat for real, or Reset.'); return; }
    const [u, a] = SAMPLE_CHAT[sampleStep++];
    history.push({ role: 'user', content: u });
    const sent = history.length;
    history.push({ role: 'assistant', content: a });
    input.value = SAMPLE_CHAT[sampleStep] ? SAMPLE_CHAT[sampleStep][0] : '';
    drawChat(`Sample turn ${sampleStep}: the model got ${sent} message${sent === 1 ? '' : 's'}.`);
    return;
  }
  const text = input.value.trim();
  if (!text) { drawChat('Type a message first.'); return; }
  history.push({ role: 'user', content: text });
  input.value = '';
  drawChat(`Sending ${history.length} messages…`);
  btn.disabled = true;
  try {
    const d = await claude({ system: 'You are the Larkspur handbook assistant. Be brief.\n\nHandbook:\n' + HANDBOOK, messages: history });
    history.push({ role: 'assistant', content: textOf(d) });
    drawChat(`This turn sent ${history.length - 1} messages (${d.usage.input_tokens} input tokens).`);
  } catch (err) {
    history.pop();
    drawChat(errText(err));
  } finally { btn.disabled = false; }
});
$('#m-in').addEventListener('keydown', e => { if (e.key === 'Enter') $('#m-send').click(); });
$('#m-reset').addEventListener('click', () => { history = []; sampleStep = 0; $('#m-in').value = SAMPLE_CHAT[0][0]; drawChat(); });

// ---------- Chains ----------
fillSelect($('#ch-sec'));
$('#ch-sec').value = String(SECTIONS.findIndex(s => s.title === 'Security'));
const CHAIN_SAMPLE = {
  summary: 'Use the password manager and two-factor sign-in for all work accounts. Report a lost phone or laptop to IT within 1 hour, at any time.',
  checklist: '1. Save every work password in the password manager.\n2. Turn on two-factor sign-in.\n3. Lost a device? Tell IT within 1 hour.',
  post: 'Quick security check: password manager + two-factor on everything, please! Lost a laptop or phone? Ping IT within the hour, day or night.',
};
function drawChain(v) {
  const rows = [['input', `{'policy': '${v.policy.slice(0, 60)}…'}`], ['+ summary', v.summary], ['+ checklist', v.checklist], ['+ post', v.post]];
  $('#ch-steps').innerHTML = rows.map(([k, t]) => `<div class="st"><b>${k}</b>${esc(t || '…')}</div>`).join('');
}
drawChain({ policy: SECTIONS[+$('#ch-sec').value].text, ...CHAIN_SAMPLE });
$('#ch-run').addEventListener('click', e => {
  const out = $('#ch-steps');
  run(e.currentTarget, out, async () => {
    const v = { policy: SECTIONS[+$('#ch-sec').value].text };
    $('#ch-note').textContent = 'Live run: 3 calls, 1 after the other.';
    const step = async (key, prompt) => { drawChain(v); v[key] = textOf(await claude({ messages: [{ role: 'user', content: prompt }] })); drawChain(v); };
    await step('summary', `Summarize this policy in 2 sentences:\n${v.policy}`);
    await step('checklist', `Turn this into a 3-item checklist:\n${v.summary}`);
    await step('post', `Write a friendly 2-line team chat post from:\n${v.checklist}`);
  });
});

// ---------- Agent ----------
function localISO(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
const vacDay = new Date(); vacDay.setDate(vacDay.getDate() + 10);
$('#ag-q').value = `I want vacation from ${localISO(vacDay)}. Am I booking early enough?`;

const TOOLS = [
  { name: 'days_until', description: 'Number of days from today until a date in YYYY-MM-DD format.',
    input_schema: { type: 'object', properties: { day: { type: 'string', description: 'Date in YYYY-MM-DD format' } }, required: ['day'] } },
  { name: 'search_handbook', description: 'Search the team handbook and return the most relevant text.',
    input_schema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] } },
];
function runTool(name, input) {
  if (name === 'days_until') {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(input.day || ''));
    if (!m) return 'Error: use YYYY-MM-DD.';
    const target = new Date(+m[1], +m[2] - 1, +m[3]);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return String(Math.round((target - today) / 86400000));
  }
  if (name === 'search_handbook') {
    const hits = retrieve(String(input.query || ''), 2);
    return hits.map(h => h.text).join('\n\n') || 'Nothing found.';
  }
  return 'Error: unknown tool.';
}
function drawTrace(rows) {
  $('#ag-trace').innerHTML = rows.map(([c, l, v]) => `<div class="${c}"><b>${esc(l)}</b>${esc(v)}</div>`).join('');
}
drawTrace([
  ['t', 'Model', 'I need the booking rule and the number of days until the date.'],
  ['x', 'Tool call', `search_handbook(query="vacation booking")`],
  ['o', 'Tool result', 'Book vacation in the team calendar at least 2 weeks before the first day. …'],
  ['x', 'Tool call', `days_until(day="${localISO(vacDay)}")`],
  ['o', 'Tool result', '10'],
  ['f', 'Final answer', 'No. The rule is at least 2 weeks (14 days) ahead, and your vacation starts in 10 days. Talk to your lead now.'],
]);
$('#ag-run').addEventListener('click', e => {
  const out = $('#ag-trace');
  run(e.currentTarget, out, async () => {
    const rows = [];
    const messages = [{ role: 'user', content: $('#ag-q').value }];
    const system = `You help staff with handbook questions. Use the tools; do not do date arithmetic yourself. Today is ${localISO(new Date())}.`;
    $('#ag-note').textContent = 'Live run. The tools run here in your browser; only their results go back to Claude.';
    drawTrace([['t', 'Model', 'Thinking…']]);
    for (let turn = 0; turn < 6; turn++) {
      const d = await claude({ system, tools: TOOLS, messages, max_tokens: 600 });
      messages.push({ role: 'assistant', content: d.content });
      const calls = d.content.filter(b => b.type === 'tool_use');
      const said = textOf(d);
      if (!calls.length) { rows.push(['f', 'Final answer', said]); drawTrace(rows); return; }
      if (said) rows.push(['t', 'Model', said]);
      const results = calls.map(c => {
        const r = runTool(c.name, c.input || {});
        rows.push(['x', 'Tool call', `${c.name}(${Object.entries(c.input || {}).map(([k, v]) => `${k}="${v}"`).join(', ')})`]);
        rows.push(['o', 'Tool result', r]);
        return { type: 'tool_result', tool_use_id: c.id, content: r };
      });
      messages.push({ role: 'user', content: results });
      drawTrace(rows.concat([['t', 'Model', 'Thinking…']]));
    }
    rows.push(['o', 'Stopped', 'The agent used 6 turns without an answer, so the loop stopped. Always cap agent loops.']);
    drawTrace(rows);
  });
});

// Start: load the sample handbook (this also fills the splitter and retriever).
setDocs(LOADS.txt());
}
