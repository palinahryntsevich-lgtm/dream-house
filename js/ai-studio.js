// AI Studio. All AI calls go to our own server; no keys exist in the browser.
let sTab = 'design', versions = [], reference = null, formValues = {};
const busy = { image: false, chat: false };
let imageError = '', imageNote = '', chatNote = '', service = null;

async function api(url, data) {
  let r;
  try { r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); }
  catch { throw new Error('No connection to the server. Check your internet and try again.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Server error ' + r.status);
  return j;
}
async function status() {
  if (service) return service;
  try { const r = await fetch('/api/status'); if (!r.ok) throw 0; service = await r.json(); return service; }
  catch { return { chat: false, image: false, offline: true }; }
}

// Shrinks a picture below 512 px (the image model's limit for references).
function shrink(src) {
  return new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 504 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      ok(c.toDataURL('image/jpeg', 0.88));
    };
    img.onerror = () => no(new Error('This photo format is not supported. Please use JPG or PNG.'));
    img.src = src;
  });
}

const FEEDBACK_BUTTONS = [['More modern', 'Make it more modern'], ['More luxurious', 'Make it more luxurious'], ['More affordable', 'Use more affordable materials and furniture'], ['Change colors', 'Change the color palette'], ['Change furniture', 'Change the furniture']];
const FIELDS = ['rt', 'st', 'm2', 'dim', 'bd', 'col', 'fu', 'rq'];

function buildPrompt(f, hasPhoto) {
  const parts = [`Photorealistic ${f.rt === 'House exterior' ? 'architectural photograph of a house exterior' : 'interior design photograph of a ' + f.rt.toLowerCase()} in ${f.st} style`];
  if (f.m2) parts.push(`area ${f.m2} square metres`);
  if (f.dim) parts.push('dimensions: ' + f.dim);
  if (f.bd) parts.push(`furnishing suited to a budget of about ${f.bd} euros`);
  if (f.col) parts.push('color palette: ' + f.col);
  if (f.fu) parts.push('furniture: ' + f.fu);
  if (f.rq) parts.push('requirements: ' + f.rq);
  return (hasPhoto ? 'Use image 0 as the visual reference and keep its layout and architecture. ' : '') + parts.join(', ') + '. Natural light, realistic materials, wide-angle view, no text.';
}

R.studio = async function () {
  const m = await status();
  if (page !== 'studio') return;
  const warn = m.offline ? 'The server cannot be reached. Reload the page in a minute.'
    : !m.chat && !m.image ? 'AI is not configured on this server yet.'
    : !m.chat ? 'The assistant is not configured yet.' : !m.image ? 'Image generation is not configured yet.' : '';
  $('#main').innerHTML = `<h1>AI Studio</h1>${warn ? `<p class="card" role="alert">▲ ${warn}</p>` : ''}
<div class="row" role="group" aria-label="Studio tools"><button class="btn ${sTab === 'design' ? '' : 'alt'}" data-t="design" aria-pressed="${sTab === 'design'}">Design generator</button><button class="btn ${sTab === 'chat' ? '' : 'alt'}" data-t="chat" aria-pressed="${sTab === 'chat'}">Ask the assistant</button></div><br><div id="sb"></div>`;
  $('#main').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { sTab = b.dataset.t; R.studio(); });
  sTab === 'design' ? design() : chat();
};

