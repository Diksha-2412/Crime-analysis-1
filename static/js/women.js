// women.js – Women Safety Page
const CHART_DEFAULTS = {
  responsive:true, maintainAspectRatio:false,
  plugins:{ legend:{ labels:{ color:'#94a3b8', font:{family:'Inter',size:11} } } }
};
const COLORS = ['#f43f5e','#f97316','#f59e0b','#8b5cf6','#3b82f6','#10b981','#14b8a6'];
const gridColor = 'rgba(255,255,255,0.06)';
const tickColor = '#94a3b8';
let charts = {};

function destroyChart(id){ if(charts[id]){ charts[id].destroy(); delete charts[id]; } }

function makeAxes() {
  return {
    x:{ grid:{color:gridColor}, ticks:{color:tickColor,font:{size:10}} },
    y:{ grid:{color:gridColor}, ticks:{color:tickColor,font:{size:10}} }
  };
}

// ── Load Overview ─────────────────────────────────────────────────────────────
async function loadWomenOverview(city='All') {
  const r = await fetch(`/api/women-overview?city=${city}`);
  const d = await r.json();

  document.getElementById('wkpiTotal').textContent    = d.women_specific_crimes.toLocaleString('en-IN');
  document.getElementById('wkpiRate').textContent     = d.women_specific_rate + '%';
  document.getElementById('wkpiTopCity').textContent  = d.city_wise[0]?.city || '—';
  document.getElementById('wkpiClosure').textContent  = d.women_closure_rate + '%';

  // Crime highlights
  const map = {
    'SEXUAL ASSAULT':'ch_sexual','DOMESTIC VIOLENCE':'ch_domestic',
    'KIDNAPPING':'ch_kidnap','ROBBERY':'ch_robbery',
    'ASSAULT':'ch_assault','HOMICIDE':'ch_homicide'
  };
  d.crime_breakdown.forEach(x => {
    const el = document.getElementById(map[x.crime]);
    if (el) el.textContent = x.count.toLocaleString('en-IN');
  });

  // Pie: women vs others
  destroyChart('wPie');
  const ctx1 = document.getElementById('womenPieChart').getContext('2d');
  charts.wPie = new Chart(ctx1, {
    type:'doughnut',
    data:{
      labels:['Women-specific Crimes','Other Crimes'],
      datasets:[{ data:[d.women_specific_crimes, d.total - d.women_specific_crimes],
        backgroundColor:['rgba(244,63,94,0.8)','rgba(59,130,246,0.4)'],
        borderColor:'#070b14', borderWidth:2, hoverOffset:8 }]
    },
    options:{ ...CHART_DEFAULTS, cutout:'62%',
      plugins:{ ...CHART_DEFAULTS.plugins, legend:{position:'bottom',labels:{color:'#94a3b8',font:{size:11},boxWidth:12}} }
    }
  });

  // Bar: crime breakdown
  destroyChart('wBreakdown');
  const ctx2 = document.getElementById('wBreakdownChart').getContext('2d');
  charts.wBreakdown = new Chart(ctx2, {
    type:'bar',
    data:{
      labels: d.crime_breakdown.map(x=>x.crime),
      datasets:[{ label:'Count', data:d.crime_breakdown.map(x=>x.count),
        backgroundColor:COLORS.map(c=>c+'99'), borderColor:COLORS, borderWidth:1, borderRadius:5 }]
    },
    options:{ ...CHART_DEFAULTS, indexAxis:'y', scales:makeAxes() }
  });

  // Age donut
  destroyChart('wAge');
  const ctx3 = document.getElementById('wAgeChart').getContext('2d');
  charts.wAge = new Chart(ctx3, {
    type:'doughnut',
    data:{
      labels:d.age_groups.map(x=>x.age_group),
      datasets:[{ data:d.age_groups.map(x=>x.count),
        backgroundColor:['#f43f5e','#f97316','#f59e0b','#8b5cf6','#3b82f6'],
        borderColor:'#070b14', borderWidth:2, hoverOffset:6 }]
    },
    options:{ ...CHART_DEFAULTS, cutout:'58%',
      plugins:{ ...CHART_DEFAULTS.plugins, legend:{position:'bottom',labels:{color:'#94a3b8',font:{size:10},boxWidth:10}} }
    }
  });

  // City horizontal bar
  if (d.city_wise.length > 0) {
    destroyChart('wCity');
    const ctx4 = document.getElementById('wCityChart').getContext('2d');
    charts.wCity = new Chart(ctx4, {
      type:'bar',
      data:{
        labels:d.city_wise.map(x=>x.city),
        datasets:[{ label:'Women Crimes', data:d.city_wise.map(x=>x.count),
          backgroundColor:'rgba(244,63,94,0.55)', borderColor:'#f43f5e', borderWidth:1, borderRadius:4 }]
      },
      options:{ ...CHART_DEFAULTS, indexAxis:'y', scales:makeAxes() }
    });
  }
}

