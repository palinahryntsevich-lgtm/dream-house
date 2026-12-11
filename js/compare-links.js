// DREAM HOUSE: comparison of construction companies and materials, with website links.
// Load AFTER js/app.js:  <script src="js/compare-links.js"></script>
// Prices were taken from web search results on 11 Dec 2026. Check them before relying on them.
(() => {
const CHECKED = '11 Dec 2026';
const NA = 'Not published';

const companies = [
 {id:101,n:'everhome',l:'Warsaw area',shell:'from 2 800 zł/m²',dev:'from 4 200 zł/m²',key:'from 5 500 zł/m²',vat:'Not stated',war:'5 years',url:'https://ever-home.pl/'},
 {id:102,n:'Dom Pełen Energii',l:'Warsaw area',dev:'5 000–6 200 zł/m²',vat:'Net (VAT not included)',url:'https://dompelenenergii.pl/budowa-domow-warszawa/'},
 {id:103,n:'Extradom',l:'All of Poland',dev:'from 5 500 zł/m²',vat:'Not stated',war:'Up to 10 years',url:'https://www.extradom.pl/budowa-domu-warszawa'},
 {id:104,n:'Poldom',l:'Warsaw',shell:'3 500–5 000 zł/m²',dev:'approx. 5 500–7 000 zł/m²',vat:'Not stated',url:'https://poldom.eu/ile-kosztuje-wybudowanie-domu-w-warszawie/'},
 {id:105,n:'New House',l:'Warsaw',shell:'592 057 zł (154 m² example)',dev:'1 161 239 zł (154 m² example)',key:'1 330 639 zł (154 m² example)',vat:'Gross (VAT included)',url:'https://new-house.com.pl/budowa-domu/warszawa'}
].map(x => ({...x, c:'Construction'}));

const materials = [
 {id:201,n:'URSA HOME 37 glass wool, 150 mm',b:'URSA',c:'Insulation',p:22.99,s:'Leroy Merlin',url:'https://www.leroymerlin.pl/produkty/budowa/welna-mineralna-styropian-izolacja-akustyczna/welna/welna-do-ocieplania-dachu-i-poddaszy/welna-15cm-p.html'},
 {id:202,n:'Facade EPS board, 150 mm',b:'Not stated',c:'Insulation',p:40.48,s:'Castorama',url:'https://www.castorama.pl/styropian-fasadowy-eps-150-mm-4-szt-/5903771322089_CAPL.prd'},
 {id:203,n:'Rockwool Toproll Super, 150 mm',b:'Rockwool',c:'Insulation',p:43.99,s:'Leroy Merlin',url:'https://www.leroymerlin.pl/produkty/budowa/welna-mineralna-styropian-izolacja-akustyczna/welna/welna-do-ocieplania-dachu-i-poddaszy/welna-mineralna-15-cm-p.html'},
 {id:204,n:'Oak 3-layer floorboard, 1-strip',b:'Not stated',c:'Flooring',p:99.98,s:'Castorama',url:'https://www.castorama.pl/deska-podlogowa-trojwarstwowa-dab-naturalny-1-lamelowa-0-5-m2/5906737998588_CAPL.prd'},
 {id:205,n:'Barlinek Oak Vibo floorboard, 14 mm',b:'Barlinek',c:'Flooring',p:139,s:'Leroy Merlin',url:'https://www.leroymerlin.pl/produkty/wykonczenie-wnetrz/panele-deski-parkiety/podlogi-drewniane/deski-warstwowe-p.html'},
 {id:206,n:'Glazed porcelain Dover Grey 60×60',b:'Egen',c:'Flooring',p:54.99,s:'Leroy Merlin',url:'https://www.leroymerlin.pl/produkty/wykonczenie-wnetrz/plytki-scienne-i-podlogowe/plytki-podlogowe/plytki-do-wnetrz/plytki-imitujace-kamien/gresy-60x60-p.html'},
 {id:207,n:'Glazed porcelain Bari bianco 60×60',b:'Not stated',c:'Flooring',p:49.99,s:'OBI',url:'https://www.obi.pl/search/gres%2060x60/'}
];

PROS.splice(0, PROS.length, ...companies);
MATS.splice(0, MATS.length, ...materials);

// Drop selections that point to the old demo items.
const saved = cmp();
Store.set('cmp', {pro: saved.pro.filter(i => PROS.some(p => p.id === i)), mat: saved.mat.filter(i => MATS.some(m => m.id === i))});
filter.c = ''; filter.q = ''; mCat = '';

const zl = n => n.toLocaleString('pl-PL', {minimumFractionDigits:2}) + ' zł/m²';
const link = (url, text) => `<a class="btn alt" href="${url}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;text-decoration:none">${text} ↗</a>`;
const note = `Prices seen on ${CHECKED}. They can change, so confirm on the website.`;

proCard = function (p, fav = Store.get('favs', [])) {
  const f = fav.includes(p.id);
  return `<div class="card"><h3>${p.n}</h3><p class="muted">${p.c} · ${p.l}</p><p>Developer standard:<br><strong>${p.dev}</strong></p><div class="row"><button class="btn alt" data-fav="${p.id}" aria-pressed="${f}">${f ? '★ Saved' : '☆ Save'}</button>${cBtn('pro', p.id)}${link(p.url, 'Website')}</div></div>`;
};

const oldPros = R.pros;
R.pros = function () {
  oldPros();
  const intro = $('#main p.muted'); if (intro) intro.textContent = 'Construction companies. ' + note;
  $('#q').parentElement.insertAdjacentHTML('beforeend', cBar('pro'));
};

const oldHome = R.home;
R.home = function () {
  oldHome();
  const h = [...document.querySelectorAll('#main h2')].pop();
  h.textContent = 'Construction companies';
  h.insertAdjacentHTML('afterend', `<div class="row">${cBar('pro')}</div><br>`);
};

R.materials = function () {
  const l = MATS.filter(m => !mCat || m.c === mCat);
  $('#main').innerHTML = `<h1>Materials</h1><p class="muted">${note}</p><div class="row"><select id="mc" aria-label="Category" style="flex:1"><option value="">All categories</option>${[...new Set(MATS.map(m => m.c))].map(c => `<option ${c === mCat ? 'selected' : ''}>${c}</option>`).join('')}</select>${cBar('mat')}</div><br><div class="grid">${l.map(m => `<div class="card"><h3>${m.n}</h3><p class="muted">${m.s}</p><p><strong>${zl(m.p)}</strong></p><div class="row">${cBtn('mat', m.id)}${link(m.url, 'Shop')}</div></div>`).join('')}</div>`;
  $('#mc').onchange = e => { mCat = e.target.value; R.materials(); };
  bind();
};

R.compare = function () {
  const c = cmp(), isP = cTab === 'pro';
  const items = c[cTab].map(i => (isP ? PROS : MATS).find(x => x.id === i)).filter(Boolean);
  const tabs = `<div class="row" role="group" aria-label="Compare type"><button class="btn ${isP ? '' : 'alt'}" data-tab="pro" aria-pressed="${isP}">Companies (${c.pro.length}/5)</button><button class="btn ${isP ? 'alt' : ''}" data-tab="mat" aria-pressed="${!isP}">Materials (${c.mat.length}/4)</button></div>`;
  if (items.length < 2) {
    $('#main').innerHTML = `<h1>Compare</h1>${tabs}<br><div class="empty">Pick at least 2 ${isP ? 'companies' : 'materials'} to compare.<br><br><button class="btn" data-go="${isP ? 'pros' : 'materials'}">Choose ${isP ? 'companies' : 'materials'}</button></div>`;
    bind(); return;
  }
  const lowest = x => {
    const same = items.filter(y => y.c === x.c);
    return same.length > 1 && x.p === Math.min(...same.map(y => y.p)) ? ' ✔ lowest' : '';
  };
  const rows = isP
    ? [['Location', x => x.l], ['Shell (stan surowy)', x => x.shell || NA], ['Developer standard', x => x.dev || NA], ['Turnkey (pod klucz)', x => x.key || NA], ['VAT', x => x.vat], ['Warranty', x => x.war || NA], ['Website', x => link(x.url, 'Open')]]
    : [['Category', x => x.c], ['Brand', x => x.b], ['Price', x => zl(x.p) + lowest(x)], ['Shop', x => x.s], ['Shop page', x => link(x.url, 'Open')]];
  const warn = isP ? ' What each company includes in a stage differs, so ask for a written quote.' : ' Compare products of the same type.';
  $('#main').innerHTML = `<h1>Compare</h1>${tabs}<p class="muted">${note}${warn}</p><div style="overflow-x:auto"><table class="cmp"><thead><tr><th scope="col">Criteria</th>${items.map(x => `<th scope="col">${x.n}<br><button class="btn alt" data-rm="${cTab}:${x.id}" aria-label="Remove ${x.n}">Remove</button></th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><th scope="row">${r[0]}</th>${items.map(x => `<td>${r[1](x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  bind();
};

go(page);
})();
