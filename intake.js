/* ============================================================
   IN-DEPTH APPLICATION QUESTIONS — homepage enquiry form
   Adds the Thailand Reality Check intake questions to the existing form,
   grouped into numbered sections, with a "time to complete / have these
   ready" box at the top. The form's original questions keep their order;
   the new ones are slotted in around them.

   - Player pathways (Reality Check, Club-Ready Sprint, Pro Pathway): all
     sections show. Coaching / other roles and general enquiries: the
     player-only questions are hidden and not required.
   - Answers are kept on this device as the person types (so they can
     come back and finish later) and cleared once the form is submitted.
   - On submit the page asks AFNIntake for: details() (all answers, saved
     in the application's "details" field), links() (key links, added to
     the footage/portfolio links staff see) and summaryText() (for the
     applicant's copy of their answers).
   ============================================================ */
(function () {
  'use strict';

  const form = document.getElementById('appform');
  const sel = document.getElementById('pathway');
  if (!form || !sel) return;
  const grid = form.querySelector('.formgrid');
  const fieldOf = (id) => { const el = document.getElementById(id); return el && el.closest('.field'); };

  const PLAYER_PATHWAYS = ['Reality Check', 'Club-Ready Sprint', 'Pro Pathway'];
  const val = (name) => { const el = form.querySelector(`[name="${name}"]`); return el && !el.disabled ? el.value.trim() : ''; };
  const pick = (name) => { const el = form.querySelector(`[name="${name}"]:checked`); return el && !el.disabled ? el.value : ''; };
  const picks = (name) => [...form.querySelectorAll(`[name="${name}"]:checked`)].filter((el) => !el.disabled).map((el) => el.value);
  const isPlayer = () => PLAYER_PATHWAYS.includes(sel.value);

  const POSITIONS = [['GK', 'Goalkeeper'], ['RB', 'Right back'], ['CB', 'Centre back'], ['LB', 'Left back'], ['RWB', 'Right wing-back'], ['LWB', 'Left wing-back'], ['DM', 'Defensive mid'], ['CM', 'Central mid'], ['AM', 'Attacking mid'], ['RW', 'Right winger'], ['LW', 'Left winger'], ['ST', 'Striker']];
  const AGE_GROUPS = ['U15', 'U16', 'U17', 'U18', 'U19', 'U20', 'U21', 'U23', 'Senior'];
  const LEVELS = [['Thai League 1', 'T1', 'Thai League 1'], ['Thai League 2', 'T2', 'Thai League 2'], ['Thai League 3', 'T3', 'Thai League 3'], ['Semi-pro / amateur', '', 'Semi-pro / amateur'], ['Open — advise me', '', 'Open — advise me']];
  const DRAFT = 'afn-enquiry-draft-v1';

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const yesNo = (name, label) => `
    <div class="field full ix-q"><span class="ix-label">${label} *</span>
      <div class="ix-choices" role="radiogroup" aria-label="${esc(label)}">
        <label class="ix-chip"><input type="radio" name="${name}" value="Yes" required><span>Yes</span></label>
        <label class="ix-chip"><input type="radio" name="${name}" value="No"><span>No</span></label>
      </div></div>`;
  const heading = (n, title, sub, playerOnly) =>
    h(`<div class="ix-head${playerOnly ? ' ix-player' : ''}"><span class="ix-num">${n}</span><div><h3>${title}</h3><p>${sub}</p></div></div>`);

  // ---------- the "before you start" box ----------
  const intro = h(`
    <div class="ix-intro">
      <div class="ix-time"><strong>About 15 minutes</strong><span>Set the time aside: this is a commitment. The more complete and honest your answers, the more useful our assessment will be.</span></div>
      <div class="ix-ready">
        <h4>Have these ready before you start</h4>
        <ul>
          <li>Your <b>Transfermarkt profile link</b> (search your name on transfermarkt.com, open your page and copy the link)</li>
          <li>A link to <b>one full match</b> and your <b>highlights from the last 12 months</b> (YouTube, Veo, Google Drive, Dropbox or WeTransfer, set so anyone with the link can view)</li>
          <li>Your <b>full club history</b>: clubs, countries, levels and seasons</li>
          <li><b>Dates and recovery details</b> for any significant injuries</li>
          <li>An honest view of <b>why Thailand</b> and the level you're aiming for</li>
        </ul>
        <p class="ix-save">Your answers are saved on this device as you go, so you can come back and finish later.</p>
      </div>
    </div>`);

  // ---------- new question blocks ----------
  const aboutExtra = h(`
    <fieldset class="ix-set ix-player">
      <div class="field"><label for="ix-dob">Date of birth *</label><input type="date" id="ix-dob" name="x-dob" required max="${new Date().toISOString().slice(0, 10)}" min="1950-01-01"><small class="ix-age" id="ix-age"></small></div>
      <div class="field"><label for="ix-nat">Nationality *</label><input id="ix-nat" name="x-nat" maxlength="80" required placeholder="e.g. English"></div>
      <div class="field"><label for="ix-phone">WhatsApp / phone</label><input id="ix-phone" name="x-phone" type="tel" maxlength="40" placeholder="Include country code, e.g. +44"></div>
      <div class="field ix-q"><span class="ix-label">Preferred foot *</span>
        <div class="ix-choices" role="radiogroup" aria-label="Preferred foot">
          ${['Right', 'Left', 'Both'].map((f, i) => `<label class="ix-chip"><input type="radio" name="x-foot" value="${f}"${i === 0 ? ' required' : ''}><span>${f}</span></label>`).join('')}
        </div></div>
      <div class="field full ix-q"><span class="ix-label">Preferred position(s) * <em>select all that apply</em></span>
        <div class="ix-choices ix-pos" id="ix-pos">
          ${POSITIONS.map(([a, n]) => `<label class="ix-chip"><input type="checkbox" name="x-pos" value="${a}"><span><b>${a}</b> ${n}</span></label>`).join('')}
        </div></div>
    </fieldset>`);

  const photoField = h(`
    <fieldset class="ix-set ix-player">
      <div class="field full ix-photo-field"><span class="ix-label">Player profile photo * <em>a clear, recent photo of your face, like a passport or squad photo</em></span>
        <div class="ix-photo">
          <div class="ix-photo-frame" id="ix-photo-frame" aria-hidden="true"><span>No photo yet</span></div>
          <div class="ix-photo-side">
            <label class="ix-photo-btn" for="ix-photo-file">Choose a photo</label>
            <input type="file" id="ix-photo-file" accept="image/*" class="ix-photo-input" required>
            <button type="button" class="ix-photo-remove" id="ix-photo-remove" hidden>Remove photo</button>
            <small class="ix-help" id="ix-photo-note">JPG, PNG or a phone photo. It's resized to a small profile picture.</small>
          </div>
        </div></div>
    </fieldset>`);

  const clubExtra = h(`
    <fieldset class="ix-set ix-player">
      <div class="field"><label for="ix-club-country">Current club: country</label><input id="ix-club-country" name="x-club-country" maxlength="80" placeholder="e.g. England"></div>
      <div class="field"><label for="ix-club-league">Current club: league / division</label><input id="ix-club-league" name="x-club-league" maxlength="120" placeholder="e.g. National League North"></div>
      <div class="field"><label for="ix-club-joined">Joined current club</label><input id="ix-club-joined" name="x-club-joined" maxlength="40" placeholder="e.g. July 2025"></div>
      <div class="field"><label for="ix-tm">Transfermarkt profile *</label><input id="ix-tm" name="x-tm" type="url" maxlength="300" required placeholder="https://www.transfermarkt.com/…">
        <label class="ix-tick"><input type="checkbox" id="ix-tm-none" name="x-tm-none"> I don't have a Transfermarkt profile</label></div>
    </fieldset>`);

  const historyExtra = h(`
    <fieldset class="ix-set ix-player">
      <div class="field full"><span class="ix-label">Previous clubs <em>add as many as you need, most recent first</em></span>
        <div id="ix-clubs" class="ix-rows"></div>
        <button type="button" class="ix-add" data-add="club">+ Add a previous club</button></div>
      ${yesNo('x-intl', 'Have you represented your national team?')}
      <div class="ix-if" data-if="x-intl" hidden>
        <div class="field"><label for="ix-intl-nation">Nation represented</label><input id="ix-intl-nation" name="x-intl-nation" maxlength="80"></div>
        <div class="field"><label for="ix-intl-caps">Total caps / appearances</label><input id="ix-intl-caps" name="x-intl-caps" maxlength="40"></div>
        <div class="field full ix-q"><span class="ix-label">Age group(s)</span>
          <div class="ix-choices">${AGE_GROUPS.map((g) => `<label class="ix-chip"><input type="checkbox" name="x-intl-ages" value="${g}"><span>${g}</span></label>`).join('')}</div></div>
      </div>
    </fieldset>`);

  const injuries = h(`
    <fieldset class="ix-set ix-player">
      <div class="field full"><span class="ix-label">Complete injury history * <em>one entry per significant injury</em></span>
        <div id="ix-injuries" class="ix-rows"></div>
        <button type="button" class="ix-add" data-add="injury">+ Add an injury</button>
        <label class="ix-tick"><input type="checkbox" id="ix-no-injuries" name="x-no-injuries"> I have no significant injury history</label></div>
    </fieldset>`);

  const videoExtra = h(`
    <fieldset class="ix-set ix-player">
      ${yesNo('x-yt', 'Do you have a YouTube channel?')}
      <div class="ix-if" data-if="x-yt" hidden>
        <div class="field full"><label for="ix-yt-link">Link to your YouTube channel *</label><input id="ix-yt-link" name="x-yt-link" type="url" maxlength="300" placeholder="https://www.youtube.com/@…"></div>
      </div>
      <div class="field full ix-box"><label for="ix-full">Footage of 1 full game *</label>
        <ol class="ix-steps"><li>Upload the video to YouTube (unlisted is fine), Veo, Google Drive, Dropbox or WeTransfer</li><li>Set the link so anyone with it can view</li><li>Paste the link below</li></ol>
        <input id="ix-full" name="x-full" type="url" maxlength="400" required placeholder="https://…">
        <div class="ix-trio">
          <label>Match<input name="x-full-match" maxlength="120" placeholder="e.g. Brackley v Chorley"></label>
          <label>Date played<input name="x-full-date" type="date"></label>
          <label>Shirt number / how to spot you<input name="x-full-shirt" maxlength="120" placeholder="e.g. No. 7, white boots"></label>
        </div></div>
      <div class="field full"><label for="ix-hl">Highlights from the last 12 months *</label><input id="ix-hl" name="x-hl" type="url" maxlength="400" required placeholder="https://…"><small class="ix-help">Same steps as above. Clips should be from matches in the last 12 months.</small></div>
    </fieldset>`);

  const asiaExtra = h(`
    <fieldset class="ix-set ix-player">
      ${yesNo('x-asia', 'Have you visited Thailand or other Asian countries before?')}
      <div class="ix-if" data-if="x-asia" hidden><div class="field full"><label for="ix-asia-d">Where, when and why?</label><textarea id="ix-asia-d" name="x-asia-detail" rows="2" maxlength="1000"></textarea></div></div>
      ${yesNo('x-abroad', 'Have you lived outside your home country for longer than 1 year?')}
      <div class="ix-if" data-if="x-abroad" hidden><div class="field full"><label for="ix-abroad-d">Where, and for how long?</label><textarea id="ix-abroad-d" name="x-abroad-detail" rows="2" maxlength="1000"></textarea></div></div>
      <div class="field full ix-q"><span class="ix-label">What level do you want to play in Thailand? *</span>
        <div class="ix-choices">${LEVELS.map(([v, tag, label], i) => `<label class="ix-chip"><input type="radio" name="x-target" value="${v}"${i === 0 ? ' required' : ''}><span>${tag ? `<b>${tag}</b> ` : ''}${label}</span></label>`).join('')}</div></div>
    </fieldset>`);

  // ---------- put everything in order ----------
  const ORDER = [
    intro,
    heading('01', 'About you', 'The basics our coaches need to place you.'),
    fieldOf('name'), fieldOf('email'), form.querySelector('.pp-source'), form.querySelector('.pp-field'),
    photoField, aboutExtra, fieldOf('residence'), fieldOf('position'),
    heading('02', 'Playing history', 'Where you play now, where you\'ve played, and at what level.'),
    fieldOf('experience'), clubExtra, fieldOf('level'), historyExtra,
    heading('03', 'Injury history', 'A complete, honest record. Clubs will ask, and medicals will find out.', true),
    injuries,
    heading('04', 'Video & evidence', 'Footage is the single most important part of any assessment.'),
    fieldOf('footage'), videoExtra, fieldOf('links'),
    heading('05', 'You & Thailand', 'Football is only half of it. Life away from home is the other half.'),
    asiaExtra, fieldOf('message'),
    heading('06', 'Your Reality Check call', 'Pick a time for your call with the team.'),
    form.querySelector('.cb-field')
  ].filter(Boolean);
  ORDER.forEach((el) => grid.appendChild(el));
  // "Why Thailand? What are your goals?" and the CV links box sit full width in their sections
  [fieldOf('message'), fieldOf('links')].forEach((f) => f && f.classList.add('full'));

  // ---------- repeatable rows: previous clubs and injuries ----------
  const ROWS = {
    club: { box: document.getElementById('ix-clubs'), title: 'Previous club', fields: [
      ['club', 'Club name', 'text', 120], ['country', 'Country', 'text', 80], ['level', 'League / level', 'text', 120],
      ['from', 'From (year)', 'text', 9], ['to', 'To (year)', 'text', 9], ['notes', 'Appearances, goals or notes', 'text', 300]] },
    injury: { box: document.getElementById('ix-injuries'), title: 'Injury', fields: [
      ['injury', 'Injury / body area', 'text', 120], ['when', 'When', 'text', 40],
      ['out', 'Time out', ['Under 1 week', '1–4 weeks', '1–3 months', '3–6 months', '6–12 months', 'Over 12 months']],
      ['surgery', 'Surgery?', ['No', 'Yes']],
      ['status', 'Current status', ['Fully recovered', 'Recovered — managing', 'Currently injured']],
      ['details', 'Details / recurrence', 'text', 400]] }
  };
  function addRow(kind, values) {
    const spec = ROWS[kind], row = document.createElement('div');
    row.className = 'ix-row';
    row.dataset.kind = kind;
    row.innerHTML = `<div class="ix-row-head"><strong>${spec.title}</strong><button type="button" class="ix-remove" aria-label="Remove this ${spec.title.toLowerCase()}">×</button></div>
      <div class="ix-row-grid">${spec.fields.map(([k, label, type, max]) => Array.isArray(type)
        ? `<label>${label}<select data-k="${k}"><option value="">Select</option>${type.map((o) => `<option>${o}</option>`).join('')}</select></label>`
        : `<label${k === 'notes' || k === 'details' ? ' class="ix-wide"' : ''}>${label}<input data-k="${k}" maxlength="${max}"${k === 'club' || k === 'injury' ? ' required' : ''}></label>`).join('')}</div>`;
    if (values) row.querySelectorAll('[data-k]').forEach((el) => { if (values[el.dataset.k] != null) el.value = values[el.dataset.k]; });
    spec.box.appendChild(row);
    checkInjuries();
    return row;
  }
  const rowsOf = (kind) => [...ROWS[kind].box.querySelectorAll('.ix-row')].map((row) => {
    const o = {}; row.querySelectorAll('[data-k]').forEach((el) => { o[el.dataset.k] = el.value.trim(); }); return o;
  }).filter((o) => Object.values(o).some(Boolean));

  form.addEventListener('click', (e) => {
    const add = e.target.closest('.ix-add');
    if (add) { const r = addRow(add.dataset.add); r.querySelector('input').focus(); saveDraft(); return; }
    const rm = e.target.closest('.ix-remove');
    if (rm) { rm.closest('.ix-row').remove(); checkInjuries(); saveDraft(); }
  });

  // ---------- rules: required-if, at-least-one, age ----------
  const noInj = document.getElementById('ix-no-injuries');
  const tm = document.getElementById('ix-tm'), tmNone = document.getElementById('ix-tm-none');
  const ytLink = document.getElementById('ix-yt-link');
  function checkInjuries() {
    const any = ROWS.injury.box.querySelector('.ix-row');
    noInj.setCustomValidity(any || noInj.checked || noInj.disabled ? '' : 'Add at least one injury, or tick “I have no significant injury history”.');
  }
  function checkPositions() {
    const first = form.querySelector('input[name="x-pos"]');
    const any = form.querySelector('input[name="x-pos"]:checked');
    first.setCustomValidity(any || first.disabled ? '' : 'Please select at least one position.');
  }
  function checkConditions() {
    form.querySelectorAll('.ix-if').forEach((box) => {
      const on = (form.querySelector(`input[name="${box.dataset.if}"]:checked`) || {}).value === 'Yes';
      box.hidden = !on;
      box.querySelectorAll('input,textarea,select').forEach((el) => { el.disabled = !on || el.closest('fieldset').disabled; });
    });
    ytLink.required = !ytLink.disabled;
    tm.required = !tmNone.checked; tm.disabled = tmNone.checked || tmNone.disabled;
    if (tmNone.checked) tm.value = '';
  }
  function showAge() {
    const v = document.getElementById('ix-dob').value, out = document.getElementById('ix-age');
    if (!v) { out.textContent = ''; return; }
    const b = new Date(v + 'T00:00:00'), t = new Date();
    let a = t.getFullYear() - b.getFullYear();
    if (t < new Date(t.getFullYear(), b.getMonth(), b.getDate())) a--;
    out.textContent = a >= 0 && a < 80 ? 'Age ' + a : '';
  }

  // Player-only questions are hidden (and not required) for coaching/other roles and general enquiries.
  // Players pick positions from the buttons, so the free-text "Playing position / professional
  // role" box is only shown for coaching / other roles and general enquiries. For players it is
  // filled in from their chosen positions (staff still see it as "Position or role").
  const roleField = fieldOf('position'), roleInput = document.getElementById('position');
  const NAMES = Object.fromEntries(POSITIONS);
  function syncRole() {
    if (!PLAYER_PATHWAYS.includes(sel.value) || !roleInput) return;
    roleInput.value = picks('x-pos').map((a) => NAMES[a] || a).join(', ').slice(0, 160);
  }
  function applyPathway() {
    const player = PLAYER_PATHWAYS.includes(sel.value);
    if (roleField) {
      if (player && !roleField.hidden) roleInput.value = '';
      if (!player && roleField.hidden) roleInput.value = '';
      roleField.hidden = player;
      syncRole();
    }
    form.querySelectorAll('.ix-player').forEach((el) => {
      el.hidden = !player;
      if (el.tagName === 'FIELDSET') el.disabled = !player;
    });
    checkConditions(); checkPositions(); checkInjuries();
    photoInput.required = player && !photoData;
  }

  form.addEventListener('change', (e) => {
    if (e.target.id === 'ix-dob') showAge();
    if (e.target.name === 'x-pos') { checkPositions(); syncRole(); }
    if (e.target === noInj) checkInjuries();
    checkConditions();
    saveDraft();
  });
  form.addEventListener('input', () => saveDraft());
  sel.addEventListener('change', applyPathway);
  const overlay = document.getElementById('overlay');
  if (overlay) new MutationObserver(applyPathway).observe(overlay, { attributes: true, attributeFilter: ['class'] });

  // ---------- profile photo: resized here to a small JPEG (max 480px) ----------
  const photoInput = document.getElementById('ix-photo-file');
  const photoFrame = document.getElementById('ix-photo-frame');
  const photoRemove = document.getElementById('ix-photo-remove');
  const photoNote = document.getElementById('ix-photo-note');
  const PHOTO_HELP = photoNote.textContent;
  let photoData = '';
  function showPhoto(data) {
    photoData = data || '';
    photoFrame.innerHTML = photoData ? '<img alt="">' : '<span>No photo yet</span>';
    if (photoData) photoFrame.querySelector('img').src = photoData;
    photoRemove.hidden = !photoData;
    photoInput.required = !photoData && !photoInput.disabled;
    photoInput.setCustomValidity(photoData ? '' : 'Please add a profile photo.');
    document.querySelector('label[for="ix-photo-file"]').textContent = photoData ? 'Change photo' : 'Choose a photo';
  }
  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('unreadable')); };
      img.src = url;
    });
  }
  async function shrink(file) {
    const img = await loadImage(file);
    const max = 480, scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * scale));
    c.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); // transparent PNGs get a white background
    g.drawImage(img, 0, 0, c.width, c.height);
    for (const q of [0.82, 0.7, 0.55, 0.4]) {
      const out = c.toDataURL('image/jpeg', q);
      if (out.length <= 190000) return out;
    }
    throw new Error('too big');
  }
  photoInput.addEventListener('change', async () => {
    const file = photoInput.files && photoInput.files[0];
    if (!file) return;
    photoNote.textContent = 'Preparing your photo…';
    try {
      if (file.size > 25 * 1024 * 1024) throw new Error('too big');
      showPhoto(await shrink(file));
      photoNote.textContent = PHOTO_HELP;
      unmarkIfDone(qOf(photoInput));
    } catch (err) {
      photoNote.textContent = 'That file couldn’t be used. Please choose a JPG or PNG photo.';
    }
    photoInput.value = ''; // the resized copy is kept; the original file isn't sent
    photoInput.required = !photoData && !photoInput.disabled;
    saveDraft();
  });
  photoRemove.addEventListener('click', () => { showPhoto(''); saveDraft(); });
  showPhoto('');

  // ---------- save as you go (this device only) ----------
  let restoring = false, saveTimer = null;
  function saveDraft() {
    if (restoring) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const values = {};
      form.querySelectorAll('input,textarea,select').forEach((el) => {
        if (!el.name || el.type === 'hidden' || el.type === 'file' || el.name === 'Interested in' || el.name === 'pp-choice') return;
        if (el.type === 'radio') { if (el.checked) values[el.name] = el.value; }
        else if (el.type === 'checkbox') { (values[el.name] = values[el.name] || []); if (el.checked) values[el.name].push(el.value); }
        else values[el.name] = el.value;
      });
      try { localStorage.setItem(DRAFT, JSON.stringify({ values, clubs: rowsOf('club'), injuries: rowsOf('injury'), photo: photoData, saved: Date.now() })); } catch (err) { /* storage full or blocked: ignore */ }
    }, 300);
  }
  function restoreDraft() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(DRAFT)); } catch (err) { d = null; }
    if (!d || !d.values) return;
    restoring = true;
    Object.entries(d.values).forEach(([name, v]) => {
      form.querySelectorAll(`[name="${CSS.escape(name)}"]`).forEach((el) => {
        if (el.type === 'radio') el.checked = el.value === v;
        else if (el.type === 'checkbox') el.checked = Array.isArray(v) && v.includes(el.value === 'on' ? 'on' : el.value);
        else if (typeof v === 'string') el.value = v;
      });
    });
    (d.clubs || []).forEach((r) => addRow('club', r));
    (d.injuries || []).forEach((r) => addRow('injury', r));
    restoring = false;
    if (d.photo) showPhoto(d.photo);
    showAge();
  }

  // After a successful submit the page clears the form: clear the saved copy too.
  form.addEventListener('reset', () => {
    try { localStorage.removeItem(DRAFT); } catch (err) { /* ignore */ }
    setTimeout(() => {
      ROWS.club.box.innerHTML = ''; ROWS.injury.box.innerHTML = '';
      showPhoto('');
      document.getElementById('ix-age').textContent = '';
      applyPathway();
    });
  });

  // ---------- clear warnings for unanswered questions ----------
  // The browser blocks the submit; this also marks each unanswered question in red with
  // its message, and shows a count next to the submit button (Safari's own pop-up can be
  // easy to miss, or not appear at all on the button-style questions).
  const summary = h('<p class="ix-summary" role="alert" hidden></p>');
  const actions = form.querySelector('.form-actions');
  if (actions) actions.parentNode.insertBefore(summary, actions);
  const qOf = (el) => el.closest('.ix-row') || el.closest('.field');
  function mark(q, msg) {
    if (!q) return;
    q.classList.add('ix-missing');
    let m = q.querySelector(':scope > .ix-err');
    if (!m) { m = document.createElement('small'); m.className = 'ix-err'; q.appendChild(m); }
    m.textContent = msg || 'Please answer this question.';
  }
  function unmarkIfDone(q) {
    if (!q || !q.classList.contains('ix-missing')) return;
    const bad = [...q.querySelectorAll('input,select,textarea')].some((el) => !el.disabled && !el.checkValidity());
    if (bad) return;
    q.classList.remove('ix-missing');
    const m = q.querySelector(':scope > .ix-err'); if (m) m.remove();
    updateSummary();
  }
  function updateSummary() {
    const n = form.querySelectorAll('.ix-missing').length;
    summary.hidden = !n;
    summary.textContent = n ? (n === 1 ? '1 question still needs an answer' : n + ' questions still need an answer') + ' (marked in red above) before you can submit.' : '';
  }
  let sumTimer = null;
  form.addEventListener('invalid', (e) => { mark(qOf(e.target), e.target.validationMessage); clearTimeout(sumTimer); sumTimer = setTimeout(updateSummary, 0); }, true);
  form.addEventListener('submit', () => { setTimeout(updateSummary, 0); }, true);
  const recheck = (e) => {
    // positions / injuries are checked as a group, so re-run those rules first
    if (e.target.name === 'x-pos') checkPositions();
    if (e.target === noInj || e.target.closest('#ix-injuries')) checkInjuries();
    unmarkIfDone(qOf(e.target));
    if (e.target === noInj) unmarkIfDone(qOf(noInj));
  };
  form.addEventListener('input', recheck);
  form.addEventListener('change', recheck);
  form.addEventListener('click', (e) => { if (e.target.closest('.ix-add')) setTimeout(() => { checkInjuries(); unmarkIfDone(qOf(noInj)); }, 0); });
  // Questions that get hidden (e.g. switching to General Enquiry) shouldn't stay red
  sel.addEventListener('change', () => { form.querySelectorAll('.ix-missing').forEach((q) => { if (q.closest('[hidden]')) { q.classList.remove('ix-missing'); const m = q.querySelector(':scope > .ix-err'); if (m) m.remove(); } }); updateSummary(); });
  form.addEventListener('reset', () => { form.querySelectorAll('.ix-missing').forEach((q) => q.classList.remove('ix-missing')); form.querySelectorAll('.ix-err').forEach((m) => m.remove()); summary.hidden = true; });

  restoreDraft();
  applyPathway();

  // ---------- what the page saves ----------

  function details() {
    if (!isPlayer()) return null;
    const dob = val('x-dob');
    return {
      form_version: 1,
      date_of_birth: dob || null,
      age: (() => { const m = document.getElementById('ix-age').textContent.match(/\d+/); return m ? Number(m[0]) : null; })(),
      nationality: val('x-nat') || null,
      phone: val('x-phone') || null,
      positions: picks('x-pos'),
      preferred_foot: pick('x-foot') || null,
      current_club: { country: val('x-club-country') || null, league: val('x-club-league') || null, joined: val('x-club-joined') || null },
      transfermarkt: tmNone.checked ? null : (val('x-tm') || null),
      no_transfermarkt: tmNone.checked,
      previous_clubs: rowsOf('club'),
      national_team: { represented: pick('x-intl') || null, nation: val('x-intl-nation') || null, caps: val('x-intl-caps') || null, age_groups: picks('x-intl-ages') },
      injuries: rowsOf('injury'),
      no_injuries: noInj.checked,
      video: {
        youtube_channel: pick('x-yt') || null, youtube_link: val('x-yt-link') || null,
        full_game: { link: val('x-full') || null, match: val('x-full-match') || null, date: val('x-full-date') || null, how_to_spot: val('x-full-shirt') || null },
        highlights: val('x-hl') || null
      },
      asia: {
        visited_asia: pick('x-asia') || null, visited_detail: val('x-asia-detail') || null,
        lived_abroad: pick('x-abroad') || null, abroad_detail: val('x-abroad-detail') || null,
        target_level: pick('x-target') || null
      }
    };
  }

  function links() {
    if (!isPlayer()) return '';
    return [['Transfermarkt', tmNone.checked ? '' : val('x-tm')], ['YouTube channel', val('x-yt-link')], ['Full game', val('x-full')], ['Highlights (last 12 months)', val('x-hl')]]
      .filter(([, v]) => v).map(([k, v]) => k + ': ' + v).join('\n');
  }

  function summaryText() {
    const d = details();
    if (!d) return '';
    const L = [];
    const add = (k, v) => { if (v != null && v !== '' && !(Array.isArray(v) && !v.length)) L.push(k + ': ' + (Array.isArray(v) ? v.join(', ') : v)); };
    add('Profile photo', photoData ? 'Added' : '');
    add('Date of birth', d.date_of_birth); add('Nationality', d.nationality); add('WhatsApp / phone', d.phone);
    add('Preferred positions', d.positions); add('Preferred foot', d.preferred_foot);
    add('Current club country', d.current_club.country); add('Current club league', d.current_club.league); add('Joined current club', d.current_club.joined);
    add('Transfermarkt', d.no_transfermarkt ? 'No profile' : d.transfermarkt);
    d.previous_clubs.forEach((c, i) => add('Previous club ' + (i + 1), [c.club, c.country, c.level, [c.from, c.to].filter(Boolean).join('–'), c.notes].filter(Boolean).join(' · ')));
    add('National team', d.national_team.represented);
    if (d.national_team.represented === 'Yes') add('National team details', [d.national_team.nation, d.national_team.caps && d.national_team.caps + ' caps', d.national_team.age_groups.join('/')].filter(Boolean).join(' · '));
    if (d.no_injuries) add('Injuries', 'No significant injury history');
    d.injuries.forEach((j, i) => add('Injury ' + (i + 1), [j.injury, j.when, j.out && 'out ' + j.out, j.surgery && 'surgery: ' + j.surgery, j.status, j.details].filter(Boolean).join(' · ')));
    add('YouTube channel', d.video.youtube_channel === 'Yes' ? d.video.youtube_link : d.video.youtube_channel);
    add('Full game', [d.video.full_game.link, d.video.full_game.match, d.video.full_game.date, d.video.full_game.how_to_spot].filter(Boolean).join(' · '));
    add('Highlights', d.video.highlights);
    add('Visited Asia', [d.asia.visited_asia, d.asia.visited_detail].filter(Boolean).join(': '));
    add('Lived abroad 1+ year', [d.asia.lived_abroad, d.asia.abroad_detail].filter(Boolean).join(': '));
    add('Target level in Thailand', d.asia.target_level);
    return L.join('\n');
  }

  // The resized photo (players only), saved in the application's "photo" field.
  const photo = () => (isPlayer() && photoData ? photoData : '');
  window.AFNIntake = { details, links, summaryText, photo };
})();
