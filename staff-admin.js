/* ============================================================
   MANAGE STAFF & PLAYERS — staff workspace (coach-login.html)
   For signed-in staff only, two tabs appear at the top of the page:
   "Application review" (the normal review queue) and "Manage staff &
   players":
   - Staff members: list, invite (gives a one-off link), cancel unused
     invites, remove staff access (not your own).
   - Player accounts: search, list, suspend / restore a login.
   Uses the afn_* database functions from "03 - Manage staff and
   players.sql"; each one checks staff access itself. Players, visitors,
   or anyone without staff access never see the tabs.
   ============================================================ */
(function () {
  'use strict';
  if (typeof TFN === 'undefined') return;
  const db = TFN.db;
  const app = document.getElementById('app');
  if (!app) return;

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const day = (t) => (t ? new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Never');
  const nice = (err) => String((err && err.message) || err || 'Something went wrong. Please try again.').replace(/^.*?:\s*(?=[A-Z])/, '');
  let playerTerm = '', playerOffset = 0, building = false;
  let staffChecked = null; // the signed-in user's staff check, so a redraw doesn't ask again

  // portal.js redraws the page (sign in, sign out, opening applications);
  // add the tabs whenever the staff workspace is on screen without them.
  const workspace = () => app.querySelector('.workspace');
  const needed = () => workspace() && !(document.getElementById('afn-tabs') && document.getElementById('afn-admin'));
  new MutationObserver(() => { if (needed()) mount(); }).observe(app, { childList: true, subtree: true });
  setTimeout(() => { if (needed()) mount(); }, 0); // it may already be on screen
  window.addEventListener('hashchange', () => { if (document.getElementById('afn-tabs')) showView(); });

  async function mount() {
    if (building) return;
    building = true;
    try {
      const { data: sess } = await db.auth.getSession();
      const who = sess && sess.session && sess.session.user ? sess.session.user.id : null;
      if (!who) return;
      if (!staffChecked || staffChecked.who !== who) {
        const check = await db.rpc('afn_staff_list');
        const msg = check.error ? String(check.error.message || '') : '';
        // Not staff, or the database part isn't installed: show nothing. Anything else: show the problem.
        const quiet = !check.error || /staff access required|could not find the function|permission denied/i.test(msg);
        staffChecked = { who, ok: !check.error, problem: quiet ? '' : msg };
      }
      if (!needed()) return;
      if (!staffChecked.ok) {
        if (staffChecked.problem && !document.getElementById('afn-admin-problem')) {
          const warn = document.createElement('div');
          warn.id = 'afn-admin-problem';
          warn.className = 'notice bad';
          warn.textContent = 'Manage staff & players couldn’t load: ' + staffChecked.problem;
          workspace().parentElement.appendChild(warn);
        }
        return;
      }
      document.getElementById('afn-tabs')?.remove();
      document.getElementById('afn-admin')?.remove();

      const tabs = document.createElement('nav');
      tabs.id = 'afn-tabs';
      tabs.className = 'afn-tabs';
      tabs.setAttribute('aria-label', 'Staff workspace sections');
      tabs.innerHTML = `<div class="wrap">
          <a href="#review" data-view="review">Application review</a>
          <a href="#manage" data-view="manage">Manage staff &amp; players</a>
        </div>`;
      app.prepend(tabs);

      const box = document.createElement('section');
      box.id = 'afn-admin';
      box.className = 'admin-view';
      box.hidden = true;
      box.innerHTML = `
        <div class="mast compact-mast"><div class="wrap row">
          <div>
            <p class="kicker">Team admin</p>
            <h1>Manage <em>staff &amp; players.</em></h1>
            <p class="intro">Invite staff, manage who has access, and look after player logins.</p>
          </div>
          <div class="actions"><button class="button gold" type="button" id="admin-signout">Sign out</button></div>
        </div></div>
        <div class="wrap content">
          <div class="admin-grid">
            <section class="panel admin-col" aria-labelledby="admin-staff-h">
              <h2 id="admin-staff-h">Staff members</h2>
              <div id="admin-staff" aria-live="polite"></div>
              <form id="admin-invite" class="admin-invite">
                <label class="field">Invite a staff member<input type="email" name="email" required maxlength="254" placeholder="their.email@example.com" autocomplete="off"></label>
                <button class="button" type="submit">Create invite link</button>
              </form>
              <div id="admin-link"></div>
              <div class="notice" id="admin-staff-note" role="status"></div>
              <h3>Invites not yet used</h3>
              <div id="admin-invites" aria-live="polite"></div>
            </section>
            <section class="panel admin-col" aria-labelledby="admin-players-h">
              <h2 id="admin-players-h">Player accounts</h2>
              <form id="admin-psearch" class="admin-search">
                <label class="field">Search player ID<input name="term" maxlength="120" placeholder="Player ID"></label>
                <button class="button light" type="submit">Search</button>
              </form>
              <div class="notice" id="admin-player-note" role="status"></div>
              <div id="admin-players" aria-live="polite"></div>
              <div class="pager" id="admin-ppager"></div>
            </section>
          </div>
        </div>`;
      app.appendChild(box);
      // Same as the review tab's Sign out button
      box.querySelector('#admin-signout').onclick = () => { const so = document.getElementById('signout'); if (so) so.click(); };
      wire(box);
      showView();
    } finally {
      building = false;
      // the page may have been redrawn while this was loading: check again
      setTimeout(() => { if (needed() && staffChecked && staffChecked.ok) mount(); }, 0);
    }
  }

  // Switch between the review queue and the manage section (#manage in the address keeps it on reload).
  function showView() {
    const manage = location.hash === '#manage';
    const tabs = document.getElementById('afn-tabs'), box = document.getElementById('afn-admin');
    if (!tabs || !box || !workspace()) return;
    const mast = [...app.children].find((el) => el.classList.contains('mast'));
    const content = workspace().closest('.content');
    if (mast) mast.hidden = manage;
    if (content) content.hidden = manage;
    box.hidden = !manage;
    tabs.querySelectorAll('a').forEach((a) => {
      const on = (a.dataset.view === 'manage') === manage;
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (manage) refreshAll();
  }

  function note(id, msg, bad) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = msg || '';
    el.classList.toggle('bad', !!bad);
  }

  function refreshAll() { loadStaff(); loadInvites(); loadPlayers(); }

  async function loadStaff() {
    const el = document.getElementById('admin-staff');
    const { data, error } = await db.rpc('afn_staff_list');
    if (error) { el.innerHTML = `<p class="muted">${esc(nice(error))}</p>`; return; }
    el.innerHTML = `<ul class="admin-list">${data.map((s) => `
      <li>
        <div><strong>${esc(s.email)}</strong>${s.is_me ? ' <span class="stage">You</span>' : ''}
          <span class="muted">Joined ${esc(day(s.joined_at))} · Last signed in ${esc(day(s.last_sign_in))}</span></div>
        ${s.is_me ? '' : `<button class="text-btn danger" type="button" data-remove="${esc(s.user_id)}" data-email="${esc(s.email)}">Remove staff access</button>`}
      </li>`).join('')}</ul>`;
  }

  async function loadInvites() {
    const el = document.getElementById('admin-invites');
    const { data, error } = await db.rpc('afn_staff_invites');
    if (error) { el.innerHTML = `<p class="muted">${esc(nice(error))}</p>`; return; }
    el.innerHTML = data.length ? `<ul class="admin-list">${data.map((i) => `
      <li>
        <div><strong>${esc(i.email)}</strong><span class="muted">Link valid until ${esc(day(i.expires_at))}</span></div>
        <button class="text-btn danger" type="button" data-cancel="${esc(i.email)}">Cancel invite</button>
      </li>`).join('')}</ul>` : '<p class="muted">None.</p>';
  }

  async function loadPlayers() {
    const el = document.getElementById('admin-players'), pager = document.getElementById('admin-ppager');
    const { data, error } = await db.rpc('afn_player_list', { p_term: playerTerm, p_offset: playerOffset });
    if (error) { el.innerHTML = `<p class="muted">${esc(nice(error))}</p>`; pager.innerHTML = ''; return; }
    const rows = data.slice(0, 25);
    el.innerHTML = rows.length ? `<ul class="admin-list">${rows.map((p) => `
      <li${p.suspended ? ' class="is-suspended"' : ''}>
        <div><strong>${esc(p.player_id)}</strong>${p.suspended ? ' <span class="stage stage-off">Suspended</span>' : ''}
          <span class="muted">Created ${esc(day(p.created_at))} · Last signed in ${esc(day(p.last_sign_in))} · ${p.applications} application${p.applications === 1 ? '' : 's'}</span></div>
        <button class="text-btn${p.suspended ? '' : ' danger'}" type="button" data-suspend="${esc(p.user_id)}" data-to="${p.suspended ? '0' : '1'}" data-name="${esc(p.player_id)}">${p.suspended ? 'Restore login' : 'Suspend login'}</button>
      </li>`).join('')}</ul>` : `<p class="muted">${playerTerm ? 'No player accounts match that search.' : 'No player accounts yet.'}</p>`;
    pager.innerHTML = (playerOffset > 0 ? '<button class="button light" type="button" data-page="-1">Previous</button>' : '') +
      (data.length > 25 ? '<button class="button light" type="button" data-page="1">Next</button>' : '');
  }

  function wire(box) {
    box.querySelector('#admin-invite').addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.currentTarget, btn = form.querySelector('button'), email = form.elements.email.value.trim();
      if (btn.disabled) return;
      btn.disabled = true; note('admin-staff-note', ''); document.getElementById('admin-link').innerHTML = '';
      try {
        const { data, error } = await db.rpc('afn_invite_staff', { p_email: email });
        if (error) throw error;
        const link = new URL('coach-login.html#activate=' + data, location.href).href;
        document.getElementById('admin-link').innerHTML = `
          <div class="keybox admin-linkbox">
            <strong>Invite link for ${esc(email)}</strong>
            <p class="help">Send this to them only. It works once, for 7 days. They open it, enter ${esc(email)}, choose a password and save their recovery key.</p>
            <code class="keycode" id="admin-link-code">${esc(link)}</code>
            <button class="button light" type="button" id="admin-copy">Copy link</button>
          </div>`;
        document.getElementById('admin-copy').onclick = async () => {
          try { await navigator.clipboard.writeText(link); note('admin-staff-note', 'Link copied.'); }
          catch { note('admin-staff-note', 'Select the link above and copy it.', true); }
        };
        form.reset();
        loadInvites();
      } catch (err) { note('admin-staff-note', nice(err), true); }
      finally { btn.disabled = false; }
    });

    box.querySelector('#admin-psearch').addEventListener('submit', (e) => {
      e.preventDefault(); playerTerm = e.currentTarget.elements.term.value.trim(); playerOffset = 0; loadPlayers();
    });

    box.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.page) { playerOffset = Math.max(0, playerOffset + 25 * Number(b.dataset.page)); loadPlayers(); return; }
      if (b.dataset.remove) {
        if (!confirm(`Remove staff access for ${b.dataset.email}?\n\nThey will no longer be able to open the staff workspace. Their login isn't deleted, and you can invite them again later.`)) return;
        b.disabled = true;
        const { error } = await db.rpc('afn_remove_staff', { p_user: b.dataset.remove });
        note('admin-staff-note', error ? nice(error) : `Staff access removed for ${b.dataset.email}.`, !!error);
        loadStaff();
        return;
      }
      if (b.dataset.cancel) {
        if (!confirm(`Cancel the unused invite link for ${b.dataset.cancel}?`)) return;
        b.disabled = true;
        const { error } = await db.rpc('afn_cancel_staff_invites', { p_email: b.dataset.cancel });
        note('admin-staff-note', error ? nice(error) : `Invite cancelled for ${b.dataset.cancel}.`, !!error);
        document.getElementById('admin-link').innerHTML = '';
        loadInvites();
        return;
      }
      if (b.dataset.suspend) {
        const on = b.dataset.to === '1';
        if (on && !confirm(`Suspend the login for player "${b.dataset.name}"?\n\nThey'll be signed out and can't sign in until you restore it. Their applications and messages are kept.`)) return;
        b.disabled = true;
        const { error } = await db.rpc('afn_set_player_suspended', { p_user: b.dataset.suspend, p_suspended: on });
        note('admin-player-note', error ? nice(error) : `Login ${on ? 'suspended' : 'restored'} for "${b.dataset.name}".`, !!error);
        loadPlayers();
      }
    });
  }
})();
