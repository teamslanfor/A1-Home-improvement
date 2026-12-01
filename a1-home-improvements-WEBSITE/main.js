/* A1 Home Improvements – site interactions (no dependencies).
   Quote requests: if SITE.email is set they are emailed through FormSubmit; otherwise (the default) they open
   WhatsApp with the whole request written out, with a "call us" fallback. */
(function () {
  'use strict';
  document.documentElement.classList.remove('no-js');
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const S = window.SITE || {};
  const params = new URLSearchParams(location.search);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const waUrl = (text) => `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(text)}`;

  /* Header + mobile menu */
  const hdr = $('.hdr');
  const onScroll = () => hdr && hdr.classList.toggle('scrolled', window.scrollY > 10);
  onScroll(); addEventListener('scroll', onScroll, { passive: true });
  const burger = $('.burger'), nav = $('.nav');
  if (burger && nav) {
    const close = () => { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Open menu'); document.body.style.overflow = ''; };
    burger.addEventListener('click', () => { const o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', String(o)); burger.setAttribute('aria-label', o ? 'Close menu' : 'Open menu'); document.body.style.overflow = o ? 'hidden' : ''; });
    $$('a', nav).forEach((a) => a.addEventListener('click', close));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  }

  /* Reveal on scroll – never leaves content hidden */
  const rv = $$('.rv'); const show = (el) => el.classList.add('in');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }), { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    rv.forEach((el) => io.observe(el));
    let tk = false;
    addEventListener('scroll', () => { if (!tk) { tk = true; requestAnimationFrame(() => { tk = false; rv.forEach((el) => { if (!el.classList.contains('in') && el.getBoundingClientRect().top < innerHeight) show(el); }); }); } }, { passive: true });
  } else rv.forEach(show);
  setTimeout(() => rv.forEach(show), 2500);

  /* Tabs with sliding indicator + arrow keys */
  $$('[role=tablist]').forEach((list) => {
    const tabs = $$('[role=tab]', list), ind = $('.ind', list);
    const cur = () => tabs.find((x) => x.getAttribute('aria-selected') === 'true');
    const move = (tb) => { if (ind && tb) { ind.style.width = tb.offsetWidth + 'px'; ind.style.transform = `translateX(${tb.offsetLeft}px)`; } };
    const select = (tb, focus) => {
      tabs.forEach((x) => { const on = x === tb; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; const p = document.getElementById(x.getAttribute('aria-controls')); if (p) p.hidden = !on; });
      move(tb); if (focus) tb.focus();
    };
    tabs.forEach((tb, i) => {
      tb.addEventListener('click', () => select(tb));
      tb.addEventListener('keydown', (e) => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); select(tabs[(i + k + tabs.length) % tabs.length], true); } });
    });
    select(tabs.find((x) => x.dataset.id === params.get('tab')) || cur() || tabs[0]);
    addEventListener('resize', () => move(cur())); addEventListener('load', () => move(cur()));
    if (document.fonts) document.fonts.ready.then(() => move(cur()));
  });

  /* "Tap the house": hotspots on the illustration show the matching service */
  const house = $('.house');
  if (house) {
    const spots = $$('[data-spot]', house), panel = $('.house-panel');
    const pick = (el) => {
      spots.forEach((s) => s.classList.toggle('on', s === el));
      if (!panel) return;
      $('[data-h]', panel).textContent = el.dataset.title;
      $('[data-p]', panel).textContent = el.dataset.text;
      const a = $('[data-a]', panel); a.href = `quote.html?service=${encodeURIComponent(el.dataset.spot)}`; a.textContent = `Get a quote for ${el.dataset.title.toLowerCase()}`;
      panel.classList.remove('flash'); void panel.offsetWidth; panel.classList.add('flash');
    };
    spots.forEach((s) => {
      s.addEventListener('click', () => pick(s));
      s.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(s); } });
    });
    if (spots[0]) pick(spots[0]);
  }

  /* Pre-select a service from links (?service=roofing) */
  const svc = params.get('service');
  if (svc) $$(`input[name="service"][value="${svc}"]`).forEach((r) => { r.checked = true; });
  $$('input[type=date]').forEach((d) => { const t = new Date(); t.setDate(t.getDate() + 1); d.min = t.toISOString().slice(0, 10); });

  /* Forms */
  const rules = {
    name: (v) => v.trim().length >= 2 || 'Please enter your name.',
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Please enter a valid email address.',
    phone: (v) => { const d = v.replace(/\D/g, ''); return (d.length >= 10 && d.length <= 13) || 'Please enter a valid phone number, e.g. 07476 890252.'; },
    postcode: (v) => /^[A-Za-z]{1,2}\d[A-Za-z\d]?\s*\d[A-Za-z]{2}$/.test(v.trim()) || 'Please enter a valid postcode, e.g. LS1 4AP or BD1 1HY.',
    details: (v) => v.trim().length >= 10 || 'Please describe the job in a few words (10+ characters).',
    message: (v) => v.trim().length >= 5 || 'Please tell us a little more.',
    service: () => true,
  };
  $$('form[data-send]').forEach((form) => {
    const fields = $$('input, textarea, select', form).filter((el) => rules[el.name] && el.required);
    const check = (el) => { const r = rules[el.name](el.value), box = el.closest('.f'), err = box && $('.err', box), ok = r === true; if (box) box.classList.toggle('bad', !ok); if (err) err.textContent = ok ? '' : r; el.setAttribute('aria-invalid', String(!ok)); return ok; };
    fields.forEach((el) => {
      el.addEventListener('blur', (e) => { if (e.relatedTarget && e.relatedTarget.closest('.form-foot, .wiz-nav')) return; const bx = el.closest('.f'); if (!el.value.trim() && !(bx && bx.classList.contains('bad'))) return; check(el); });
      el.addEventListener('input', () => { const bx = el.closest('.f'); if (bx && bx.classList.contains('bad')) check(el); });
    });
    const status = $('.status', form), btn = $('button[type=submit]', form);
    const firstBad = () => { const f = $('.f.bad input, .f.bad textarea, .f.bad select', form); if (f) f.focus(); };

    /* Step-by-step wizard */
    const steps = $$('.step', form);
    let at = 0;
    const bar = $('.wiz-bar span', form), label = $('[data-step-label]', form);
    const showStep = (n) => {
      at = Math.max(0, Math.min(steps.length - 1, n));
      steps.forEach((s, i) => { s.hidden = i !== at; });
      if (bar) bar.style.width = `${((at + 1) / steps.length) * 100}%`;
      if (label) label.textContent = `Step ${at + 1} of ${steps.length}: ${steps[at].dataset.title || ''}`;
      $$('[data-back]', form).forEach((b) => { b.hidden = at === 0; });
      $$('[data-next]', form).forEach((b) => { b.hidden = at === steps.length - 1; });
      if (btn && steps.length) btn.hidden = at !== steps.length - 1;
      if (steps.length && status) { status.className = 'status'; status.textContent = ''; }
      const top = form.getBoundingClientRect().top;
      if (steps.length && top < 0) form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    };
    const stepValid = () => {
      if (!steps.length) return true;
      const own = fields.filter((el) => steps[at].contains(el));
      const res = own.map(check);
      if (res.includes(false)) { firstBad(); return false; }
      return true;
    };
    if (steps.length) {
      $$('[data-next]', form).forEach((b) => b.addEventListener('click', () => { if (stepValid()) { showStep(at + 1); const f = $('input, textarea, select', steps[at]); if (f && !reduce) f.focus({ preventScroll: true }); } }));
      $$('[data-back]', form).forEach((b) => b.addEventListener('click', () => showStep(at - 1)));
      showStep(0);
    }

    const valid = () => { if (form.elements._honey && form.elements._honey.value) return false; if (fields.map(check).includes(false)) { status.className = 'status bad'; status.textContent = 'Please fix the highlighted fields and try again.'; const bad = $('.f.bad', form); const st = bad && bad.closest('.step'); if (st) showStep(steps.indexOf(st)); firstBad(); return false; } return true; };
    const summary = () => {
      const map = new Map();
      new FormData(form).forEach((v, k) => {
        if (k.startsWith('_') || typeof v !== 'string' || !v.trim()) return;
        const el = form.querySelector(`[name="${k}"]`);
        const opt = el && (el.type === 'radio' || el.type === 'checkbox') && form.querySelector(`[name="${k}"][value="${CSS.escape(v)}"]`);
        if (opt && opt.closest('label')) v = opt.closest('label').textContent.trim();
        let lab = (el && el.closest('.f') && el.closest('.f').querySelector('label, legend') || {}).textContent || k;
        lab = lab.replace(/\*|\(optional\)/g, '').trim();
        if (el && el.type === 'date') { try { v = new Date(v + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); } catch (x) {} }
        map.set(lab, map.has(lab) ? `${map.get(lab)}, ${v}` : v);
      });
      return [...map].map(([k, v]) => `*${k}:* ${v}`);
    };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!valid()) return;
      const text = `Hi A1 Home Improvements! ${form.dataset.send}\n\n${summary().join('\n')}`;
      const first = String(new FormData(form).get('name') || '').trim().split(' ')[0];
      if (!S.email) {
        window.open(waUrl(text), '_blank', 'noopener');
        status.className = 'status ok';
        status.innerHTML = `<strong>Nearly done${first ? ', ' + esc(first) : ''}!</strong> WhatsApp has opened with your request written out, so just press send. Didn’t open? <a href="${waUrl(text)}" target="_blank" rel="noopener">Open WhatsApp</a> or call <a href="${S.phoneHref}">${S.phone}</a>.`;
        status.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
        return;
      }
      const fd = new FormData(form); fd.delete('_honey');
      fd.append('_subject', `${form.dataset.send} from ${fd.get('name')} – website`); fd.append('_template', 'table'); fd.append('_captcha', 'false');
      btn.disabled = true; form.classList.add('loading');
      try {
        const res = await fetch(`https://formsubmit.co/ajax/${S.email}`, { method: 'POST', headers: { Accept: 'application/json' }, body: fd });
        const j = await res.json().catch(() => ({}));
        if (!res.ok || String(j.success) === 'false') throw new Error('send');
        form.reset(); $$('.f.bad', form).forEach((b) => b.classList.remove('bad')); if (steps.length) showStep(0);
        status.className = 'status ok'; status.innerHTML = `<strong>Thanks${first ? ', ' + esc(first) : ''}!</strong> Your request has been sent. We’ll be in touch soon.`;
      } catch (err) {
        status.className = 'status bad';
        status.innerHTML = `Sorry, that didn’t send. Please <a href="${waUrl(text)}" target="_blank" rel="noopener">send it on WhatsApp</a> or call <a href="${S.phoneHref}">${S.phone}</a>.`;
      } finally { btn.disabled = false; form.classList.remove('loading'); }
    });
  });

  /* Cookie notice + year */
  const ck = $('.cookie');
  if (ck) {
    let seen = false; try { seen = localStorage.getItem('a1-cookie-ok') === '1'; } catch (e) {}
    if (!seen) ck.hidden = false;
    $('button', ck).addEventListener('click', () => { ck.hidden = true; try { localStorage.setItem('a1-cookie-ok', '1'); } catch (e) {} });
  }
  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
})();
