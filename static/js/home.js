// home.js – Home page KPI loader
async function loadOverview() {
  const res = await fetch('/api/overview');
  const d   = await res.json();

  const animEl = (id, val, isNum=true) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (!isNum) { el.textContent = val; return; }
    const end = typeof val === 'string' ? parseInt(val.replace(/,/g,'')) : val;
    let cur = 0, step = Math.max(1, Math.floor(end / 60));
    const t = setInterval(() => {
      cur = Math.min(cur + step, end);
      el.textContent = cur.toLocaleString('en-IN');
      if (cur >= end) clearInterval(t);
    }, 16);
  };

  animEl('kpiTotal',    d.total_raw);
  document.getElementById('kpiClosed').textContent    = d.close_rate + '%';
  document.getElementById('kpiCities').textContent    = d.cities_count;
  animEl('kpiWomen',    parseInt(d.women_crimes.replace(/,/g,'')));
  document.getElementById('kpiWomenSub').textContent  = d.women_crime_rate + '% of total crimes';
  document.getElementById('kpiClosedSub').textContent = d.closed_cases + ' cases closed';
  document.getElementById('kpiTopCity').textContent   = d.top_city;
  document.getElementById('kpiTopCrime').textContent  = d.top_crime;
  document.getElementById('kpiYearRange').textContent = d.year_start + '–' + d.year_end;
  const vEl = document.getElementById('kpiViolent');
  if (vEl) { let v = d.violent_crimes; vEl.textContent = v.toLocaleString('en-IN'); }
}

document.addEventListener('DOMContentLoaded', loadOverview);