function design() {
  const options = (list, id) => list.map(x => `<option ${formValues[id] === x ? 'selected' : ''}>${x}</option>`).join('');
  const val = (id, d = '') => esc(formValues[id] ?? d);
  $('#sb').innerHTML = `<form class="card" id="sf">
<div class="row"><div class="col"><label for="rt">Room</label><select id="rt">${options(['Living room', 'Kitchen', 'Bathroom', 'Bedroom', 'Terrace', 'Garden', 'Office', 'House exterior'], 'rt')}</select></div><div class="col"><label for="st">Style</label><select id="st">${options(['Modern', 'Scandinavian', 'Classic', 'Industrial', 'Japandi', 'Minimalist'], 'st')}</select></div></div>
<div class="row"><div class="col"><label for="m2">Area (m²)</label><input id="m2" type="number" min="1" value="${val('m2', 25)}"></div><div class="col"><label for="bd">Budget (€)</label><input id="bd" type="number" min="0" value="${val('bd', 5000)}"></div></div>
<label for="dim">Dimensions (optional)</label><input id="dim" maxlength="100" placeholder="e.g. 5 × 4 m, ceiling 2.7 m" value="${val('dim')}">
<label for="col">Preferred colors</label><input id="col" maxlength="200" placeholder="e.g. warm white, oak, sage green" value="${val('col')}">
<label for="fu">Furniture preferences</label><input id="fu" maxlength="300" placeholder="e.g. corner sofa, low shelves" value="${val('fu')}">
<label for="rq">Describe your idea</label><textarea id="rq" rows="3" maxlength="800" placeholder="e.g. pet-friendly, big window on the left, lots of storage">${val('rq')}</textarea>
<p class="muted">Descriptions in English usually give the best images.</p>
<label for="ph">Reference photo (optional)</label><input id="ph" type="file" accept="image/*"><p class="muted">The photo is sent to the AI. Do not include people or personal details.</p><div id="pv"></div><br>
<button class="btn" id="gb">Generate image</button></form><div id="out" aria-live="polite"></div>`;
  const save = () => FIELDS.forEach(id => formValues[id] = $('#' + id).value.trim());
  $('#sf').oninput = save; save();
  $('#ph').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    const url = URL.createObjectURL(f);
    try { reference = await shrink(url); } catch (er) { reference = null; toast(er.message); }
    URL.revokeObjectURL(url); preview();
  };
  $('#sf').onsubmit = e => { e.preventDefault(); save(); generate(buildPrompt(formValues, !!reference), reference, ''); };
  preview(); output();
}
function preview() {
  const box = $('#pv'); if (!box) return;
  box.innerHTML = reference ? `<img class="ref" alt="Reference preview" src="${reference}"><br><button type="button" class="btn alt" id="rmph">Remove photo</button>` : '';
  if (reference) $('#rmph').onclick = () => { reference = null; $('#ph').value = ''; preview(); };
}

async function generate(prompt, ref, label) {
  if (busy.image) return;
  busy.image = true; imageError = ''; output();
  try {
    const r = await api('/api/image', { prompt, reference: ref });
    versions.push({ n: versions.length + 1, prompt, ref, label, img: r.image, budget: formValues.bd });
    versions = versions.slice(-6);
    imageNote = `Images left for you right now: ${r.remaining}`;
  } catch (e) { imageError = e.message; }
  busy.image = false; output();
}
async function refine(change) {
  const v = versions[versions.length - 1];
  try { generate(`Edit image 0: ${change}. Keep the same room, layout and camera angle. Photorealistic, no text.`, await shrink(v.img), change); }
  catch (e) { toast(e.message); }
}

