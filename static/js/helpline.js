// helpline.js – Helpline Directory Page

async function loadHelplines(city='All') {
  const r = await fetch(`/api/helplines?city=${city}`);
  const d = await r.json();

  // ── National Grid ────────────────────────────────────────────────────────
  const natGrid = document.getElementById('nationalGrid');
  natGrid.innerHTML = d.national.map(h => `
    <div class="hl-card ${h.color}">
      <div class="hl-number">${h.number}</div>
      <div class="hl-name-en">${h.name}</div>
      <div class="hl-name-hi">${h.name_hi}</div>
      <div class="hl-desc">${h.desc}</div>
    </div>`).join('');

  // ── City Specific ────────────────────────────────────────────────────────
  const cityGrid  = document.getElementById('cityGrid');
  const cityTitle = document.getElementById('cityHlTitle');
  const cityHi    = document.getElementById('cityHlHi');
  if (d.city_specific && d.city_specific.length > 0) {
    cityTitle.style.display = '';
    if (cityHi) cityHi.textContent = d.city_name + ' हेल्पलाइन';
    cityGrid.innerHTML = d.city_specific.map(h => `
      <div class="hl-city-card">
        <div class="hl-city-name">${h.name}</div>
        <div class="hl-city-number">${h.number}</div>
        <div class="hl-city-desc">${h.description || h.desc || ''}</div>
      </div>`).join('');
  } else {
    cityTitle.style.display = 'none';
    cityGrid.innerHTML = '';
  }
}

// Populate city dropdown from API
async function populateCities() {
  const hl  = await fetch('/api/helplines?city=All').then(r=>r.json());
  const sel = document.getElementById('hlCityFilter');
  hl.all_cities.forEach(c => {
    const o = document.createElement('option');
    o.value = o.textContent = c;
    sel.appendChild(o);
  });
}

// Live search filter on national grid
function setupSearch() {
  document.getElementById('hlSearchInput').addEventListener('input', function() {
    const q = this.value.toLowerCase();
    const cards = document.querySelectorAll('#nationalGrid .hl-card, #cityGrid .hl-city-card');
    cards.forEach(card => {
      card.style.display = card.textContent.toLowerCase().includes(q) ? '' : 'none';
    });
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  await populateCities();
  loadHelplines();
  setupSearch();

  document.getElementById('hlCityFilter').addEventListener('change', function() {
    loadHelplines(this.value);
    document.getElementById('hlSearchInput').value = '';
  });
});
