/* =========================================================
   Re: 건강보험 — 시연용 휴대폰 시뮬레이터
   ========================================================= */
(() => {
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fmt = (n) => Number(n).toLocaleString('ko-KR');
// '을 대신 냈습니다.' → ['을', '대신 냈습니다.']
const splitTail = (t) => { const i = t.indexOf(' '); return i < 0 ? [t, ''] : [t.slice(0, i), t.slice(i + 1)]; };
const bigNum = (amount, unit, tail, cls = '', style = '') => { const [pt, rest] = splitTail(tail); return `<div class="big ${cls}" ${style}><span class="count" data-to="${amount}">0</span><small>${unit}${pt}</small></div>${rest ? `<div class="ls-tail">${rest}</div>` : ''}`; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const haptic = (p = 8) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

const screen = $('#screen');
const homeEl = $('#home');
const lockEl = $('#lock');
const introEl = $('#intro');
const appsEl = $('#apps');
const sheetsEl = $('#sheets');
const toastEl = $('#toast');
const faceEl = $('#faceid');
const island = $('#island');
const homebar = $('#homebar');

let P = null;               // 현재 페르소나
let S = null;               // 시연 상태
let cur = null;             // 열린 앱 { id, el }
let pendingAuth = null;
let suppressClick = false;

const freshState = () => ({ authed: false, read: false, threadSeen: false, psDone: {}, opened: {}, asked: [], tab: 'inbox' });

/* ---------------- 아이콘 ---------------- */
const I = {
  back: '<svg viewBox="0 0 13 21" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M11 2 2.5 10.5 11 19"/></svg>',
  chev: '<svg width="9" height="15" viewBox="0 0 9 15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m1.5 1.5 6 6-6 6"/></svg>',
  down: '<svg width="14" height="9" viewBox="0 0 14 9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m1.5 1.5 5.5 6 5.5-6"/></svg>',
  verified: '<svg class="verified" viewBox="0 0 24 24"><path fill="currentColor" d="M12 1.5 14.6 3.4l3.2-.2 1 3.1 2.7 1.8-1 3.1 1 3.1-2.7 1.8-1 3.1-3.2-.2L12 22.5 9.4 20.6l-3.2.2-1-3.1-2.7-1.8 1-3.1-1-3.1 2.7-1.8 1-3.1 3.2.2z"/><path d="m8 12.2 2.7 2.7L16.2 9.4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  lock: '<svg viewBox="0 0 14 19" fill="currentColor"><path d="M7 0a5 5 0 0 0-5 5v3h-.5A1.5 1.5 0 0 0 0 9.5v8A1.5 1.5 0 0 0 1.5 19h11a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 12.5 8H12V5a5 5 0 0 0-5-5zm3 8H4V5a3 3 0 1 1 6 0z"/></svg>',
  unlock: '<svg viewBox="0 0 14 19" fill="currentColor"><path d="M7 0a5 5 0 0 0-5 5v1h2V5a3 3 0 0 1 6 0v3H1.5A1.5 1.5 0 0 0 0 9.5v8A1.5 1.5 0 0 0 1.5 19h11a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 12.5 8H12V5a5 5 0 0 0-5-5z"/></svg>',
  share: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M8 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-2"/></svg>',
  reply: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 6 6v5"/></svg>',
  shield: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 2.5 4 5.5v6c0 5 3.4 8.7 8 10 4.6-1.3 8-5 8-10v-6z"/><path d="m8.5 12 2.5 2.5 4.5-5" stroke-linecap="round"/></svg>',
  inbox: '<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="5.5" width="20" height="15" rx="3"/><path d="m3.5 7 9.5 7 9.5-7" stroke-linecap="round"/></svg>',
  guardTab: '<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M13 3 5 6v6.5c0 5.2 3.4 9 8 10.5 4.6-1.5 8-5.3 8-10.5V6z"/></svg>',
  chatTab: '<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 6.5A3.5 3.5 0 0 1 7.5 3h11A3.5 3.5 0 0 1 22 6.5v7a3.5 3.5 0 0 1-3.5 3.5H11l-5 4.5V17A3.5 3.5 0 0 1 4 13.5z"/><path d="M10 8.5 7.5 11l2.5 2.5M8 11h6.5a2.5 2.5 0 0 1 2.5 2.5" stroke-linecap="round"/></svg>',
  send: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V5M5.5 11.5 12 5l6.5 6.5"/></svg>',
  check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  env: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5" stroke-linecap="round"/></svg>',
  star: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.8 14.8 8.6 21.2 9.4 16.5 13.8 17.7 20.2 12 17.1 6.3 20.2 7.5 13.8 2.8 9.4 9.2 8.6z"/></svg>',
  play: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l12.5-7.5z"/></svg>',
  plus: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>',
  compose: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6"/><path d="M17.5 3.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>',
  pin: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  face: '<svg viewBox="0 0 72 72" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V12a8 8 0 0 1 8-8h8M52 4h8a8 8 0 0 1 8 8v8M68 52v8a8 8 0 0 1-8 8h-8M20 68h-8a8 8 0 0 1-8-8v-8"/><g class="scan"><path d="M24 26v5M48 26v5M36 26v14h-3"/><path d="M26 48c5.5 5 14.5 5 20 0"/></g></svg>',
  faceOk: '<svg viewBox="0 0 72 72" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="36" cy="36" r="30"/><path d="m24 37 8 8 16-18"/></svg>',
  // 앱 아이콘 글리프
  bubble: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3C6.5 3 2 6.6 2 11c0 2.5 1.4 4.7 3.7 6.2-.2 1.3-.8 2.6-1.9 3.6 2.2 0 4-.8 5.2-1.8.9.2 1.9.3 3 .3 5.5 0 10-3.6 10-8s-4.5-8-10-8z"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 2.5h8.5L19 7v14.5H6z"/><path d="M14 2.5V7h5M9 12h7M9 16h7" stroke-linecap="round"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" stroke-linecap="round"/></svg>',
  cam: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 4 7.5 6H5a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3V9a3 3 0 0 0-3-3h-2.5L15 4zm3 4.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9z"/></svg>',
  sun: '<svg viewBox="0 0 24 24"><circle cx="9" cy="9" r="4.2" fill="#FFD84D"/><path fill="#fff" d="M17.5 21H8a4.5 4.5 0 0 1-.6-9 5.5 5.5 0 0 1 10.4 1.6A3.7 3.7 0 0 1 17.5 21z"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10" stroke="#fff"/><path d="M12 6v6l4 2.5" stroke="#FF9F0A" stroke-width="2.2" stroke-linecap="round"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.6 2.5c.6 0 1.1.4 1.3 1l1.2 3.6c.2.6 0 1.2-.4 1.6l-1.6 1.4a13 13 0 0 0 6.8 6.8l1.4-1.6c.4-.5 1-.6 1.6-.4l3.6 1.2c.6.2 1 .7 1 1.3V20a2 2 0 0 1-2 2C10 22 2 14 2 4.5a2 2 0 0 1 2-2z"/></svg>',
  compass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="10"/><path fill="#FF3B30" stroke="none" d="m12 12 5.5-5.5L14 14z"/><path fill="currentColor" stroke="none" d="m12 12-5.5 5.5L10 10z"/></svg>',
  flower: '<svg viewBox="0 0 24 24"><g transform="translate(12 12)"><ellipse rx="3" ry="6.5" cy="-5" fill="#FF9F0A" opacity=".9"/><ellipse rx="3" ry="6.5" cy="-5" fill="#FF3B30" opacity=".85" transform="rotate(45)"/><ellipse rx="3" ry="6.5" cy="-5" fill="#AF52DE" opacity=".85" transform="rotate(90)"/><ellipse rx="3" ry="6.5" cy="-5" fill="#007AFF" opacity=".85" transform="rotate(135)"/><ellipse rx="3" ry="6.5" cy="-5" fill="#34C759" opacity=".85" transform="rotate(180)"/><ellipse rx="3" ry="6.5" cy="-5" fill="#5AC8FA" opacity=".85" transform="rotate(225)"/><ellipse rx="3" ry="6.5" cy="-5" fill="#FFCC00" opacity=".85" transform="rotate(270)"/><ellipse rx="3" ry="6.5" cy="-5" fill="#FF2D55" opacity=".85" transform="rotate(315)"/></g></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-8.5-5.2-8.5-11.5A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8.5 2.9C20.5 15.8 12 21 12 21z"/></svg>',
  music: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 17.5V5.8l11-2.3v11.8a3 3 0 1 1-2-2.8V7.3l-7 1.5v8.7a3 3 0 1 1-2-2.8z"/></svg>',
  bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2" stroke-linecap="round"/></svg>',
  won: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m4 5 4 14 4-11 4 11 4-14M3 10h18M3 14h18"/></svg>',
  globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c3 3 3 16 0 19M12 2.5c-3 3-3 16 0 19"/></svg>',
  ledger: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5" stroke-linecap="round"/></svg>',
};

const reMark = (size = 40) => `<span class="ic ic-nhis" style="width:${size}px;height:${size}px;border-radius:${Math.round(size * .24)}px"><span class="re-glyph" style="font-size:${Math.round(size * .4)}px">Re:</span></span>`;

/* ---------------- 시계 ---------------- */
function timeStr() {
  const d = new Date();
  let h = d.getHours() % 12; if (h === 0) h = 12;
  return `${h}:${String(d.getMinutes()).padStart(2, '0')}`;
}
function tick() { $$('[data-clock]').forEach((e) => { e.textContent = timeStr(); }); }
setInterval(tick, 5000);

/* ---------------- 상태바 테마 ---------------- */
function theme(t) { screen.classList.remove('sb-light', 'sb-dark'); screen.classList.add(t === 'dark' ? 'sb-dark' : 'sb-light'); }

/* ---------------- 소리 ---------------- */
let actx = null;
function unlockAudio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) {} }
function ding() {
  if (!actx) return;
  try {
    const t = actx.currentTime;
    [[1318.5, 0], [1760, 0.12]].forEach(([f, d]) => {
      const o = actx.createOscillator(); const g = actx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.16, t + d + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.55);
      o.connect(g); g.connect(actx.destination); o.start(t + d); o.stop(t + d + 0.6);
    });
  } catch (e) {}
}

