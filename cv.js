/* ============================================================
   AFN PLAYER CV — staff workspace only (loaded by coach-login.html)
   Turns an application (and its in-depth answers / photo) into a
   designed Asian Football Network player CV that staff can share with
   clubs. "Download / print CV" prints just the CV (Save as PDF).
   The player's email and phone are shown in a staff-only strip above
   the CV and are never part of the CV itself.
   ============================================================ */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => { try { const x = new URL(String(u)); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; } };
  const shortUrl = (u) => String(u).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '').slice(0, 48) + (String(u).replace(/^https?:\/\/(www\.)?/, '').length > 48 ? '…' : '');
  const join = (...v) => v.filter((x) => x != null && x !== '').join(' · ');
  const month = (iso) => { if (!iso) return ''; const d = new Date(iso + 'T00:00:00'); return isNaN(d) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
  const today = () => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  const POS = { GK: 'Goalkeeper', RB: 'Right back', CB: 'Centre back', LB: 'Left back', RWB: 'Right wing-back', LWB: 'Left wing-back', DM: 'Defensive midfielder', CM: 'Central midfielder', AM: 'Attacking midfielder', RW: 'Right winger', LW: 'Left winger', ST: 'Striker' };
  // Where each position sits on the pitch diagram (attacking upwards)
  const SPOT = { GK: [34, 92], RB: [56, 74], CB: [34, 77], LB: [12, 74], RWB: [58, 60], LWB: [10, 60], DM: [34, 63], CM: [34, 50], AM: [34, 36], RW: [56, 24], LW: [12, 24], ST: [34, 13] };

  function pitch(positions) {
    const dots = Object.entries(SPOT).map(([k, [x, y]]) => {
      const on = positions.includes(k);
      return `<g class="${on ? 'on' : ''}"><circle cx="${x}" cy="${y}" r="${on ? 5.4 : 2.2}"/>${on ? `<text x="${x}" y="${y + 1.7}">${k}</text>` : ''}</g>`;
    }).join('');
    return `<svg class="cv-pitch" viewBox="0 0 68 100" role="img" aria-label="Positions: ${esc(positions.map((p) => POS[p] || p).join(', '))}">
      <rect x="1" y="1" width="66" height="98" rx="1.5"/><line x1="1" y1="50" x2="67" y2="50"/><circle cx="34" cy="50" r="9"/>
      <rect x="15" y="1" width="38" height="15"/><rect x="25" y="1" width="18" height="5.5"/>
      <rect x="15" y="84" width="38" height="15"/><rect x="25" y="93.5" width="18" height="5.5"/>${dots}</svg>`;
  }

  // Split the goals text into the call request (staff only) and the player's own words
  function splitGoals(g) {
    const parts = String(g || '').split(/\n\s*\n/);
    let call = '', statement = [];
    for (const p of parts) {
      if (/^Requested Reality Check call:/i.test(p)) call = p.replace(/^Requested Reality Check call:\s*/i, '');
      else if (/^In-depth answers:/i.test(p)) break;
      else if (p.trim()) statement.push(p.trim());
    }
    return { call, statement: statement.join('\n\n') };
  }

  function linkRow(label, url, extra) {
    const u = safeUrl(url);
    if (!u) return '';
    return `<li><span class="cv-k">${esc(label)}</span><a href="${esc(u)}" target="_blank" rel="noopener noreferrer nofollow">${esc(shortUrl(u))}</a>${extra ? `<small>${esc(extra)}</small>` : ''}</li>`;
  }

  function html(a) {
    const d = (a.details && typeof a.details === 'object') ? a.details : {};
    const c = d.current_club || {}, n = d.national_team || {}, v = d.video || {}, fg = v.full_game || {}, asia = d.asia || {};
    const positions = Array.isArray(d.positions) ? d.positions.filter((p) => POS[p]) : [];
    const g = splitGoals(a.goals);
    const photo = typeof a.photo === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(a.photo) ? a.photo : '';
    const ref = 'AFN-' + String(a.id || '').replace(/-/g, '').slice(0, 6).toUpperCase();
    const first = String(a.full_name || '').trim().split(/\s+/);
    const last = first.length > 1 ? first.pop() : '';
    const primary = positions[0] ? POS[positions[0]] : (a.position_or_role || '');

    const facts = [
      ['Age', d.age != null ? String(d.age) : ''],
      ['Born', month(d.date_of_birth)],
      ['Nationality', d.nationality],
      ['Preferred foot', d.preferred_foot],
      ['Based in', a.country],
      ['Highest level', a.highest_level]
    ].filter(([, x]) => x);

    // Career: current club first, then previous clubs
    const career = [];
    if (a.recent_club) career.push({ club: a.recent_club, sub: join(c.league, c.country), years: c.joined ? c.joined + ' – present' : 'Current', now: true });
    (Array.isArray(d.previous_clubs) ? d.previous_clubs : []).forEach((x) => {
      if (!x || !x.club) return;
      career.push({ club: x.club, sub: join(x.level, x.country), years: [x.from, x.to].filter(Boolean).join(' – '), notes: x.notes });
    });

    const injuries = Array.isArray(d.injuries) ? d.injuries.filter((x) => x && x.injury) : [];
    const intl = n.represented === 'Yes';

    const links = [
      linkRow('Full match', fg.link, join(fg.match, fg.date && month(fg.date), fg.how_to_spot && 'Look for: ' + fg.how_to_spot)),
      linkRow('Highlights', v.highlights, 'Last 12 months'),
      v.youtube_channel === 'Yes' ? linkRow('YouTube', v.youtube_link) : '',
      linkRow('Transfermarkt', d.transfermarkt)
    ].join('');
    // older applications: fall back to the links box
    const otherLinks = !links && a.portfolio_links ? String(a.portfolio_links).match(/https?:\/\/[^\s,]+/g) || [] : [];

    const abroad = [
      asia.visited_asia === 'Yes' ? 'Has visited Asia' + (asia.visited_detail ? ': ' + asia.visited_detail : '') : asia.visited_asia === 'No' ? 'Not yet visited Asia' : '',
      asia.lived_abroad === 'Yes' ? 'Has lived abroad for 1+ year' + (asia.abroad_detail ? ': ' + asia.abroad_detail : '') : asia.lived_abroad === 'No' ? 'Has not lived abroad for over a year' : ''
    ].filter(Boolean);

    const staffStrip = `
      <div class="cv-staff">
        <div><span class="cv-staff-tag">Staff only · not on the CV</span>
          <span>${esc(a.email || '')}${d.phone ? ' · ' + esc(d.phone) : ''}${g.call ? ' · Call: ' + esc(g.call) : ''}</span></div>
        <button type="button" class="cv-print button gold">Download / print CV</button>
      </div>`;

    return staffStrip + `
    <article class="afn-cv" aria-label="Player CV for ${esc(a.full_name)}">
      <header class="cv-head">
        <div class="cv-brand"><span class="cv-mark">AFN</span><span>ASIAN FOOTBALL NETWORK<small>PLAYER PROFILE</small></span></div>
        <div class="cv-ref">${esc(ref)}<small>${esc(today())}</small></div>
        <div class="cv-hero">
          <div class="cv-photo">${photo ? `<img src="${photo}" alt="">` : `<span>${esc((first[0] || '?').charAt(0) + (last || '').charAt(0))}</span>`}</div>
          <div class="cv-id">
            <p class="cv-eyebrow">${esc(primary || 'Footballer')}</p>
            <h1>${esc(first.join(' '))}${last ? ` <em>${esc(last)}</em>` : ''}</h1>
            ${positions.length ? `<ul class="cv-chips">${positions.map((p) => `<li><b>${p}</b> ${esc(POS[p])}</li>`).join('')}</ul>` : ''}
            ${asia.target_level ? `<p class="cv-target">Target in Thailand: <b>${esc(asia.target_level)}</b></p>` : ''}
          </div>
        </div>
        ${facts.length ? `<dl class="cv-facts">${facts.map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>` : ''}
      </header>

      <div class="cv-body">
        <div class="cv-main">
          ${g.statement ? `<section><h2>Player statement</h2><p class="cv-statement">${esc(g.statement)}</p></section>` : ''}
          ${career.length ? `<section><h2>Career history</h2><ol class="cv-career">${career.map((x) => `
            <li class="${x.now ? 'now' : ''}"><div class="cv-years">${esc(x.years || '')}</div>
              <div><strong>${esc(x.club)}</strong>${x.now ? '<span class="cv-now">Current</span>' : ''}${x.sub ? `<span class="cv-sub">${esc(x.sub)}</span>` : ''}${x.notes ? `<span class="cv-notes">${esc(x.notes)}</span>` : ''}</div></li>`).join('')}</ol></section>` : ''}
          ${intl ? `<section><h2>International</h2><p class="cv-intl"><b>${esc(n.nation || 'National team')}</b>${n.caps ? ` · ${esc(n.caps)} caps` : ''}${(n.age_groups || []).length ? ` · ${esc(n.age_groups.join(', '))}` : ''}</p></section>` : ''}
          ${(links || otherLinks.length) ? `<section><h2>Video &amp; evidence</h2><ul class="cv-links">${links || otherLinks.slice(0, 5).map((u) => linkRow('Link', u)).join('')}</ul></section>` : ''}
        </div>

        <aside class="cv-side">
          ${positions.length ? `<section><h2>Positions</h2>${pitch(positions)}</section>` : (a.position_or_role ? `<section><h2>Position</h2><p>${esc(a.position_or_role)}</p></section>` : '')}
          ${(d.injuries || d.no_injuries) ? `<section><h2>Medical history</h2>${injuries.length ? `<ul class="cv-med">${injuries.map((x) => `<li><strong>${esc(x.injury)}</strong><span>${esc(join(x.when, x.out && 'out ' + x.out, x.surgery === 'Yes' ? 'surgery' : ''))}</span>${x.status ? `<em class="${/currently/i.test(x.status) ? 'bad' : ''}">${esc(x.status)}</em>` : ''}</li>`).join('')}</ul>` : '<p class="cv-clear">No significant injury history declared.</p>'}</section>` : ''}
          ${abroad.length ? `<section><h2>Life abroad</h2><ul class="cv-plain">${abroad.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
          ${a.match_footage ? `<section><h2>Footage available</h2><p>${esc(a.match_footage)}</p></section>` : ''}
        </aside>
      </div>

      <footer class="cv-foot">
        <span>Presented by <b>Asian Football Network</b>. All enquiries about this player through AFN.</span>
        <span>Player-supplied information, reviewed by AFN · ${esc(a.pathway || '')}</span>
      </footer>
    </article>`;
  }

  // Print just the CV (the browser's print window has "Save as PDF")
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.cv-print');
    if (!btn) return;
    const cv = btn.closest('.cv-staff').nextElementSibling;
    if (!cv || !cv.classList.contains('afn-cv')) return;
    document.getElementById('cv-print-copy')?.remove();
    const copy = document.createElement('div');
    copy.id = 'cv-print-copy';
    copy.appendChild(cv.cloneNode(true));
    document.body.appendChild(copy);
    document.body.classList.add('cv-printing');
    const title = document.title;
    document.title = 'AFN Player CV - ' + (cv.querySelector('h1')?.textContent || 'Player').trim();
    const done = () => { document.body.classList.remove('cv-printing'); copy.remove(); document.title = title; window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    setTimeout(() => { window.print(); setTimeout(() => { if (document.body.classList.contains('cv-printing') && !matchMedia('print').matches) done(); }, 1500); }, 50);
  });

  window.AFNCV = { html };
})();