// ── Load Year Trend ──────────────────────────────────────────────────────────
async function loadWomenTrend(city='All') {
  const r = await fetch(`/api/women-trend?city=${city}`);
  const d = await r.json();

  destroyChart('wTrend');
  const ctx = document.getElementById('wTrendChart').getContext('2d');
  charts.wTrend = new Chart(ctx, {
    type:'line',
    data:{
      labels:d.trend.map(x=>x.year),
      datasets:[
        { label:'Total Crimes', data:d.trend.map(x=>x.total),
          borderColor:'#3b82f6', backgroundColor:'rgba(59,130,246,0.08)',
          tension:0.4, fill:true, pointRadius:4, pointBackgroundColor:'#3b82f6' },
        { label:'Women-specific Crimes', data:d.trend.map(x=>x.women_crimes),
          borderColor:'#f43f5e', backgroundColor:'rgba(244,63,94,0.1)',
          tension:0.4, fill:true, pointRadius:4, pointBackgroundColor:'#f43f5e' }
      ]
    },
    options:{ ...CHART_DEFAULTS, scales:makeAxes() }
  });

  // Specific crime type multi-line
  const spec = d.specific_trends;
  const crimes = Object.keys(spec);
  const specColors = ['#f43f5e','#f97316','#8b5cf6','#3b82f6','#10b981','#f59e0b'];

  // Collect all years
  const yearsSet = new Set();
  crimes.forEach(c => spec[c].forEach(r => yearsSet.add(r.year)));
  const years = [...yearsSet].sort();

  destroyChart('wSpecTrend');
  const ctx2 = document.getElementById('wSpecificTrendChart').getContext('2d');
  charts.wSpecTrend = new Chart(ctx2, {
    type:'line',
    data:{
      labels: years,
      datasets: crimes.map((c,i) => {
        const dataMap = {};
        spec[c].forEach(x => dataMap[x.year] = x.count);
        return {
          label: c,
          data: years.map(y => dataMap[y] || 0),
          borderColor: specColors[i] || '#999',
          backgroundColor: 'transparent',
          tension:0.4,
          pointRadius:4,
          pointBackgroundColor: specColors[i] || '#999'
        };
      })
    },
    options:{ ...CHART_DEFAULTS, scales:makeAxes(),
      plugins:{ ...CHART_DEFAULTS.plugins, legend:{position:'bottom',labels:{color:'#94a3b8',font:{size:10},boxWidth:10}} }
    }
  });
}

// ── Populate City Dropdown ────────────────────────────────────────────────────
async function populateCities() {
  const cities = await fetch('/api/cities').then(r=>r.json());
  const sel = document.getElementById('wCityFilter');
  cities.forEach(c=>{ const o=document.createElement('option'); o.value=o.textContent=c; sel.appendChild(o); });
}

// ── Init ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  await populateCities();
  loadWomenOverview();
  loadWomenTrend();

  document.getElementById('wApplyFilter').addEventListener('click', () => {
    const city = document.getElementById('wCityFilter').value;
    loadWomenOverview(city);
    loadWomenTrend(city);
  });
  document.getElementById('wResetFilter').addEventListener('click', () => {
    document.getElementById('wCityFilter').value = 'All';
    loadWomenOverview();
    loadWomenTrend();
  });
});