/* ---------------- 토스트 ---------------- */
let toastT;
function toast(msg) {
  toastEl.textContent = msg; toastEl.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

/* ---------------- 인트로 ---------------- */
function renderIntro() {
  introEl.classList.remove('out', 'hide');
  const cards = Object.values(window.PERSONAS).map((p) => `
    <button class="persona" data-action="persona" data-id="${p.id}">
      <span class="av ${p.wallpaper}">${p.initial}</span>
      <span><b>${p.name}<small>${p.age}세 · ${p.kind}</small></b><p>${p.desc}</p></span>
      <span class="chev">${I.chev}</span>
    </button>`).join('');
  introEl.innerHTML = `
    <div class="intro-eyebrow">RE:BOOM 공모전 · RE:PLY 프로젝트</div>
    <div class="intro-mark"><span class="re">RE:</span>PLY</div>
    <div class="intro-sub">보험료에 답장합니다</div>
    <p class="intro-p">2027년 8월 25일. 건강보험이 처음으로 <b>매달 보험료에 답장</b>하기 시작한 세계입니다. 이 세계에 사는 한 사람의 휴대폰을 잠시 빌려 보세요.</p>
    <div class="intro-q">누구의 휴대폰을 볼까요?</div>
    ${cards}
    <div class="intro-foot">소리와 진동이 함께 나와요 · 모든 인물과 금액은 시연용 가상 데이터입니다</div>`;
  theme('light');
  homebar.classList.add('hidden');
}

async function start(id) {
  unlockAudio(); haptic(10);
  P = window.PERSONAS[id]; S = freshState();
  closeAllSheets(true); if (cur) { cur.el.remove(); cur = null; }
  renderHome(); renderLock();
  introEl.classList.add('out');
  const boot = document.createElement('div');
  boot.className = 'boot';
  boot.innerHTML = '<div class="boot-mark"><span>RE:</span>PLY</div><p>2027년 8월 25일 오전 9:00</p>';
  screen.appendChild(boot);
  await wait(1700);
  introEl.classList.add('hide');
  boot.style.opacity = '0';
  homebar.classList.remove('hidden');
  setTimeout(() => boot.remove(), 700);
  await wait(1100);
  arriveNotis();
}

/* ---------------- 잠금화면 ---------------- */
function notiHTML(n, i) {
  const ic = n.app === 'payslip' ? `<span class="ic ic-pay" style="width:38px;height:38px;border-radius:10px">${I.doc}</span>` : `<span class="ic ic-msg" style="width:38px;height:38px;border-radius:10px">${I.bubble}</span>`;
  return `<button class="noti ${i ? 'secondary' : ''}" data-action="noti" data-target="${n.target}">
    ${ic}
    <span class="nt"><span class="nh"><span>${n.title}</span><time>${n.time}</time></span>
    <span class="ns">${n.sub}</span><span class="nb">${n.body}</span></span></button>`;
}
function renderLock() {
  lockEl.className = `layer lock wall wall-${P.wallpaper}`;
  lockEl.innerHTML = `
    <div class="lock-top">
      <div class="lock-icon" id="lockIcon">${I.lock}</div>
      <div class="lock-date">${window.WORLD.dateLabel}</div>
      <div class="lock-time" data-clock>${timeStr()}</div>
      <div class="lock-widgets">
        <div class="lw"><span>서울<b>27°</b>맑음</span></div>
        <div class="lw"><span>걸음<b>2.1k</b>오늘</span></div>
        <div class="lw"><span>배터리<b>82</b>%</span></div>
      </div>
    </div>
    <div class="notis" id="notis"></div>
    <div class="lock-hint" id="lockHint">알림을 눌러 답장을 열어 보세요</div>
    <div class="lock-bottom"><span><svg width="18" height="22" viewBox="0 0 18 22" fill="#fff"><path d="M6 0h6l-1 6h3L6 22l2-10H4z"/></svg></span><span>${I.cam.replace('<svg', '<svg width="22" height="22" style="color:#fff"')}</span></div>`;
  theme('light');
}
async function arriveNotis() {
  const box = $('#notis');
  if (!box) return;
  const list = [...P.lockNotis];
  // 아래(오래된 것)부터 쌓고, 새 답장이 맨 위에 도착
  box.innerHTML = list.map(notiHTML).join('');
  const els = $$('.noti', box);
  els.reverse().forEach((el, i) => setTimeout(() => el.classList.add('show'), i * 380));
  await wait(list.length * 380 + 120);
  ding(); haptic([40, 60, 40]);
  islandPulse();
  setTimeout(() => $('#lockHint') && $('#lockHint').classList.add('show'), 1400);
}
function islandPulse() {
  island.innerHTML = `<div class="isl-in">${reMark(40)}<div><b>Re: ${P.letters.aug.month}월 건강보험료</b><span>국민건강보험공단 · 새 답장</span></div></div>`;
  island.classList.add('wide');
  setTimeout(() => island.classList.remove('wide'), 2600);
}

function unlock() {
  if (lockEl.classList.contains('unlocked')) return;
  const ic = $('#lockIcon'); if (ic) ic.innerHTML = I.unlock;
  lockEl.style.transform = '';
  lockEl.classList.add('unlocked');
  haptic(6);
  if (!cur) theme('light');
}

/* 잠금화면 스와이프 */
(() => {
  let y0 = null, dy = 0, moved = false;
  lockEl.addEventListener('pointerdown', (e) => { if (lockEl.classList.contains('unlocked')) return; y0 = e.clientY; dy = 0; moved = false; });
  window.addEventListener('pointermove', (e) => {
    if (y0 === null) return;
    dy = Math.min(0, e.clientY - y0);
    if (Math.abs(dy) > 8) { moved = true; lockEl.classList.add('dragging'); lockEl.style.transform = `translateY(${dy}px)`; }
  });
  window.addEventListener('pointerup', () => {
    if (y0 === null) return;
    lockEl.classList.remove('dragging');
    if (moved) {
      suppressClick = true; setTimeout(() => (suppressClick = false), 50);
      if (dy < -110) unlock(); else lockEl.style.transform = '';
    }
    y0 = null;
  });
})();

/* ---------------- 홈 화면 ---------------- */
function renderHome() {
  const isWorker = P.id === 'worker';
  const msgBadge = S.threadSeen ? 0 : 2;
  const nhisBadge = S.read ? 0 : 1;
  const ic = (cls, inner, extra = '') => `<span class="ic ${cls}" ${extra}>${inner}</span>`;
  const icon = (label, cls, inner, action, app, badge) => `
    <button class="icon" data-action="${action}" ${app ? `data-app="${app}"` : ''}>
      ${ic(cls, inner)}${badge ? `<b class="badge">${badge}</b>` : ''}<em class="lbl">${label}</em></button>`;
  const apps = [
    isWorker ? icon('급여명세서', 'ic-pay', I.doc, 'app', 'payslip') : icon('매장 장부', 'ic-bank', I.ledger, 'dead'),
    icon('캘린더', 'ic-cal', '<small>수요일</small><b>25</b>', 'dead'),
    icon('사진', 'ic-photo', I.flower, 'dead'),
    icon('카메라', 'ic-cam', I.cam, 'dead'),
    icon('날씨', 'ic-weather', I.sun, 'dead'),
    icon('지도', 'ic-map', '', 'dead'),
    icon('메모', 'ic-note', '', 'dead'),
    icon('시계', 'ic-clock', I.clock, 'dead'),
    icon('은행', 'ic-bank', I.won, 'dead'),
    icon('쇼핑', 'ic-shop', I.bag, 'dead'),
    icon('건강', 'ic-health', I.heart, 'dead'),
    icon('설정', 'ic-set', I.gear, 'app', 'settings'),
  ].join('');
  homeEl.className = `layer home wall wall-${P.wallpaper}`;
  homeEl.innerHTML = `
    <div class="home-inner">
      <div class="widgets">
        <div>
          <button class="widget w-reply" data-action="app" data-app="nhis">
            <span class="w-top">${S.read ? '' : '<i></i>'}답장함</span>
            <b><span class="re">Re:</span> ${P.letters.aug.month}월<br>건강보험료</b>
            <p>${S.read ? `${P.short}님, 답장을 읽으셨어요.` : '새 답장이 도착했어요.'}</p>
          </button>
          <div class="widget-label">건강보험</div>
        </div>
        <div>
          <button class="widget w-cal" data-action="dead">
            <span class="w-day">수요일</span><span class="w-num">25</span>
            <span class="w-ev">${isWorker ? '월급날' : '건강보험료 고지'}<small>${isWorker ? '오전 9:00' : '납부기한 9월 10일'}</small></span>
          </button>
          <div class="widget-label">캘린더</div>
        </div>
      </div>
      <div class="grid">${apps}</div>
    </div>
    <div class="page-dots"><span>${I.search.replace('<svg', '<svg width="12" height="12"')} 검색</span></div>
    <div class="dock">
      ${icon('전화', 'ic-phone', I.phone, 'dead')}
      ${icon('메시지', 'ic-msg', I.bubble, 'app', 'messages', msgBadge)}
      ${icon('브라우저', 'ic-web', I.compass, 'dead')}
      ${icon('건강보험', 'ic-nhis', '<span class="re-glyph">Re:</span>', 'app', 'nhis', nhisBadge)}
    </div>`;
}

/* ---------------- 앱 열고 닫기 ---------------- */
const APPS = {
  messages: { cls: 'app-msg', html: msgListHTML },
  nhis: { cls: 'app-nhis', html: nhisHTML, init: nhisInit },
  payslip: { cls: 'app-pay', html: payslipHTML },
  settings: { cls: 'app-set', html: settingsHTML },
};

function openApp(id, originEl) {
  return new Promise((resolve) => {
    if (cur && cur.id === id) { resolve(cur.el); return; }
    if (cur) { const old = cur.el; old.classList.remove('open'); old.classList.add('closing'); setTimeout(() => old.remove(), 400); }
    const def = APPS[id];
    const el = document.createElement('div');
    el.className = `app ${def.cls}`;
    el.innerHTML = `<div class="page base">${def.html()}</div>`;
    const sr = screen.getBoundingClientRect();
    if (originEl) {
      const r = originEl.getBoundingClientRect();
      const sc = sr.width / screen.offsetWidth || 1;
      el.style.transformOrigin = `${(r.left + r.width / 2 - sr.left) / sc}px ${(r.top + r.height / 2 - sr.top) / sc}px`;
    } else el.style.transformOrigin = '50% 50%';
    appsEl.appendChild(el);
    def.init && def.init(el);
    cur = { id, el };
    el.getBoundingClientRect();
    requestAnimationFrame(() => {
      el.classList.add('open');
      homeEl.classList.add('behind');
      theme('dark');
    });
    haptic(5);
    setTimeout(() => resolve(el), 320);
  });
}

function goHome() {
  closeAllSheets();
  if (!lockEl.classList.contains('unlocked')) { unlock(); return; }
  if (!cur) return;
  const el = cur.el; cur = null;
  el.classList.remove('open'); el.classList.add('closing');
  homeEl.classList.remove('behind');
  theme('light');
  renderHome();
  setTimeout(() => el.remove(), 420);
  haptic(5);
}

/* 홈 인디케이터: 탭 또는 위로 쓸기 */
(() => {
  let y0 = null;
  homebar.addEventListener('pointerdown', (e) => { y0 = e.clientY; e.preventDefault(); });
  homebar.addEventListener('pointerup', (e) => {
    if (y0 === null) return;
    const dy = e.clientY - y0; y0 = null;
    if (dy < -20 || Math.abs(dy) < 8) goHome();
  });
})();

/* ---------------- 페이지 스택 ---------------- */
function pushPage(html, cls = '', instant = false) {
  if (!cur) return null;
  const pages = $$(':scope > .page', cur.el);
  const prev = pages[pages.length - 1];
  const pg = document.createElement('div');
  pg.className = `page pushed ${cls}`;
  pg.innerHTML = html;
  if (instant) { pg.style.transition = 'none'; prev.style.transition = 'none'; }
  cur.el.appendChild(pg);
  const go = () => { pg.classList.add('in'); prev.classList.add('behind'); };
  if (instant) { go(); pg.getBoundingClientRect(); pg.style.transition = ''; prev.style.transition = ''; }
  else { pg.getBoundingClientRect(); requestAnimationFrame(go); }
  return pg;
}
function popPage() {
  if (!cur) return;
  const pages = $$(':scope > .page', cur.el);
  if (pages.length < 2) return;
  const top = pages[pages.length - 1], prev = pages[pages.length - 2];
  top.classList.remove('in'); prev.classList.remove('behind');
  setTimeout(() => top.remove(), 430);
  if (cur.id === 'nhis') refreshNhisBase();
  if (cur.id === 'messages') refreshMsgList();
}

const navBar = (backLabel, title = '', right = '', extraCls = '') => `
  <div class="nav ${extraCls}">
    <button class="back" data-action="back">${I.back}<span>${backLabel}</span></button>
    <div class="nav-title">${title}</div>
    <div class="nav-right">${right}</div>
  </div>`;

/* ---------------- 바텀시트 ---------------- */
function openSheet(html) {
  closeAllSheets(true);
  const dim = document.createElement('div'); dim.className = 'dim'; dim.dataset.action = 'sheet-close';
  const sh = document.createElement('div'); sh.className = 'sheet'; sh.innerHTML = `<div class="grab"></div>${html}`;
  sheetsEl.append(dim, sh);
  dim.getBoundingClientRect();
  requestAnimationFrame(() => { dim.classList.add('show'); sh.classList.add('show'); });
  haptic(5);
}
function closeAllSheets(instant) {
  $$('.dim, .sheet', sheetsEl).forEach((e) => {
    if (instant) { e.remove(); return; }
    e.classList.remove('show'); setTimeout(() => e.remove(), 450);
  });
}

/* ---------------- Face ID ---------------- */
function faceId(label = 'Face ID') {
  return new Promise(async (resolve) => {
    faceEl.innerHTML = `<div class="fid-box">${I.face}<span>${label}</span></div>`;
    faceEl.getBoundingClientRect();
    faceEl.classList.add('show');
    await wait(950);
    $('.fid-box', faceEl).innerHTML = `${I.faceOk}<span>인증됨</span>`;
    haptic([12, 40, 12]);
    await wait(520);
    faceEl.classList.remove('show');
    await wait(220);
    resolve();
  });
}
function requireAuth(cb) {
  if (S.authed) { cb(); return; }
  pendingAuth = cb;
  openSheet(`
    <div class="auth-ic">${I.shield.replace('width="18" height="18"', 'width="34" height="34"')}</div>
    <h3>본인 확인 후 답장 전체를 보여드려요</h3>
    <p>알림에는 금액 요약만 담았어요. 진료 내역은 ${P.name}님만 볼 수 있도록 본인 인증 뒤에 열려요. 질병명은 답장에 담지 않아요.</p>
    <button class="s-btn" data-action="auth-go">${I.pin.replace('width="12" height="12"', 'width="16" height="16"')} Face ID로 인증하기</button>
    <button class="s-btn ghost" data-action="sheet-close">나중에</button>`);
}

/* =========================================================
   메시지 앱
   ========================================================= */
function msgListHTML() {
  const L = P.letters.aug;
  const others = P.threadList.map((t) => `
    <button class="mlist-item" data-action="dead-thread"><span class="dot"></span>
      <span class="av">${t.name[0]}</span>
      <span class="mt"><span class="mh"><b>${t.name}</b><time>${t.time}</time></span><p>${t.msg}</p></span></button>`).join('');
  return `
    <div class="nav"><button class="back" style="visibility:hidden">${I.back}</button><div class="nav-right"><button data-action="dead">${I.compose}</button></div></div>
    <div class="scroll">
      <div class="large-title">메시지</div>
      <div class="search">${I.search} 검색</div>
      <button class="mlist-item" data-action="open-thread">
        <span class="dot">${S.threadSeen ? '' : '<i></i>'}</span>
        <span class="av org-av">Re:</span>
        <span class="mt"><span class="mh"><b>국민건강보험공단 ${I.verified}</b><time>오전 9:00</time></span>
        <p>Re: ${L.month}월 건강보험료 — ${P.short}님, ${L.month}월에도 보험료를 보내주셔서 고맙습니다.</p></span></button>
      ${others}
    </div>`;
}
function refreshMsgList() {
  const base = cur && $('.page.base', cur.el);
  if (base) { const st = $('.scroll', base).scrollTop; base.innerHTML = msgListHTML(); $('.scroll', base).scrollTop = st; }
}

function replyCardHTML(key, m) {
  const L = P.letters[key];
  const isNew = m.isNew && !S.read;
  return `
    <div class="bubble card-bubble reply-card">
      <div class="cb-head"><span>보험료 답장</span><span>${L.date}</span></div>
      <div class="cb-subject"><span><span class="re">Re:</span> ${L.month}월 건강보험료</span>${isNew ? '<span class="new-pill">NEW</span>' : ''}</div>
      <div class="greet">${P.short}님, ${L.month}월에도 보험료를 보내주셔서 고맙습니다.</div>
      <ul>${L.summary.map((s) => `<li>${s}</li>`).join('')}</ul>
      <button class="cb-btn primary" data-action="open-letter" data-key="${key}">답장 전체 보기</button>
      <div class="lockline">${I.pin} 세부 내역은 본인 인증 후 볼 수 있어요</div>
    </div>`;
}

function threadHTML() {
  const rows = P.thread.map((m) => {
    if (m.date) return `<div class="t-date">${m.date}</div>`;
    const t = `<div class="bubble-time">${m.time}</div>`;
    if (m.type === 'notice') return `<div class="bubble-wrap"><div class="bubble card-bubble"><div class="cb-head"><span>알림 신청</span></div><div class="cb-body"><h4>${m.title}</h4><p>${m.body}</p></div></div>${t}</div>`;
    if (m.type === 'bill') return `<div class="bubble-wrap"><div class="bubble card-bubble"><div class="cb-head"><span>[고지] ${m.month}월 건강보험료</span><span>모바일 고지</span></div><div class="cb-body"><div class="cb-amount">${fmt(m.amount)}<small>원</small></div><div class="cb-row"><span>납부기한</span><span>${m.due}</span></div><div class="cb-row"><span>납부방법</span><span>자동이체</span></div></div><button class="cb-btn" data-action="dead">고지서 자세히 보기</button></div>${t}</div>`;
    if (m.type === 'teaser') return `<div class="bubble-wrap"><div class="bubble card-bubble teaser-card"><div class="tz"><small>NHIS 1977 — 2027</small><h4>50년 동안<br>보내주셨습니다.</h4><div class="strip"><span>1977 종이 납부서</span><span>1989 월급봉투</span><span>2027 급여명세서</span></div><p>그리고 저희는 매번<br>다음 달 고지서만 다시 보냈습니다.</p><p class="last" style="margin-top:14px">7월 1일, 이제 답장하겠습니다.</p></div></div>${t}</div>`;
    if (m.type === 'first') return `<div class="bubble-wrap"><div class="bubble card-bubble first-card"><div class="fc"><small>건강보장 50주년</small><h4>50년 만의 첫 답장</h4><p>${P.short}님, 태어난 날부터 지금까지 공단이 ${P.short}님을 위해 낸 돈을 처음으로 알려드려요.</p></div><button class="cb-btn primary" data-action="open-first">첫 답장 열어보기</button></div>${t}</div>`;
    if (m.type === 'reply') return `<div class="bubble-wrap">${replyCardHTML(m.key, m)}${t}</div>`;
    return '';
  }).join('');
  return `
    <div class="nav thread-nav border">
      <div class="row">
        <button class="back" data-action="back">${I.back}<span>${S.threadSeen ? '' : ''}</span></button>
        <div class="who"><span class="av org-av" style="display:grid">Re:</span><span>국민건강보험공단 ${I.verified}</span></div>
      </div>
      <div class="spacer"></div>
    </div>
    <div class="scroll" id="threadScroll">
      <div class="t-official">${I.verified} 공단이 인증한 공식 발신 채널이에요</div>
      <div class="thread-body">${rows}</div>
    </div>
    <div class="composer">
      <span class="plus">${I.plus}</span>
      <button class="field btnish" data-action="goto-ask">${I.reply.replace('width="18" height="18"', 'width="15" height="15" style="display:inline;vertical-align:-2px"')} 답장하기 · 실제 직원이 답해요</button>
    </div>`;
}
function openThread(instant) {
  const pg = pushPage(threadHTML(), '', instant);
  S.threadSeen = true;
  const sc = $('#threadScroll', pg);
  requestAnimationFrame(() => { sc.scrollTop = sc.scrollHeight; });
  setTimeout(() => { sc.scrollTop = sc.scrollHeight; }, 60);
}

/* =========================================================
   건강보험 앱
   ========================================================= */
function nhisHTML() {
  return `
    <div class="nhis-head"><div class="brand">${reMark(30)} 건강보험 <span style="color:var(--ink-3);font-weight:500">답장함</span></div><span class="me">${P.initial}</span></div>
    <div class="tabview ${S.tab === 'inbox' ? 'on' : ''}" data-tab="inbox"><div class="scroll">${inboxHTML()}</div></div>
    <div class="tabview ${S.tab === 'guard' ? 'on' : ''}" data-tab="guard"><div class="scroll">${guardHTML()}</div></div>
    <div class="tabview ${S.tab === 'ask' ? 'on' : ''}" data-tab="ask">${askHTML()}</div>
    <div class="tabbar">
      <button data-action="tab" data-tab="inbox" class="${S.tab === 'inbox' ? 'on' : ''}">${S.read ? '' : '<span class="tdot"></span>'}${I.inbox}답장함</button>
      <button data-action="tab" data-tab="guard" class="${S.tab === 'guard' ? 'on' : ''}">${I.guardTab}지켜지는 것</button>
      <button data-action="tab" data-tab="ask" class="${S.tab === 'ask' ? 'on' : ''}">${I.chatTab}답장하기</button>
    </div>`;
}
function nhisInit(el) { const s = $('.tabview[data-tab="ask"] .scroll', el); if (s) s.scrollTop = s.scrollHeight; }
function refreshNhisBase() {
  if (!cur || cur.id !== 'nhis') return;
  const base = $('.page.base', cur.el);
  const inbox = $('.tabview[data-tab="inbox"] .scroll', base);
  if (inbox) inbox.innerHTML = inboxHTML();
  const tb = $('.tabbar button[data-tab="inbox"]', base);
  if (tb) tb.innerHTML = `${S.read ? '' : '<span class="tdot"></span>'}${I.inbox}답장함`;
}

function inboxHTML() {
  const L = P.letters.aug;
  const items = [
    { k: 'aug', t: `Re: ${L.month}월 건강보험료`, p: L.summary[0], d: '오늘', unread: !S.read },
    { k: 'jul', t: 'Re: 7월 건강보험료', p: P.letters.jul.summary[0], d: '7월 25일' },
    { k: 'first', t: '50년 만의 첫 답장', p: '태어난 날부터 지금까지, 처음 드리는 답장', d: '7월 1일', gold: true },
  ];
  return `
    <button class="inbox-hero" data-action="open-letter" data-key="aug">
      <small>${S.read ? '' : '<i></i>'}${S.read ? `${L.month}월 답장 · 읽음` : '새 답장이 도착했어요'}</small>
      <h3>Re: ${L.month}월 건강보험료</h3>
      <p>${L.summary[1]}</p>
      <span class="go">${S.read ? '다시 읽기' : '답장 열기'} ${I.chev}</span>
    </button>
    <div class="section-h">지난 답장</div>
    <div class="inbox-list">
      ${items.map((it) => `
        <button class="inbox-item" data-action="${it.k === 'first' ? 'open-first' : 'open-letter'}" data-key="${it.k}">
          <span class="env ${it.gold ? 'gold' : ''}">${it.gold ? I.star : I.env}</span>
          <span class="it"><b>${it.t}${it.unread ? '<span class="unread"></span>' : ''}</b><p>${it.p}</p></span>
          <time>${it.d}</time></button>`).join('')}
    </div>
    <div class="section-h">${P.short}님의 답장 설정</div>
    <div class="inbox-list">
      <div class="inbox-item"><span class="env">${I.bubble.replace('<svg', '<svg width="20" height="20"')}</span><span class="it"><b>받는 곳</b><p>${P.id === 'worker' ? '메시지 · 급여명세서 QR로 신청' : '모바일 고지와 같은 대화방'}</p></span></div>
      <div class="inbox-item"><span class="env">${I.pin.replace('width="12" height="12"', 'width="20" height="20"')}</span><span class="it"><b>개인정보</b><p>알림엔 금액만, 진료 상세는 본인 인증 후</p></span></div>
    </div>
    <p class="mini-note">답장은 매달 보험료 고지일에 도착해요. 진료비는 병원이 청구한 뒤에 반영되기 때문에, ‘이번 달 받은 것’은 지난달 청구 반영분이에요.</p>`;
}

function guardHTML() {
  const g = P.letters.aug.guard;
  return `
    <div class="guard-hero">
      <svg class="gsh" viewBox="0 0 24 24" fill="#fff"><path d="M12 2.5 4 5.5v6c0 5 3.4 8.7 8 10 4.6-1.3 8-5 8-10v-6z"/></svg>
      <small>지금 지켜지고 있는 것</small>
      <h3>${g.lead}</h3>
      <div class="big">${fmt(g.amount)}<small>${g.unit}${splitTail(g.tail)[0]}</small></div>
      <h3 style="margin-top:0">${splitTail(g.tail)[1]}</h3>
      <p>${g.basis}</p>
    </div>
    <div class="section-h">${P.short}님 나이대에 흔한 입원</div>
    <div class="pad"><div class="cases" style="margin:0 0 18px">${casesHTML(g.cases)}</div></div>
    <div class="info-card"><h4>병원에 가지 않은 달에도 답장이 와요</h4><p>받은 게 없는 달에도 비어 있는 답장은 없어요. ‘지켜지고 있는 것’과 ‘함께 지킨 것’ 두 줄은 늘 채워져서 도착해요.</p></div>
    <div class="info-card"><h4>왜 낸 보험료와 비교하지 않나요?</h4><p>낸 돈과 받은 돈을 나란히 놓으면, 덜 아팠던 사람에게는 손익 계산만 남아요. 건강보험은 저축이 아니라 서로의 병원비를 나눠 내는 약속이라서, 답장에는 받은 돈을 생애 전체로, 안 쓴 기간은 지켜지고 있는 보장으로 적어요.</p></div>
    <div style="height:20px"></div>`;
}
function casesHTML(cases) {
  return cases.map((c) => `
    <div class="case"><span class="shield">${I.shield}</span><span><b>${c.name}</b><span>${c.stay} · 공단 평균 부담</span></span>
    <span class="cv">${fmt(c.v)}<small>만 원</small></span></div>`).join('');
}

/* ----- 답장의 답장 ----- */
function askHTML() {
  return `
    <div class="scroll"><div class="chat" id="chat">
      <div class="t-date" style="margin-top:4px">답장의 답장</div>
      <div class="c-row"><span class="c-av">${reMark(30)}</span><div class="c-bub">${P.short}님, 답장에 궁금한 게 있으면 물어봐 주세요. <b>실제 공단 직원</b>이 직접 답해요. 많이 받은 질문은 영상으로 공개 답변해요.</div></div>
      ${S.asked.map((i) => askedHTML(i)).join('')}
      <div class="chips" id="chips">${chipsHTML()}</div>
    </div></div>
    <form class="ask-bar" data-form="ask" onsubmit="return false">
      <input id="askInput" type="text" placeholder="공단에 답장 보내기" autocomplete="off" enterkeyhint="send">
      <button type="submit" data-action="ask-send" id="askBtn" disabled>${I.send}</button>
    </form>`;
}
function chipsHTML() {
  return P.questions.map((q, i) => (S.asked.includes(i) ? '' : `<button class="chip" data-action="ask-chip" data-i="${i}">${q.q}</button>`)).join('');
}
function answerHTML(q, num) {
  return `
    <div class="c-row"><span class="c-av">${reMark(30)}</span>
      <div class="answer">
        <button class="ans-video" data-action="video" style="width:100%;text-align:left">
          <span class="dur">1:12</span><span class="play">${I.play}</span>
          <small>직원이 답합니다 #${num}</small><b>${q.q}</b>
        </button>
        <div class="ans-body"><div class="staff"><i>${q.staff[0]}</i>${q.staff}</div><p>${q.a}</p></div>
        <div class="ans-foot"><span>공개 답변 · 조회 ${q.views}</span><span>시연용 예시 답변</span></div>
      </div></div>`;
}
function askedHTML(i) {
  const q = P.questions[i];
  return `<div class="c-row me"><div class="c-bub">${q.q}</div></div>${answerHTML(q, 12 + i * 7)}`;
}
async function ask(text, qi) {
  const chat = $('#chat'); if (!chat) return;
  const sc = chat.parentElement;
  const chips = $('#chips', chat); chips.innerHTML = '';
  const addRow = (html) => { chips.insertAdjacentHTML('beforebegin', html); sc.scrollTo({ top: sc.scrollHeight, behavior: 'smooth' }); };
  addRow(`<div class="c-row me"><div class="c-bub">${escapeHTML(text)}</div></div>`);
  haptic(6);
  await wait(500);
  addRow(`<div class="c-row" id="typing"><span class="c-av">${reMark(30)}</span><div class="c-bub c-typing"><i></i><i></i><i></i></div></div>`);
  await wait(1500);
  $('#typing') && $('#typing').remove();
  if (qi !== undefined) {
    S.asked.push(qi);
    addRow(answerHTML(P.questions[qi], 12 + qi * 7));
  } else {
    addRow(`<div class="c-row"><span class="c-av">${reMark(30)}</span><div class="c-bub">질문 고맙습니다. 담당 부서에서 확인한 뒤 <b>7일 안에 답장으로</b> 답해 드릴게요. 비슷한 질문이 모이면 직원이 직접 공개 답변 영상으로 만들어요.</div></div>`);
  }
  ding(); haptic([10, 30, 10]);
  await wait(400);
  chips.innerHTML = chipsHTML();
  sc.scrollTo({ top: sc.scrollHeight, behavior: 'smooth' });
}
function escapeHTML(s) { return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

/* ----- 답장 편지 ----- */
function letterHTML(key) {
  const L = P.letters[key];
  const A = P.letters.aug; // 7월 답장은 일부 섹션을 8월과 공유
  const lifetime = L.lifetime || A.lifetime;
  const guard = L.guard || A.guard;
  const together = { ...A.together, ...(L.together || {}) };
  let n = 0;
  const tag = (label, kind) => `<div class="ls-tag"><span class="num">0${++n}</span>${label}<span class="kind ${kind === 'mean' ? 'mean' : ''}">${kind === 'mean' ? '보험의 의미' : 'RE:VEAL'}</span></div>`;

  const received = L.received ? `
    <div class="ls">
      ${tag('이번 달 받은 것', 'reveal')}
      <div class="ls-lead">${L.received.lead}</div>
      ${bigNum(L.received.amount, L.received.unit, L.received.tail, 'coral')}
      <button class="expand" data-action="expand"><span>영수증 속 숫자 꺼내 보기</span>${I.down}</button>
      <div class="exp-body"><div>
        ${L.received.items.map((v) => {
          const me = v.total - v.nhis; const w = Math.round((v.nhis / v.total) * 100);
          return `<div class="visit"><div class="vh"><b>${v.place}</b><span>${v.date}</span></div><div class="vw">${v.what} · 총 진료비 ${fmt(v.total)}원</div>
            <div class="bar"><span class="b-n" data-w="${w}">공단 ${fmt(v.nhis)}원</span><span class="b-m">내가 낸 ${fmt(me)}원</span></div></div>`;
        }).join('')}
        <p class="ls-note">${L.received.note}</p>
      </div></div>
    </div>` : `
    <div class="ls">
      ${tag('이번 달 받은 것', 'reveal')}
      <div class="ls-lead">${L.emptyText}</div>
    </div>`;

  const max = Math.max(...lifetime.bands.map((b) => b.v));
  const lifetimeSec = `
    <div class="ls">
      ${tag('지금까지 받은 것', 'reveal')}
      <div class="ls-lead">${lifetime.lead}</div>
      ${bigNum(lifetime.amount, lifetime.unit, lifetime.tail)}
      <div class="life-line">${lifetime.line}</div>
      <div class="bands">${lifetime.bands.map((b, i) => `
        <div class="band"><span class="band-label">${b.label}<small>${b.note}</small></span><span class="band-track"><span class="band-fill ${P.id === 'worker' && i < 2 ? 'dep' : ''}" data-w="${Math.max(18, Math.round((b.v / max) * 100))}"></span></span><span class="band-val">${fmt(b.v)}만 원</span></div>`).join('')}
      </div>
      <p class="ls-note">${lifetime.since} · ${lifetime.dependent}</p>
    </div>`;

  const guardSec = `
    <div class="ls">
      ${tag('지켜지고 있는 것', 'mean')}
      <div class="ls-lead">${guard.lead}</div>
      ${bigNum(guard.amount, guard.unit, guard.tail, '', 'style="color:#2F4C8C"')}
      <div class="cases">${casesHTML(guard.cases)}</div>
      <p class="ls-note">${guard.basis}</p>
    </div>`;

  const togetherSec = `
    <div class="ls">
      ${tag('함께 지킨 것', 'mean')}
      <div class="ls-lead">${together.text}</div>
      <div class="together-lines">${together.lines.map((l) => `<div>${l}</div>`).join('')}</div>
    </div>`;

  const ps = L.ps || (key === 'aug' ? A.ps : null);
  const psDone = S.psDone[key];
  const psSec = ps ? `
    <div class="ps ${psDone ? 'done' : ''}" id="ps-${key}">
      <div class="pen">추신.</div>
      <p>${ps.text}</p>
      ${psDone ? psDoneHTML(ps) : `<button class="ps-btn" data-action="ps" data-key="${key}">${ps.cta}</button>`}
    </div>` : '';

  const enc = L.enclosed || (key === 'jul' ? null : A.enclosed);
  const encSec = enc ? `
    <div class="enclosed-wrap" id="enc-${key}">
      <div class="enclosed-label">${I.env} 함께 지킨 사람의 편지가 동봉되어 있어요</div>
      ${S.opened[key] ? handLetterHTML(enc) : `<button class="env-btn" data-action="open-enclosed" data-key="${key}"><span class="flap"></span><span class="seal">Re:</span><span class="env-txt">${enc.to}<small>${enc.who} · 눌러서 열기</small></span></button>`}
    </div>` : '';

  return `
    ${navBar('답장함', '', `<button data-action="share" data-key="${key}">${I.share}</button>`)}
    <div class="scroll letter-scroll">
      <div class="envelope-head">
        <div class="stamp"><div><b>50</b><small>1977–2027</small></div></div>
        <div class="postmark">${L.date}<br>건강보험</div>
        <div class="subj"><span class="re">Re:</span> ${L.month}월<br>건강보험료</div>
        <div class="meta"><div><b>보낸 사람</b>국민건강보험공단</div><div><b>받는 사람</b>${P.name}님</div></div>
      </div>
      <div class="letter-body">
        <div class="greet-l">${P.short}님,<br>${L.month}월에도 보험료를 보내주셔서 고맙습니다.</div>
        ${received}${lifetimeSec}${guardSec}${togetherSec}
        ${psSec}
        <div class="sign">${L.date.replace(/\./g, '. ')}<b>국민건강보험공단 드림</b></div>
      </div>
      ${encSec}
      <div class="letter-actions">
        <button class="a1" data-action="goto-ask">${I.reply} 답장하기</button>
        <button class="a2" data-action="share" data-key="${key}">${I.share.replace('width="22" height="22"', 'width="18" height="18"')} 공유하기</button>
      </div>
      <p class="fine">이 답장은 낸 보험료와 받은 혜택을 나란히 비교하지 않아요. 알림에는 금액만 담고, 질병명은 담지 않아요. 진료 내역은 지난달 청구 반영분 기준이에요.<br>※ 공모전 시연용 화면으로, 인물과 금액은 모두 가상입니다.</p>
    </div>`;
}
function psDoneHTML(ps) {
  return `<div class="done-row"><span class="ck">${I.check}</span><span><b>${ps.doneTitle}</b><span>${ps.doneText}</span></span></div>`;
}
function handLetterHTML(enc) {
  return `<div class="handletter">
    <div class="to">${enc.to},</div>
    ${enc.body.map((p) => `<p>${p}</p>`).join('')}
    <p class="from">— ${enc.sign}</p>
    <div class="who">건강보험으로 치료받은 분이 직접 쓴 편지를 동의를 받아 익명으로 전해 드려요. 사연은 연출하지 않아요. (시연용 예시 편지)</div>
  </div>`;
}

function firstHTML() {
  const lt = P.letters.aug.lifetime;
  const max = Math.max(...lt.bands.map((b) => b.v));
  return `
    ${navBar('답장함')}
    <div class="scroll letter-scroll">
      <div class="first-hero">
        <small>NHIS 1977 — 2027</small>
        <h2>50년 만의 첫 답장</h2>
        <p>2027년 7월 1일 · 건강보장 50주년</p>
        <div class="years"><span>1977</span><i></i><span>2027</span></div>
      </div>
      <div class="letter-body" style="border-top:1px solid #EDE5D6;border-radius:22px;margin-top:14px">
        <div class="greet-l">${P.short}님께.</div>
        <div class="ls-lead" style="margin-bottom:14px">1977년 7월 1일 건강보험이 시작된 지 오늘로 50년이 되었습니다.</div>
        <div class="ls-lead" style="margin-bottom:14px">그동안 국민 여러분은 매달 보험료를 보내 주셨고, 저희는 다음 달 고지서만 다시 보내 드렸습니다. 늦었지만 오늘, 처음으로 답장을 드립니다.</div>
        <div class="ls">
          <div class="ls-tag"><span class="num">♥</span>태어난 날부터 지금까지<span class="kind">RE:VEAL</span></div>
          <div class="ls-lead">공단이 ${P.short}님을 위해 낸 돈은 모두</div>
          ${bigNum(lt.amount, lt.unit, '입니다.', 'coral')}
          <div class="life-line">${lt.line}</div>
          <div class="bands">${lt.bands.map((b) => `
            <div class="band"><span class="band-label">${b.label}<small>${b.note}</small></span><span class="band-track"><span class="band-fill" data-w="${Math.max(18, Math.round((b.v / max) * 100))}"></span></span><span class="band-val">${fmt(b.v)}만 원</span></div>`).join('')}</div>
          <p class="ls-note">${lt.since}</p>
        </div>
        <div class="ls"><div class="ls-lead">앞으로는 매달 보험료를 보내 주시는 날, 그 보험료가 어디에 닿았는지 적어 보내겠습니다.</div></div>
        <div class="sign">2027. 07. 01.<b>국민건강보험공단 드림</b></div>
      </div>
      <p class="fine">※ 공모전 시연용 화면으로, 인물과 금액은 모두 가상입니다.</p>
    </div>`;
}

/* 편지 안 숫자·막대 애니메이션 */
function animateIn(pg) {
  const root = $('.scroll', pg);
  const run = (el) => {
    if (el.classList.contains('count')) countUp(el);
    else if (el.dataset.w) el.style.width = el.dataset.w + '%';
  };
  const targets = $$('.count, .band-fill', pg);
  if (!('IntersectionObserver' in window)) { targets.forEach(run); return; }
  const io = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } }), { root, threshold: 0.4 });
  targets.forEach((t) => io.observe(t));
}
function countUp(el) {
  const to = +el.dataset.to; const dur = 1100; const t0 = performance.now();
  const step = (t) => {
    const p = Math.min(1, (t - t0) / dur); const e = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(Math.round(to * e));
    if (p < 1) requestAnimationFrame(step); else haptic(4);
  };
  requestAnimationFrame(step);
}

