/* ============================================================
   REALITY CHECK CALL BOOKING — part of the homepage enquiry form
   Adds a "Select a time for your Reality Check call" calendar to the
   form: weekdays only (Monday to Friday), one-hour slots from 1pm to 5pm
   UK time (GMT in winter, BST in summer). The chosen slot goes into the hidden #call-slot input,
   which the form's own submit code saves with the application.
   After a successful submit, the page calls AFNCallBooking.showThanks().
   ============================================================ */
(function () {
  'use strict';

  const SLOTS = [13, 14, 15, 16];          // start hours: 1pm, 2pm, 3pm, 4pm (each lasts one hour)
  const TZ = 'Europe/London';              // UK time: clocks change for summer (GMT/BST), handled below
  const TZ_NAME = 'UK time';

  const root = document.getElementById('call-booking');
  const input = document.getElementById('call-slot');
  if (!root || !input) return;
  const form = input.form;

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const pad = (n) => String(n).padStart(2, '0');
  const hour12 = (h) => (h % 12 || 12) + ':00' + (h < 12 ? 'am' : 'pm');
  const slotLabel = (h) => hour12(h).replace(':00', '') + '–' + hour12(h + 1).replace(':00', '');
  const key = (y, m, d) => y + '-' + pad(m + 1) + '-' + pad(d);

  // The date and time in the UK at a given moment, as numbers.
  const ukFmt = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
  const ukParts = (date) => {
    const o = {}; ukFmt.formatToParts(date).forEach((x) => { o[x.type] = Number(x.value); });
    return o;
  };
  // The exact moment of a UK date and hour (allows for GMT/BST).
  const ukMoment = (y, m, d, h) => {
    const guess = Date.UTC(y, m, d, h);
    const p = ukParts(new Date(guess));
    const offset = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - guess;
    return new Date(guess - offset);
  };

  // Today's date in the UK. Calls can be booked from the next weekday onwards.
  const ukNow = ukParts(new Date());
  const earliest = new Date(Date.UTC(ukNow.year, ukNow.month - 1, ukNow.day + 1));
  while (earliest.getUTCDay() === 0 || earliest.getUTCDay() === 6) earliest.setUTCDate(earliest.getUTCDate() + 1);
  const earliestKey = key(earliest.getUTCFullYear(), earliest.getUTCMonth(), earliest.getUTCDate());

  let viewY = earliest.getUTCFullYear(), viewM = earliest.getUTCMonth();
  let picked = null;   // { y, m, d }
  let pickedHour = null;

  root.innerHTML = `
    <div class="cb-cal">
      <div class="cb-head">
        <button type="button" class="cb-nav" data-step="-1" aria-label="Previous month">←</button>
        <strong class="cb-month" aria-live="polite"></strong>
        <button type="button" class="cb-nav" data-step="1" aria-label="Next month">→</button>
      </div>
      <div class="cb-week" aria-hidden="true"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div>
      <div class="cb-grid" role="group" aria-label="Choose a date"></div>
    </div>
    <div class="cb-times">
      <div class="cb-times-title">Choose a time</div>
      <p class="cb-times-note">One-hour calls, Monday to Friday, shown in ${TZ_NAME}.</p>
      <div class="cb-slots" role="group" aria-label="Choose a time"></div>
      <p class="cb-chosen" aria-live="polite"></p>
    </div>
    <p class="cb-error" role="alert" hidden>Please choose a date and time for your Reality Check call.</p>`;

  const monthEl = root.querySelector('.cb-month');
  const grid = root.querySelector('.cb-grid');
  const slotsEl = root.querySelector('.cb-slots');
  const chosenEl = root.querySelector('.cb-chosen');
  const errorEl = root.querySelector('.cb-error');
  const prevBtn = root.querySelector('[data-step="-1"]');

  function renderMonth() {
    monthEl.textContent = MONTHS[viewM] + ' ' + viewY;
    prevBtn.disabled = viewY === earliest.getUTCFullYear() && viewM === earliest.getUTCMonth();
    const first = new Date(Date.UTC(viewY, viewM, 1)).getUTCDay();   // 0 = Sunday
    const lead = (first + 6) % 7;                                    // weeks start on Monday
    const days = new Date(Date.UTC(viewY, viewM + 1, 0)).getUTCDate();
    let html = '<span class="cb-blank"></span>'.repeat(lead);
    for (let d = 1; d <= days; d++) {
      const wd = new Date(Date.UTC(viewY, viewM, d)).getUTCDay();
      const k = key(viewY, viewM, d);
      const off = wd === 0 || wd === 6 || k < earliestKey;
      const on = picked && k === key(picked.y, picked.m, picked.d);
      html += `<button type="button" class="cb-day${on ? ' is-picked' : ''}" data-d="${d}"${off ? ' disabled' : ''} aria-pressed="${on}" aria-label="${DAYS[wd]} ${d} ${MONTHS[viewM]} ${viewY}${off ? ', not available' : ''}">${d}</button>`;
    }
    grid.innerHTML = html;
  }

  // The same slot in the visitor's own time zone, if that is different from the UK's.
  function localHint(p, h) {
    const start = ukMoment(p.y, p.m, p.d, h);
    const end = new Date(start.getTime() + 3600e3);
    if (start.getHours() === h && start.getDate() === p.d) return '';
    const t = (x) => x.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const sameDay = start.getDate() === p.d;
    return ` That’s ${t(start)}–${t(end)} your time${sameDay ? '' : ' on ' + start.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}.`;
  }

  function renderSlots() {
    if (!picked) {
      slotsEl.innerHTML = '<p class="cb-empty">Pick a weekday on the calendar first.</p>';
      chosenEl.textContent = '';
      return;
    }
    slotsEl.innerHTML = SLOTS.map((h) => `<button type="button" class="cb-slot${h === pickedHour ? ' is-picked' : ''}" data-h="${h}" aria-pressed="${h === pickedHour}">${slotLabel(h)}</button>`).join('');
    if (pickedHour == null) { chosenEl.textContent = ''; return; }
    chosenEl.textContent = 'Your call: ' + describe() + '.' + localHint(picked, pickedHour);
  }

  function describe() {
    const wd = new Date(Date.UTC(picked.y, picked.m, picked.d)).getUTCDay();
    return `${DAYS[wd]} ${picked.d} ${MONTHS[picked.m]} ${picked.y}, ${slotLabel(pickedHour)} ${TZ_NAME}`;
  }

  function sync() {
    input.value = picked && pickedHour != null ? describe() : '';
    if (input.value) errorEl.hidden = true;
  }

  root.addEventListener('click', (e) => {
    const nav = e.target.closest('.cb-nav');
    if (nav && !nav.disabled) {
      viewM += Number(nav.dataset.step);
      if (viewM < 0) { viewM = 11; viewY--; } else if (viewM > 11) { viewM = 0; viewY++; }
      renderMonth();
      return;
    }
    const day = e.target.closest('.cb-day');
    if (day && !day.disabled) {
      picked = { y: viewY, m: viewM, d: Number(day.dataset.d) };
      renderMonth(); renderSlots(); sync();
      const first = slotsEl.querySelector('.cb-slot');
      if (first) first.focus({ preventScroll: true });
      return;
    }
    const slot = e.target.closest('.cb-slot');
    if (slot) { pickedHour = Number(slot.dataset.h); renderSlots(); sync(); slotsEl.querySelector('.is-picked').focus({ preventScroll: true }); }
  });

  // A call time is required: stop the form submitting until one is chosen.
  // (Runs before the page's own submit code, which saves the application.)
  document.addEventListener('submit', (e) => {
    if (e.target !== form || input.value) return;
    if (!form.checkValidity()) return; // let the browser point out other missing fields first
    e.preventDefault();
    e.stopImmediatePropagation();
    errorEl.hidden = false;
    root.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, true);

  // Clearing the form (after a successful submit) clears the chosen call too.
  form.addEventListener('reset', () => {
    picked = null; pickedHour = null; input.value = ''; errorEl.hidden = true;
    viewY = earliest.getUTCFullYear(); viewM = earliest.getUTCMonth();
    renderMonth(); renderSlots();
  });

  renderMonth();
  renderSlots();

  // Thank-you card shown over the form once the application has been saved.
  function showThanks(callText) {
    const wrap = document.createElement('div');
    wrap.className = 'cb-thanks';
    wrap.setAttribute('role', 'alertdialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 'cb-thanks-title');
    wrap.innerHTML = `
      <div class="cb-thanks-card">
        <div class="cb-thanks-mark" aria-hidden="true">✓</div>
        <h3 id="cb-thanks-title">Thank you for submitting your application</h3>
        <p>A member of our team will be in touch soon.</p>
        ${callText ? `<p class="cb-thanks-call"><span>Requested Reality Check call</span>${callText.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))}</p>` : ''}
        <button type="button" class="btn ink">OK</button>
      </div>`;
    const overlay = document.getElementById('overlay') || document.body;
    overlay.appendChild(wrap);
    const btn = wrap.querySelector('button');
    const close = () => {
      wrap.remove();
      const t = document.getElementById('receipt-title');
      if (t) t.focus();
    };
    btn.addEventListener('click', close);
    wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    requestAnimationFrame(() => { wrap.classList.add('is-in'); btn.focus(); });
  }
  window.AFNCallBooking = { showThanks };
})();
