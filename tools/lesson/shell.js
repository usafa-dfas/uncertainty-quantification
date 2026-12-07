/* =========================================================
   Lesson overview, "What is σ?" and the start prompt (shared by every app)
   The overview's text is in <dialog id="ovw">. Its "Try this" steps are li.step elements with
   data-scen (a SCEN name) and optional data-cfg (JSON merged into U.cfg after the scenario),
   data-plot and data-speed; .predict .q holds the question, .watch what to look for after Play.
   The app starts paused, and the prompt over the 3D views stays until Play while t = 0.
   ========================================================= */
const LS = { id: '__ID__', label: '', predict: '', watch: '', done: new Set(), scroll: 0, jumpNext: false, restore: null };
const ovw = el('ovw'), sigd = el('sigd'), ovwBody = el('ovwBody'), cue = el('startCue');
const OVW_HIDE = 'uq-overview-hide:' + LS.id;
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } },
};
const STEPS = $$('#ovw li.step');
const SECS = $$('#ovwBody > section[data-nav]');
el('ovwNav').innerHTML = SECS.map((s) => `<a href="#${s.id}" data-sec="${s.id}">${s.dataset.nav}</a>`).join('');
const navLinks = $$('#ovwNav a');
function ovwScrollTo(node, smooth) { if (node) ovwBody.scrollTo({ top: Math.max(0, node.offsetTop - 10), behavior: smooth && !reduceMotion ? 'smooth' : 'auto' }); }
navLinks.forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); ovwScrollTo(el(a.dataset.sec), true); }));
function spy() {
  if (!SECS.length) return;
  const y = ovwBody.scrollTop + 60; let cur = SECS[0];
  for (const s of SECS) if (s.offsetTop <= y) cur = s;
  if (ovwBody.scrollTop + ovwBody.clientHeight >= ovwBody.scrollHeight - 4) cur = SECS[SECS.length - 1];
  navLinks.forEach((a) => { const on = a.dataset.sec === cur.id; if (a.classList.contains('on') !== on) { a.classList.toggle('on', on); if (on) a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } });
}
ovwBody.addEventListener('scroll', spy, { passive: true });
function markSteps() {
  const next = STEPS.findIndex((s, i) => !LS.done.has(i));
  STEPS.forEach((s, i) => { s.classList.toggle('done', LS.done.has(i)); s.classList.toggle('next', LS.done.size > 0 && i === next); });
  return next;
}
function openOverview(sec) {
  if (sigd.open) sigd.close();
  setPlaying(false);
  const next = markSteps();
  if (!ovw.open) ovw.showModal();
  if (sec) ovwScrollTo(el(sec));
  else if (LS.jumpNext && next >= 0) ovwScrollTo(STEPS[next]);
  else ovwBody.scrollTop = LS.scroll;
  LS.jumpNext = false;
  spy(); lessonTick();
}
function closeOverview() { if (ovw.open) ovw.close(); }
ovw.addEventListener('close', () => {
  LS.scroll = ovwBody.scrollTop;
  if (document.activeElement === el('lessonBtn')) document.activeElement.blur();   // so Space then plays
  lessonTick();
});
ovw.addEventListener('click', (e) => { if (e.target === ovw) ovw.close(); });
sigd.addEventListener('click', (e) => { if (e.target === sigd) sigd.close(); });
$$('dialog [data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));
el('lessonBtn').addEventListener('click', () => openOverview());
el('ovwShow').checked = store.get(OVW_HIDE) !== '1';
el('ovwShow').addEventListener('change', (e) => store.set(OVW_HIDE, e.target.checked ? null : '1'));
el('ovwPrint').addEventListener('click', () => window.print());
$$('[data-sig]').forEach((b) => b.addEventListener('click', () => { if (!sigd.open) sigd.showModal(); }));
sigd.addEventListener('close', () => { if (document.activeElement === el('sigBtn')) document.activeElement.blur(); });
// key terms: the rail's list, shown again in the overview
const termsSrc = document.querySelector('.analysis details.terms dl');
if (termsSrc && el('ovwTerms')) el('ovwTerms').appendChild(termsSrc.cloneNode(true));
// check-your-understanding questions: data-ans is the index of the right option
$$('#ovw .quiz').forEach((q) => {
  const opts = Array.from(q.querySelectorAll('.opt')), ans = +q.dataset.ans, why = q.querySelector('.why');
  // one span per option, so inline math (<i>, <sub>) stays in the text column of the option's grid
  opts.forEach((o) => { if (!o.querySelector(':scope > .ot')) { const sp = document.createElement('span'); sp.className = 'ot'; while (o.firstChild) sp.appendChild(o.firstChild); o.appendChild(sp); } });
  opts.forEach((o, i) => o.addEventListener('click', () => {
    opts.forEach((p, j) => { p.classList.toggle('right', j === ans); p.classList.toggle('wrong', j === i && i !== ans); p.disabled = true; });
    why.querySelector('.verdict').textContent = i === ans ? 'Right.' : 'Not quite.';
    why.hidden = false;
  }));
});
// "Try this" steps
STEPS.forEach((s, i) => {
  s.insertAdjacentHTML('beforeend', '<div class="step-act"><button class="btn load" type="button" title="Set up this case, paused at t = 0, and close the overview">Load this setup</button><span class="note">Then make your prediction and press Play.</span></div>');
  s.querySelector('.load').addEventListener('click', () => loadStep(i));
});
/* a step's data-cfg overrides last only for that step: the next step or scenario gets the old values back */
function restoreCfg() { if (!LS.restore) return false; Object.assign(U.cfg, LS.restore); LS.restore = null; return true; }
function loadStep(i) {
  const s = STEPS[i], d = s.dataset;
  restoreCfg();
  applyScenario(d.scen);
  if (d.cfg) { const o = JSON.parse(d.cfg); LS.restore = JSON.parse(JSON.stringify(Object.fromEntries(Object.keys(o).map((k) => [k, U.cfg[k]])))); Object.assign(U.cfg, o); syncInputs(); rebuild(); }
  if (d.plot) { U.plot = d.plot; syncInputs(); drawPlot(); }
  if (d.speed) { U.speedLog = Math.log10(+d.speed); syncInputs(); }
  LS.done.add(i); LS.jumpNext = true;
  LS.label = 'Step ' + (i + 1);
  const q = s.querySelector('.predict .q'), w = s.querySelector('.watch');
  LS.predict = q ? q.innerHTML : '';
  LS.watch = w ? w.innerHTML : '';
  closeOverview(); setPlaying(false); lastWatch = ''; updateReadouts();
  const rw = el('regWatch'); rw.classList.remove('flash'); void rw.offsetWidth; rw.classList.add('flash');
  lessonTick();
}
// choosing a scenario by hand leaves the lesson path
$$('__SCENSEL__').forEach((b) => b.addEventListener('click', () => { LS.label = LS.predict = LS.watch = ''; lastWatch = ''; if (restoreCfg()) { syncInputs(); rebuild(); } updateReadouts(); }));
/* the line under "What is happening": the step's question until Play, then what to look for */
function lessonWatch(fallback) {
  if (LS.predict) return `<span class="lbl">${LS.label} · Predict</span>${LS.predict}`;
  return `<span class="lbl">${LS.label ? LS.label + ' · ' : ''}Try this</span>${LS.watch || fallback}`;
}
el('cuePlay').addEventListener('click', () => setPlaying(true));
el('cueOvw').addEventListener('click', () => openOverview());
let cueKey = '';
function lessonTick() {
  if (U.playing && LS.predict) LS.predict = '';
  const show = !U.playing && !!SIM && SIM.t === 0 && !ovw.open;
  if (cue.hidden === show) cue.hidden = !show;
  if (!show) return;
  const key = LS.label + '|' + LS.predict;
  if (key === cueKey) return;
  cueKey = key;
  el('cueLbl').textContent = LS.predict ? LS.label + ' · Predict' : 'Ready';
  el('cueQ').innerHTML = LS.predict || 'The simulation is paused at <span class="sym">t</span> = 0.';
  el('cueOvw').parentNode.hidden = !!LS.predict;
}
setInterval(lessonTick, 150);