async function showLetter(key) {
  if (key === 'first') { const pg = pushPage(firstHTML(), 'letter-page'); setTimeout(() => animateIn(pg), 300); return; }
  const pg = pushPage(letterHTML(key), 'letter-page');
  if (key === 'aug' && !S.read) { S.read = true; refreshNhisBase(); }
  setTimeout(() => animateIn(pg), 300);
}

/* 다른 앱(메시지·급여명세서)에서 편지 열기 → 건강보험 앱으로 전환 */
async function openLetterFlow(key, originEl) {
  if (!cur || cur.id !== 'nhis') {
    await openApp('nhis', originEl);
    await wait(150);
  } else {
    // 이미 건강보험 앱 안: 위에 쌓인 페이지 정리
    const pages = $$(':scope > .page', cur.el);
    if (pages.length > 1 && pages[pages.length - 1].querySelector('.envelope-head, .first-hero')) { /* 편지 위에서 다른 편지 */ }
  }
  requireAuth(() => showLetter(key));
}

/* =========================================================
   급여명세서 앱 (직장인)
   ========================================================= */
function payslipHTML() {
  const s = P.payslip;
  const gross = s.pay.reduce((a, b) => a + b[1], 0);
  const ded = s.deduct.reduce((a, b) => a + b[1], 0);
  return `
    <div class="nav"><button class="back" style="visibility:hidden">${I.back}</button><div class="nav-right"><button data-action="dead">${I.share}</button></div></div>
    <div class="scroll">
      <div class="large-title">급여명세서</div>
      <div class="slip">
        <div class="slip-h"><small>${s.company} · ${P.name}</small><h3>2027년 8월분 급여</h3></div>
        <div class="slip-net"><small>실수령액</small><b>${fmt(gross - ded)}원</b></div>
        <div class="slip-sec">지급 내역</div>
        ${s.pay.map((r) => `<div class="slip-row"><span>${r[0]}</span><span>${fmt(r[1])}</span></div>`).join('')}
        <div class="slip-row total"><span>지급 합계</span><span>${fmt(gross)}</span></div>
        <div class="slip-sec">공제 내역</div>
        ${s.deduct.map((r) => r[2] ? `
          <div class="slip-row hl"><span><b>${r[0]}</b></span><span>${fmt(r[1])}</span>
            <button class="hl-btn" data-action="payslip-reply"><span class="qr-mini"></span><span><b>이 보험료의 답장 보기</b><span>국민건강보험공단이 보낸 8월 답장</span></span></button></div>`
          : `<div class="slip-row"><span>${r[0]}</span><span>${fmt(r[1])}</span></div>`).join('')}
        <div class="slip-row total"><span>공제 합계</span><span>${fmt(ded)}</span></div>
      </div>
      <p class="mini-note">월급명세서의 그 한 줄에 대한 답장 — 사업장 급여명세서에 공단이 제공한 ‘답장 QR’이 붙어 있어요. (시연용 가상 명세서)</p>
      <div style="height:${30}px"></div>
    </div>`;
}