function output() {
  const o = $('#out'); if (!o || page !== 'studio') return; // user may be on another page
  $('#gb').disabled = busy.image || !service?.image;
  let html = '';
  if (busy.image) html += '<div class="card" role="status"><span class="spinner" aria-hidden="true"></span> Generating your image… this can take up to a minute.</div>';
  if (imageError) html += `<div class="card" role="alert"><strong class="bad">Image not generated.</strong><p>${esc(imageError)}</p></div>`;
  const v = versions[versions.length - 1], p = versions[versions.length - 2];
  const pic = x => `<img class="gen" src="${x.img}" alt="Generated concept, version ${x.n}">`;
  if (v) {
    html += `<div class="card"><h3>Version ${v.n}${v.label ? ' — ' + esc(v.label) : ''}</h3>${pic(v)}<p class="muted">${esc(imageNote)}${v.budget ? ` · Your budget: ${eur(v.budget)} (your input, not a quote)` : ''}</p>
<div class="row"><a class="btn alt" download="dream-house-v${v.n}.${v.img.startsWith('data:image/png') ? 'png' : 'jpg'}" href="${v.img}">Download</a><button class="btn alt" id="again">Regenerate</button></div>
<h3 class="gap">Refine this design</h3><div class="row">${FEEDBACK_BUTTONS.map(x => `<button class="btn alt" data-fb="${x[1]}">${x[0]}</button>`).join('')}</div>
<label for="cf">Your own change</label><div class="row"><input id="cf" class="col" maxlength="500"><button class="btn" id="cs">Apply</button></div></div>`;
    if (p) html += `<h2>Compare versions ${p.n} and ${v.n}</h2><div class="grid"><div class="card"><h3>Version ${p.n}</h3>${pic(p)}</div><div class="card"><h3>Version ${v.n}</h3>${pic(v)}</div></div>`;
  }
  o.innerHTML = html;
  if (!v) return;
  $('#again').onclick = () => generate(v.prompt, v.ref, v.label);
  o.querySelectorAll('[data-fb]').forEach(b => b.onclick = () => refine(b.dataset.fb));
  $('#cs').onclick = () => { const t = $('#cf').value.trim(); t ? refine(t) : toast('Write your change first'); };
  o.querySelectorAll('button').forEach(b => b.disabled = busy.image);
}

const history_ = () => Store.get('chat', []);
function chat() {
  const names = projects().map(p => `${p.name} (budget ${p.budget})`).join(', ') || 'no projects yet';
  $('#sb').innerHTML = `<div class="card"><p class="muted">Ask about your build or renovation. Project context: ${esc(names)}.</p><div id="log" role="log" aria-live="polite" tabindex="0" aria-label="Conversation"></div><p class="muted" id="cnote"></p>
<form id="cform" class="row"><label for="msg" class="muted full">Your question</label><input id="msg" class="col" required maxlength="2000" placeholder="e.g. How do I choose insulation?"><button class="btn" id="send">Send</button><button type="button" class="btn alt" id="clr">Clear</button></form></div>`;
  $('#clr').onclick = () => { if (!busy.chat && confirm('Clear this conversation?')) { Store.set('chat', []); chatNote = ''; drawChat(); } };
  $('#cform').onsubmit = e => { e.preventDefault(); const t = $('#msg').value.trim(); if (t && !busy.chat) { $('#msg').value = ''; ask(t); } };
  drawChat();
}
function drawChat() {
  const log = $('#log'); if (!log || page !== 'studio') return;
  const h = history_();
  log.innerHTML = (h.length ? h.map(x => `<div class="bubble ${x.role}${x.error ? ' error' : ''}"><strong>${x.error ? '▲ Error' : x.role === 'user' ? 'You' : 'Assistant'}:</strong> ${esc(x.content)}</div>`).join('') : '<div class="empty">No messages yet. Ask your first question.</div>')
    + (busy.chat ? '<div class="bubble assistant"><span class="spinner" aria-hidden="true"></span> Thinking…</div>' : '');
  log.scrollTop = log.scrollHeight;
  $('#cnote').textContent = chatNote;
  $('#send').disabled = busy.chat || !service?.chat;
}
async function ask(text) {
  const h = history_().filter(x => !x.error);
  h.push({ role: 'user', content: text }); Store.set('chat', h.slice(-40));
  busy.chat = true; drawChat();
  try {
    const r = await api('/api/chat', { messages: h.slice(-12), context: { projects: projects() } });
    h.push({ role: 'assistant', content: r.text });
    chatNote = `Messages left for you right now: ${r.remaining}`;
  } catch (e) { h.push({ role: 'assistant', content: e.message, error: true }); }
  Store.set('chat', h.slice(-40)); busy.chat = false; drawChat();
}
