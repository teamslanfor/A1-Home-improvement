/* A1 Home Improvements – scripted chat assistant (no AI service, no dependencies). */
(function () {
  'use strict';
  const S = window.SITE || {};
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const css = `
  .lt-btn{position:fixed;right:18px;bottom:18px;z-index:70;display:flex;align-items:center;gap:10px;padding:8px 20px 8px 8px;border:0;border-radius:999px;background:#1c2430;color:#fff;font:800 .95rem 'Archivo',system-ui,sans-serif;cursor:pointer;box-shadow:0 14px 30px -12px rgba(28,36,48,.6);transition:transform .35s cubic-bezier(.22,.7,.2,1),box-shadow .35s}
  .lt-btn:hover{transform:translateY(-3px);box-shadow:0 18px 34px -12px rgba(28,36,48,.7)}
  .lt-btn i{width:40px;height:40px;border-radius:50%;background:#ffe6b3;display:grid;place-items:center;font-style:normal;font-size:1.3rem}
  .lt-panel{position:fixed;right:18px;bottom:90px;z-index:71;width:min(370px,calc(100vw - 36px));height:min(540px,calc(100vh - 120px));background:#fff;border-radius:24px;box-shadow:0 30px 70px -24px rgba(43,27,46,.55);display:flex;flex-direction:column;overflow:hidden;transform:translateY(16px) scale(.97);opacity:0;pointer-events:none;transition:all .35s cubic-bezier(.22,.7,.2,1)}
  .lt-panel.open{transform:none;opacity:1;pointer-events:auto}
  .lt-head{background:#1c2430;color:#fff;padding:15px 18px;display:flex;align-items:center;gap:12px}
  .lt-head b{display:block;font:800 1.15rem 'Archivo',system-ui,sans-serif}
  .lt-head small{color:#ffe6b3;font-size:.78rem}
  .lt-head .x{margin-left:auto;background:rgba(255,255,255,.15);border:0;color:#fff;width:34px;height:34px;border-radius:50%;cursor:pointer;font-size:1rem}
  .lt-body{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px;background:#f6f4f0}
  .lt-m{max-width:86%;padding:10px 14px;border-radius:18px;font-size:.93rem;line-height:1.5;white-space:pre-line;animation:ltIn .35s ease both}
  .lt-m a{color:#1c2430;font-weight:800}
  .lt-bot{background:#fff;border:1px solid #e2ded6;border-bottom-left-radius:5px;color:#3b3040}
  .lt-me{align-self:flex-end;background:#1c2430;color:#fff;border-bottom-right-radius:5px}
  .lt-chips{display:flex;flex-wrap:wrap;gap:6px;padding:0 16px 10px;background:#f6f4f0}
  .lt-chips button{border:2px solid #1c2430;background:#fff;color:#1c2430;border-radius:999px;padding:5px 12px;font:700 .82rem 'Inter',system-ui,sans-serif;cursor:pointer;transition:all .25s}
  .lt-chips button:hover{background:#1c2430;color:#ffe6b3}
  .lt-form{display:flex;gap:8px;padding:12px;border-top:1px solid #e2ded6;background:#fff}
  .lt-form input{flex:1;min-width:0;border:2px solid #e2ded6;border-radius:14px;padding:10px 14px;font:inherit;font-size:.94rem}
  .lt-form input:focus{outline:none;border-color:#1c2430}
  .lt-form button{width:44px;height:44px;border-radius:14px;border:0;background:#1c2430;color:#fff;cursor:pointer;display:grid;place-items:center}
  .lt-form svg{width:18px;height:18px}
  .lt-typing{display:inline-flex;gap:4px}.lt-typing span{width:6px;height:6px;border-radius:50%;background:#c9b8cc;animation:ltDot 1s infinite}.lt-typing span:nth-child(2){animation-delay:.15s}.lt-typing span:nth-child(3){animation-delay:.3s}
  @keyframes ltIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
  @keyframes ltDot{0%,80%,100%{opacity:.3}40%{opacity:1}}
  @media (max-width:640px){.lt-btn span{display:none}.lt-btn{padding:6px;bottom:88px;right:14px}.lt-panel{bottom:150px;right:14px;height:min(500px,calc(100vh - 180px))}}
  @media (prefers-reduced-motion:reduce){.lt-m,.lt-panel{animation:none;transition:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const sendI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/></svg>';
  const root = document.createElement('div');
  root.innerHTML = `
  <button class="lt-btn" aria-expanded="false" aria-controls="lt-panel"><i aria-hidden="true">🔨</i><span>Ask A1</span></button>
  <section class="lt-panel" id="lt-panel" role="dialog" aria-label="Chat with A1 Home Improvements">
    <div class="lt-head"><div><b>A1 Home Improvements</b><small>Automated assistant · set answers</small></div><button class="x" aria-label="Close chat">✕</button></div>
    <div class="lt-body" aria-live="polite"></div>
    <div class="lt-chips"></div>
    <form class="lt-form"><label class="sr-only" for="lt-in">Type your message</label><input id="lt-in" autocomplete="off" placeholder="Ask about a job, areas, quotes…" maxlength="300"><button aria-label="Send">${sendI}</button></form>
  </section>`;
  document.body.appendChild(root);
  const btn = root.querySelector('.lt-btn'), panel = root.querySelector('.lt-panel'), body = root.querySelector('.lt-body'),
    chipBox = root.querySelector('.lt-chips'), form = root.querySelector('.lt-form'), input = root.querySelector('#lt-in');
  let started = false, busy = false;
  const add = (h, who = 'bot') => { const m = document.createElement('div'); m.className = 'lt-m lt-' + who; m.innerHTML = h; body.appendChild(m); body.scrollTop = body.scrollHeight; return m; };
  const say = (h, w = 420) => new Promise((r) => { const tp = add('<span class="lt-typing"><span></span><span></span><span></span></span>'); setTimeout(() => { tp.innerHTML = h; body.scrollTop = body.scrollHeight; r(); }, w); });
  const chips = (l) => { chipBox.innerHTML = ''; l.forEach((c) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = c; b.onclick = () => handle(c); chipBox.appendChild(b); }); };
  const MAIN = ['Get a free quote', 'Services', 'Areas we cover', 'Landlords', 'Contact'];
  const tel = () => `<a href="${S.phoneHref}">${S.phone}</a>`;
  const wa = (t) => `<a href="https://wa.me/${S.whatsapp}?text=${encodeURIComponent(t || 'Hi A1 Home Improvements! I’d like a quote for ')}" target="_blank" rel="noopener">WhatsApp</a>`;
  const contact = () => `📞 ${tel()}\n💬 ${wa()}`;
  const intents = [
    { re: /urgent|emergenc|leak|burst|asap|today|storm|flood/i, run: () => say(`For anything urgent, like a leaking roof or storm damage, please call ${tel()} so we can tell you how soon we can get to you.`).then(() => chips(MAIN)) },
    { re: /quote|price|cost|how much|estimate|£|free/i, run: () => say(`Quotes are free and with no obligation. Use our <a href="quote.html">3-step quote form</a> (it opens WhatsApp with everything written out) or send photos on ${wa()}.`).then(() => chips(['Services', 'Areas we cover'])) },
    { re: /landlord|letting|tenant|rental|agent|hmo|void|property manag/i, run: () => say(`We help landlords and letting agents with repairs between tenants, maintenance jobs and refreshes. <a href="services.html?tab=landlords">Landlord services</a>`).then(() => chips(['Get a free quote', 'Contact'])) },
    { re: /roof|gutter|chimney|slate|tile|fascia|soffit|downpipe/i, run: () => say(`Roofing and guttering: repairs, slipped tiles, gutters, downpipes, fascias and soffits. <a href="quote.html?service=roofing">Get a roofing quote</a>`).then(() => chips(MAIN)) },
    { re: /kitchen|bathroom|shower|tiling|tiler|flooring|floor|plaster|paint|decorat|carpent|joinery|door|fence|patio|brick|point|damp|insulat/i, run: () => say(`We cover inside and outside jobs: kitchens, bathrooms, tiling, flooring, plastering, decorating, carpentry, brickwork, fencing and damp. <a href="services.html">All services</a>`).then(() => chips(['Get a free quote', 'Areas we cover'])) },
    { re: /area|where|cover|leeds|bradford|shipley|pudsey|horsforth|keighley|bingley|halifax|wakefield|location/i, run: () => say(`We cover Leeds, Bradford and the towns in between. Not sure if you’re in our area? Call ${tel()} or put your postcode in the <a href="quote.html">quote form</a>.`).then(() => chips(MAIN)) },
    { re: /insur|guarantee|warrant|qualif|trust|review/i, run: () => say(`Ask us about insurance and guarantees when you request your quote, and we’ll talk you through it.`).then(() => chips(MAIN)) },
    { re: /service|what do you do|jobs|help with/i, run: () => say(`Roofing &amp; guttering, brickwork, fencing &amp; patios, kitchens, bathrooms, tiling, flooring, plastering, painting &amp; decorating, carpentry and general property maintenance. <a href="services.html">See services</a>`).then(() => chips(['Get a free quote', 'Landlords'])) },
    { re: /contact|phone|call|number|whatsapp|text|message|facebook/i, run: () => say(`You can reach us here:\n${contact()}`).then(() => chips(MAIN)) },
    { re: /^(hi|hello|hey|hiya|now then|ey up|good (morning|afternoon|evening))\b/i, run: () => say('Now then! What can we help you with?').then(() => chips(MAIN)) },
    { re: /thank|cheers|ta\b|great|perfect/i, run: () => say('Cheers! Speak soon. 🔨').then(() => chips(MAIN)) },
  ];
  async function handle(text) {
    if (busy || !text.trim()) return;
    busy = true; add(esc(text), 'me');
    try {
      const map = { 'Get a free quote': 'quote', 'Services': 'services', 'Areas we cover': 'areas', 'Landlords': 'landlord', 'Emergencies': 'urgent', 'Contact': 'contact' };
      const q = map[text] || text, hit = intents.find((i) => i.re.test(q));
      if (hit) { await hit.run(); return; }
      await say(`I don’t have a set answer for that one, but we can help:\n${contact()}`); chips(MAIN);
    } finally { busy = false; }
  }
  const open = async (s) => {
    panel.classList.toggle('open', s); btn.setAttribute('aria-expanded', String(s));
    if (s) { input.focus(); if (!started) { started = true; await say('Hi! Welcome to <strong>A1 Home Improvements</strong>, Leeds &amp; Bradford Property Services. Tell me about your job, or ask about services, areas or quotes.', 300); chips(MAIN); } }
  };
  btn.addEventListener('click', () => open(!panel.classList.contains('open')));
  root.querySelector('.x').addEventListener('click', () => open(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('open')) open(false); });
  form.addEventListener('submit', (e) => { e.preventDefault(); const v = input.value; input.value = ''; handle(v); });
})();