/* =========================================================
   설정 앱
   ========================================================= */
function settingsHTML() {
  return `
    <div class="nav"><button class="back" style="visibility:hidden">${I.back}</button></div>
    <div class="scroll">
      <div class="large-title">설정</div>
      <div class="group-h">시연</div>
      <div class="group">
        <button class="row" data-action="restart"><span class="ri" style="background:var(--coral)">${I.reply}</span>처음부터 다시 보기</button>
        <button class="row" data-action="switch-persona"><span class="ri" style="background:#5856D6">${I.bubble.replace('<svg', '<svg width="16" height="16"')}</span>다른 사람의 휴대폰으로 보기<span class="rv">${P.name}</span></button>
        <button class="row" data-action="about"><span class="ri" style="background:var(--ink)">i</span>이 시연에 대하여</button>
      </div>
      <div class="group-foot">이 휴대폰은 2027년 8월 25일, ‘Re: 건강보험’이 시행된 세계를 보여주는 공모전 시연용 화면이에요.</div>
      <div class="group">
        <button class="row" data-action="dead"><span class="ri" style="background:#FF9500">✈</span>에어플레인 모드</button>
        <button class="row" data-action="dead"><span class="ri" style="background:#007AFF">≋</span>Wi-Fi<span class="rv">Home_5G</span></button>
        <button class="row" data-action="dead"><span class="ri" style="background:#FF3B30">●</span>알림</button>
      </div>
    </div>`;
}
function aboutHTML() {
  return `
    ${navBar('설정', '이 시연에 대하여')}
    <div class="scroll">
      <div class="info-card" style="margin-top:12px"><h4><span class="re">Re:</span> 건강보험 — 보험료에 답장합니다</h4><p>공모전 이름 RE:BOOM의 ‘RE:’를 메일 제목의 ‘Re:’, 즉 답장으로 읽었어요. 국민은 50년 동안 매달 보험료를 보내왔지만 공단은 다음 달 고지서만 다시 보냈어요. 이 제안은 공단이 처음으로 매달 보험료에 답장하는 기관이 되자는 것이에요.</p></div>
      <div class="info-card"><h4>RE:PLY × RE:VEAL</h4><p>RE:PLY는 형식이에요. 공단이 매달 보험료에 답해요. RE:VEAL은 내용이에요. 병원 영수증의 작은 ‘공단부담금’ 칸에 묻혀 있던 혜택을 숫자로 꺼내 보여줘요.</p></div>
      <div class="info-card"><h4>답장 한 통의 네 줄</h4><p>① 이번 달 받은 것 ② 지금까지 받은 것 ③ 지켜지고 있는 것 ④ 함께 지킨 것, 그리고 아직 챙기지 않은 혜택이 있으면 추신 한 줄.</p></div>
      <div class="info-card"><h4>새 매체 없이</h4><p>이미 매달 보내는 모바일 고지, 건강보험 앱, 사업장 급여명세서, 종이 고지서 뒷면을 그대로 매체로 써요. 2027년 7월 1일 건강보장 50주년 ‘첫 답장의 날’에 시작해요.</p></div>
      <p class="fine" style="margin-bottom:40px">모든 인물·금액·직원 이름·편지는 시연을 위한 가상 데이터입니다. 실제 국민건강보험공단의 서비스 화면이 아닙니다.</p>
    </div>`;
}

