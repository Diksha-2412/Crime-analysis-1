// legal.js – Legal Awareness Page
let allLegal = [];
let currentCategory = 'All';
let searchQuery = '';

const CAT_COLORS = {
  'Violent':      'rose',
  'Property':     'amber',
  'Economic':     'blue',
  'Cyber':        'violet',
  'Drug':         'orange',
  'Weapons':      'rose',
  'Traffic':      'green',
  'Public Order': 'teal',
};

function renderCards(data) {
  const grid = document.getElementById('legalGrid');
  const countEl = document.getElementById('legalCount');
  if (countEl) countEl.textContent = `${data.length} Provision${data.length !== 1 ? 's' : ''}`;

  if (!data.length) {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-dim)">No results found / कोई परिणाम नहीं मिला</div>`;
    return;
  }

  grid.innerHTML = data.map(item => {
    const bail  = item.bailable === 'No';
    const catColor = CAT_COLORS[item.category] || 'blue';
    return `
    <div class="legal-card">
      <div class="lc-header">
        <div>
          <div class="lc-crime-en">${item.crime}</div>
          <div class="lc-crime-hi">${item.crime_hi}</div>
        </div>
        <div class="lc-section">${item.section}</div>
      </div>
      <div class="lc-act">📋 ${item.act}</div>
      <div class="lc-punishment">⚖️ ${item.punishment}</div>
      <div class="lc-desc">${item.description}</div>
      <div class="lc-badges">
        <span class="lc-badge ${bail ? 'no-bail' : 'bail'}">${bail ? '🔴 Non-Bailable' : '🟢 Bailable'}</span>
        ${item.cognizable === 'Yes' ? '<span class="lc-badge cognizable">🔵 Cognizable</span>' : ''}
        <span class="tag ${catColor}" style="font-size:0.65rem;padding:2px 7px;">${item.category}</span>
      </div>
    </div>`;
  }).join('');
}

function applyFilters() {
  let filtered = allLegal;
  if (currentCategory !== 'All') {
    filtered = filtered.filter(x => x.category === currentCategory);
  }
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter(x =>
      x.crime.toLowerCase().includes(q) ||
      x.crime_hi.includes(q) ||
      x.section.toLowerCase().includes(q) ||
      x.description.toLowerCase().includes(q) ||
      x.act.toLowerCase().includes(q)
    );
  }
  renderCards(filtered);
}

async function loadLegal() {
  document.getElementById('legalGrid').innerHTML =
    `<div class="loading"><div class="spinner"></div><span>Loading…</span></div>`;
  const r   = await fetch('/api/legal');
  allLegal  = await r.json();
  renderCards(allLegal);
}

document.addEventListener('DOMContentLoaded', () => {
  loadLegal();

  // Category tabs
  document.querySelectorAll('.cat-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.cat-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentCategory = btn.dataset.cat;
      // sync combo-box
      const sel = document.getElementById('legalCategoryFilter');
      if (sel) sel.value = currentCategory;
      applyFilters();
    });
  });

  // Category combo
  document.getElementById('legalCategoryFilter').addEventListener('change', function() {
    currentCategory = this.value;
    document.querySelectorAll('.cat-tab').forEach(b => {
      b.classList.toggle('active', b.dataset.cat === currentCategory);
    });
    applyFilters();
  });

  // Search input
  document.getElementById('legalSearch').addEventListener('input', function() {
    searchQuery = this.value.trim();
    applyFilters();
  });
});
