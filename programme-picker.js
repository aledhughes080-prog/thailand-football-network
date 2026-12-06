/* ============================================================
   PROGRAMME PICKER — part of the homepage enquiry form
   Shows the three programmes as selectable cards, in the same design as
   the "Our offers" cards on the homepage (their text and prices are read
   from those cards, so they always match). Two smaller options cover
   other roles and general enquiries.
   The form's original "What are you enquiring about?" dropdown (#pathway)
   is kept, hidden, as the value that gets saved: the cards just set it.
   ============================================================ */
(function () {
  'use strict';

  const root = document.getElementById('programme-picker');
  const sel = document.getElementById('pathway');
  if (!root || !sel) return;
  const form = sel.form;

  // The homepage cards, matched to the dropdown's values by their titles.
  const PROGRAMMES = [
    { value: 'Reality Check', match: 'REALITY CHECK' },
    { value: 'Club-Ready Sprint', match: 'CLUB-READY' },
    { value: 'Pro Pathway', match: 'PRO PATHWAY' }
  ];
  const OTHERS = [
    { value: 'Other Football Role', label: 'Coaching / analysis / other role' },
    { value: 'General Enquiry', label: 'General enquiry' }
  ];
  const source = [...document.querySelectorAll('.pricecards .price-card')];
  const text = (el, q) => { const x = el && el.querySelector(q); return x ? x.textContent.trim() : ''; };

  const cards = PROGRAMMES.map((p, i) => {
    const src = source.find((c) => text(c, 'h3').toUpperCase().includes(p.match));
    if (!src) return '';
    const featured = src.classList.contains('featured');
    const id = 'pp-' + i;
    return `
      <label class="pp-card${featured ? ' featured' : ''}" for="${id}">
        <input type="radio" name="pp-choice" id="${id}" value="${p.value}">
        ${featured && text(src, '.featured-banner') ? `<span class="featured-banner">${text(src, '.featured-banner')}</span>` : ''}
        <span class="tag">${text(src, '.tag')}</span>
        <span class="pp-title">${src.querySelector('h3').innerHTML}</span>
        <span class="subtitle">${text(src, '.subtitle')}</span>
        <span class="price"><strong>${text(src, '.price strong')}</strong><span>${text(src, '.price span')}</span></span>
        <span class="pp-pick" aria-hidden="true"><span class="pp-pick-off">Select</span><span class="pp-pick-on">✓ Selected</span></span>
      </label>`;
  }).join('');

  root.innerHTML = `
    <div class="pp-cards" role="radiogroup" aria-labelledby="pp-label">${cards}</div>
    <div class="pp-others" role="radiogroup" aria-label="Not looking for a programme?">
      <span class="pp-others-label">Not looking for a programme?</span>
      ${OTHERS.map((o, i) => `<label class="pp-chip" for="pp-o${i}"><input type="radio" name="pp-choice" id="pp-o${i}" value="${o.value}"><span>${o.label}</span></label>`).join('')}
    </div>`;

  const radios = [...root.querySelectorAll('input[name="pp-choice"]')];

  // Cards → hidden dropdown
  root.addEventListener('change', (e) => {
    if (e.target.name !== 'pp-choice') return;
    sel.value = e.target.value;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  });

  // Hidden dropdown → cards (the page sets it when a "Build my profile" etc. button opens the form)
  const fromSelect = () => radios.forEach((r) => { r.checked = r.value === sel.value; });
  sel.addEventListener('change', fromSelect);
  const overlay = document.getElementById('overlay');
  if (overlay) new MutationObserver(fromSelect).observe(overlay, { attributes: true, attributeFilter: ['class'] });
  if (form) form.addEventListener('reset', () => setTimeout(fromSelect));
  fromSelect();
})();