/* =========================================================
   공유 시트
   ========================================================= */
function shareSheet(key) {
  const enc = (P.letters[key] && P.letters[key].enclosed) || P.letters.aug.enclosed;
  openSheet(`
    <h3>답장 공유하기</h3>
    <div class="share-card">
      <small>Re: ${P.letters[key] ? P.letters[key].month : 8}월 건강보험료에 동봉된 편지</small>
      <p>“${enc.body[enc.body.length - 2]}”</p>
      <div class="sc-foot"><span>— ${enc.sign}</span><span><span class="re">Re:</span> 건강보험</span></div>
    </div>
    <div class="share-targets">
      <button data-action="share-target" data-t="메시지"><span class="st ic-msg">${I.bubble.replace('<svg', '<svg width="30" height="30"')}</span>메시지</button>
      <button data-action="share-target" data-t="메일"><span class="st" style="background:#2F80ED;color:#fff">${I.env.replace('width="20" height="20"', 'width="28" height="28"')}</span>메일</button>
      <button data-action="share-target" data-t="스토리"><span class="st" style="background:linear-gradient(45deg,#F9B33A,#E4405F,#7B3FE4);color:#fff">${I.cam.replace('<svg', '<svg width="26" height="26"')}</span>스토리</button>
      <button data-action="copy-link"><span class="st" style="background:#EFEFF4;color:#333">${I.share}</span>링크 복사</button>
    </div>
    <div class="privacy-line">${I.pin} 내 금액과 진료 내역은 공유되지 않아요. 동봉된 편지만 공유돼요.</div>`);
}

/* =========================================================
   이벤트
   ========================================================= */
const A = {
  persona: (t) => start(t.dataset.id),
  noti: async (t) => {
    const target = t.dataset.target;
    $('#lockHint') && $('#lockHint').classList.remove('show');
    haptic(6);
    await faceId('Face ID');
    unlock();
    await wait(120);
    if (target === 'payslip') { await openApp('payslip'); return; }
    await openApp('messages');
    openThread(true);
  },
  app: async (t) => {
    const id = t.dataset.app;
    await openApp(id, t.querySelector('.ic') || t);
  },
  dead: (t) => {
    const ic = t.closest('.icon'); if (ic) { ic.classList.remove('wiggle'); void ic.offsetWidth; ic.classList.add('wiggle'); }
    haptic(4); toast('이 시연에서는 열리지 않아요');
  },
  'dead-thread': () => toast('이 시연에서는 열리지 않아요'),
  back: () => popPage(),
  'open-thread': () => openThread(false),
  'open-letter': (t) => openLetterFlow(t.dataset.key, t),
  'open-first': (t) => openLetterFlow('first', t),
  'payslip-reply': (t) => openLetterFlow('aug', t),
  'auth-go': async () => {
    closeAllSheets();
    await wait(200);
    await faceId('건강보험 간편인증');
    S.authed = true;
    const cb = pendingAuth; pendingAuth = null; cb && cb();
  },
  'sheet-close': () => { pendingAuth = null; closeAllSheets(); },
  'goto-ask': async () => {
    S.tab = 'ask';
    if (!cur || cur.id !== 'nhis') { await openApp('nhis'); }
    else {
      $$(':scope > .page.pushed', cur.el).forEach((p) => { p.classList.remove('in'); setTimeout(() => p.remove(), 430); });
      $('.page.base', cur.el).classList.remove('behind');
      switchTab('ask');
    }
    setTimeout(() => { const i = $('#askInput'); if (i && !matchMedia('(pointer: coarse)').matches) i.focus(); }, 500);
  },
  tab: (t) => switchTab(t.dataset.tab),
  expand: (t) => {
    t.classList.toggle('open');
    const b = t.nextElementSibling; b.classList.toggle('open');
    if (b.classList.contains('open')) setTimeout(() => $$('.b-n', b).forEach((x) => (x.style.width = x.dataset.w + '%')), 120);
    haptic(4);
  },
  ps: async (t) => {
    const key = t.dataset.key; const ps = P.letters[key].ps || P.letters.aug.ps;
    t.textContent = '처리하고 있어요…'; t.disabled = true;
    await wait(900);
    S.psDone[key] = true;
    const box = t.closest('.ps'); box.classList.add('done');
    t.outerHTML = psDoneHTML(ps);
    haptic([10, 40, 10]); ding();
  },
  'open-enclosed': async (t) => {
    const key = t.dataset.key;
    t.classList.add('opening'); haptic(8);
    await wait(650);
    S.opened[key] = true;
    const enc = P.letters[key].enclosed || P.letters.aug.enclosed;
    const wrap = t.parentElement;
    t.remove();
    wrap.insertAdjacentHTML('beforeend', handLetterHTML(enc));
    const sc = wrap.closest('.scroll');
    setTimeout(() => sc.scrollTo({ top: wrap.offsetTop - 60, behavior: 'smooth' }), 100);
  },
  share: (t) => shareSheet(t.dataset.key || 'aug'),
  'share-target': (t) => { closeAllSheets(); setTimeout(() => toast(`${t.dataset.t}(으)로 공유했어요 · 시연`), 300); },
  'copy-link': async () => {
    const url = location.href.split('#')[0];
    try { await navigator.clipboard.writeText(url); toast('이 시연 사이트 링크를 복사했어요'); }
    catch (e) { toast('링크 복사를 지원하지 않는 환경이에요'); }
    closeAllSheets();
  },
  'ask-chip': (t) => { const i = +t.dataset.i; ask(P.questions[i].q, i); },
  'ask-send': () => sendAsk(),
  video: () => toast('시연에서는 영상이 재생되지 않아요'),
  about: () => pushPage(aboutHTML()),
  restart: () => restart(),
  'switch-persona': () => { goHomeInstant(); renderIntro(); },
};

function switchTab(tab) {
  if (!cur || cur.id !== 'nhis') return;
  S.tab = tab;
  $$('.tabview', cur.el).forEach((v) => v.classList.toggle('on', v.dataset.tab === tab));
  $$('.tabbar button', cur.el).forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  if (tab === 'ask') { const s = $('.tabview[data-tab="ask"] .scroll', cur.el); s.scrollTop = s.scrollHeight; }
  haptic(4);
}
function sendAsk() {
  const inp = $('#askInput'); if (!inp) return;
  const v = inp.value.trim(); if (!v) return;
  inp.value = ''; $('#askBtn').disabled = true;
  const qi = P.questions.findIndex((q, i) => !S.asked.includes(i) && q.q.replace(/\s/g, '') === v.replace(/\s/g, ''));
  ask(v, qi >= 0 ? qi : undefined);
}
function goHomeInstant() {
  closeAllSheets(true);
  if (cur) { cur.el.remove(); cur = null; }
  homeEl.classList.remove('behind');
}
function restart() {
  goHomeInstant();
  lockEl.classList.remove('unlocked'); lockEl.style.transform = '';
  renderIntro();
}

screen.addEventListener('click', (e) => {
  if (suppressClick) { e.preventDefault(); e.stopPropagation(); return; }
  const t = e.target.closest('[data-action]');
  if (!t || !screen.contains(t)) return;
  const fn = A[t.dataset.action];
  if (fn) { e.preventDefault(); fn(t, e); }
}, true);
document.querySelector('.panel').addEventListener('click', (e) => {
  const t = e.target.closest('[data-action]');
  if (t && A[t.dataset.action]) A[t.dataset.action](t, e);
});
screen.addEventListener('input', (e) => { if (e.target.id === 'askInput') $('#askBtn').disabled = !e.target.value.trim(); });
screen.addEventListener('keydown', (e) => { if (e.target.id === 'askInput' && e.key === 'Enter' && !e.isComposing) { e.preventDefault(); sendAsk(); } });
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());

/* ---------------- 기기 크기 맞추기 ---------------- */
function fit() {
  const mobile = matchMedia('(max-width: 600px), (max-height: 520px) and (pointer: coarse)').matches;
  if (mobile) { document.documentElement.style.removeProperty('--s'); return; }
  const panelShown = getComputedStyle($('.panel')).display !== 'none';
  const s = Math.min(1, (innerHeight - 40) / 868, (innerWidth - (panelShown ? 470 : 40)) / 414);
  document.documentElement.style.setProperty('--s', Math.max(0.5, s).toFixed(3));
}
addEventListener('resize', fit);
fit();

/* ---------------- QR (데스크톱 패널) ---------------- */
try {
  const url = location.href.split('#')[0].split('?')[0];
  const qr = qrcode(0, 'M'); qr.addData(url); qr.make();
  $('#qr').innerHTML = qr.createImgTag(4, 0);
} catch (e) {}

/* ---------------- 시작 ---------------- */
tick();
renderIntro();
})();
