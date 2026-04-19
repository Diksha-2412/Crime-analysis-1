// dashboard.js – Crime Analytics Dashboard
const CHART_DEFAULTS = {
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { labels: { color: '#94a3b8', font: { family: 'Inter', size: 11 } } } },
};
const COLORS = ['#3b82f6','#8b5cf6','#f43f5e','#10b981','#f59e0b','#14b8a6','#f97316','#06b6d4','#a855f7','#ec4899','#84cc16','#ef4444','#0ea5e9','#d946ef','#22d3ee'];
const gridColor = 'rgba(255,255,255,0.06)';
const tickColor = '#94a3b8';

let charts = {};

function destroyChart(id) { if (charts[id]) { charts[id].destroy(); delete charts[id]; } }

function makeAxes(xLabel='', yLabel='') {
  return {
    x: { grid:{color:gridColor}, ticks:{color:tickColor,font:{size:10}}, title:xLabel?{display:true,text:xLabel,color:tickColor}:{} },
    y: { grid:{color:gridColor}, ticks:{color:tickColor,font:{size:10}}, title:yLabel?{display:true,text:yLabel,color:tickColor}:{} },
  };
}

// ── City Bar ────────────────────────────────────────────────────────────────
async function loadCityBar(city='All', ctype='All') {
  const r = await fetch(`/api/city-crimes?city=${city}&type=${ctype}`);
  const d = await r.json();
  destroyChart('cityBar');
  const ctx = document.getElementById('cityBarChart').getContext('2d');
  charts.cityBar = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: d.map(x=>x.city),
      datasets: [{ label:'Total Crimes', data:d.map(x=>x.count),
        backgroundColor: COLORS.map(c=>c+'99'),
        borderColor: COLORS, borderWidth:1, borderRadius:5 }]
    },
    options: { ...CHART_DEFAULTS, indexAxis:'y', scales:makeAxes('Crime Count','City'),
      plugins:{...CHART_DEFAULTS.plugins, tooltip:{callbacks:{label:c=>c.raw.toLocaleString('en-IN')+' crimes'}}} }
  });
}

// ── Crime Donut ─────────────────────────────────────────────────────────────
async function loadCrimeDonut(city='All') {
  const r = await fetch(`/api/crime-distribution?city=${city}`);
  const d = await r.json();
  const top = d.slice(0,10);
  destroyChart('crimeDonut');
  const ctx = document.getElementById('crimeDonutChart').getContext('2d');
  charts.crimeDonut = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: top.map(x=>x.crime),
      datasets:[{ data:top.map(x=>x.count), backgroundColor:COLORS, borderColor:'#070b14', borderWidth:2, hoverOffset:6 }]
    },
    options:{ ...CHART_DEFAULTS, cutout:'60%',
      plugins:{...CHART_DEFAULTS.plugins,legend:{position:'right',labels:{color:'#94a3b8',font:{size:10},boxWidth:12}}} }
  });
}

// ── Year Trend ──────────────────────────────────────────────────────────────
async function loadYearTrend(city='All') {
  const r = await fetch(`/api/year-trend?city=${city}`);
  const d = await r.json();
  destroyChart('yearTrend');
  const ctx = document.getElementById('yearTrendChart').getContext('2d');
  charts.yearTrend = new Chart(ctx, {
    type:'line',
    data:{
      labels:d.map(x=>x.year),
      datasets:[{label:'Total Crimes',data:d.map(x=>x.count),
        borderColor:'#3b82f6',backgroundColor:'rgba(59,130,246,0.1)',
        tension:0.4,fill:true,pointBackgroundColor:'#3b82f6',pointRadius:5}]
    },
    options:{...CHART_DEFAULTS,scales:makeAxes('Year','Count')}
  });
}

// ── Domain Pie ──────────────────────────────────────────────────────────────
async function loadDomainPie(city='All') {
  const r = await fetch(`/api/crime-domain?city=${city}`);
  const d = await r.json();
  destroyChart('domainPie');
  const ctx = document.getElementById('domainPieChart').getContext('2d');
  charts.domainPie = new Chart(ctx, {
    type:'pie',
    data:{ labels:d.map(x=>x.domain), datasets:[{data:d.map(x=>x.count),backgroundColor:['#f43f5e','#3b82f6','#f59e0b','#14b8a6'],borderColor:'#070b14',borderWidth:2}] },
    options:{...CHART_DEFAULTS,plugins:{...CHART_DEFAULTS.plugins,legend:{position:'bottom',labels:{color:'#94a3b8',font:{size:10},boxWidth:12}}}}
  });
}

// ── Monthly Bar ─────────────────────────────────────────────────────────────
async function loadMonthly(city='All') {
  const r = await fetch(`/api/monthly-trend?city=${city}`);
  const d = await r.json();
  destroyChart('monthly');
  const ctx = document.getElementById('monthlyBarChart').getContext('2d');
  charts.monthly = new Chart(ctx, {
    type:'bar',
    data:{
      labels:d.map(x=>x.month),
      datasets:[{label:'Crimes',data:d.map(x=>x.count),
        backgroundColor:'rgba(139,92,246,0.6)',borderColor:'#8b5cf6',borderWidth:1,borderRadius:4}]
    },
    options:{...CHART_DEFAULTS, scales:makeAxes('Month','Count')}
  });
}

// ── Weapon Bar ──────────────────────────────────────────────────────────────
async function loadWeapons(city='All') {
  const r = await fetch(`/api/weapons?city=${city}`);
  const d = await r.json();
  destroyChart('weapon');
  const ctx = document.getElementById('weaponChart').getContext('2d');
  charts.weapon = new Chart(ctx, {
    type:'bar',
    data:{
      labels:d.map(x=>x.weapon),
      datasets:[{label:'Cases',data:d.map(x=>x.count),
        backgroundColor:COLORS.map(c=>c+'99'),borderColor:COLORS,borderWidth:1,borderRadius:4}]
    },
    options:{...CHART_DEFAULTS,indexAxis:'y', scales:makeAxes('Count','Weapon')}
  });
}

// ── Hourly Area ─────────────────────────────────────────────────────────────
async function loadHourly(city='All') {
  const r = await fetch(`/api/hourly?city=${city}`);
  const d = await r.json();
  destroyChart('hourly');
  const ctx = document.getElementById('hourlyChart').getContext('2d');
  charts.hourly = new Chart(ctx, {
    type:'line',
    data:{
      labels:d.map(x=>x.hour+':00'),
      datasets:[{label:'Crimes',data:d.map(x=>x.count),
        borderColor:'#f59e0b',backgroundColor:'rgba(245,158,11,0.1)',
        tension:0.4,fill:true,pointRadius:2,pointBackgroundColor:'#f59e0b'}]
    },
    options:{...CHART_DEFAULTS,scales:makeAxes('Hour','Count')}
  });
}

// ── Closure Rate ────────────────────────────────────────────────────────────
async function loadClosure() {
  const r = await fetch('/api/closure-by-city');
  const d = await r.json();
  destroyChart('closure');
  const ctx = document.getElementById('closureChart').getContext('2d');
  charts.closure = new Chart(ctx, {
    type:'bar',
    data:{
      labels:d.map(x=>x.City),
      datasets:[{label:'Closure %',data:d.map(x=>x.rate),
        backgroundColor:'rgba(16,185,129,0.55)',borderColor:'#10b981',borderWidth:1,borderRadius:4}]
    },
    options:{...CHART_DEFAULTS,indexAxis:'y',scales:{ x:{...makeAxes('','').x,max:100}, y:makeAxes('','').y }}
  });
}

// ── Crime Table ──────────────────────────────────────────────────────────────
async function loadTable(city='All') {
  const r  = await fetch(`/api/crime-distribution?city=${city}`);
  const d  = await r.json();
  const total = d.reduce((s,x)=>s+x.count,0);
  const tbody = document.getElementById('crimeTableBody');
  if (!tbody) return;
  tbody.innerHTML = d.slice(0,15).map((x,i)=>`
    <tr>
      <td class="rank">#${i+1}</td>
      <td>${x.crime}</td>
      <td class="num-cell">${x.count.toLocaleString('en-IN')}</td>
      <td>${(x.count/total*100).toFixed(1)}%</td>
      <td style="width:140px"><div class="progress-bar"><div class="progress-fill blue" style="width:${(x.count/d[0].count*100).toFixed(0)}%"></div></div></td>
    </tr>`).join('');
}

// ── KPI Row ───────────────────────────────────────────────────────────────────
async function loadDashKPIs(city='All') {
  const ov = await fetch('/api/overview').then(r=>r.json());
  const dist = await fetch(`/api/crime-distribution?city=${city}`).then(r=>r.json());
  const dom  = await fetch(`/api/crime-domain?city=${city}`).then(r=>r.json());

  const total   = dist.reduce((s,x)=>s+x.count,0);
  const violent = dom.find(d=>d.domain==='Violent Crime');
  const topCrime = dist[0]?.crime || '—';

  document.getElementById('dkpiTotal').textContent    = total.toLocaleString('en-IN');
  document.getElementById('dkpiViolent').textContent  = (violent?.count||0).toLocaleString('en-IN');
  document.getElementById('dkpiClosedRate').textContent = ov.close_rate + '%';
  document.getElementById('dkpiTopCrime').textContent = topCrime;
}

// ── Populate Filters ──────────────────────────────────────────────────────────
async function populateFilters() {
  const [cities, types] = await Promise.all([
    fetch('/api/cities').then(r=>r.json()),
    fetch('/api/crime-types-list').then(r=>r.json()),
  ]);
  const cs = document.getElementById('cityFilter');
  cities.forEach(c=>{ const o=document.createElement('option'); o.value=o.textContent=c; cs.appendChild(o); });
  const ct = document.getElementById('crimeTypeFilter');
  types.forEach(t=>{ const o=document.createElement('option'); o.value=o.textContent=t; ct.appendChild(o); });
}

// ── Load All ─────────────────────────────────────────────────────────────────
function loadAll(city='All', ctype='All') {
  loadCityBar(city, ctype);
  loadCrimeDonut(city);
  loadYearTrend(city);
  loadDomainPie(city);
  loadMonthly(city);
  loadWeapons(city);
  loadHourly(city);
  loadClosure();
  loadTable(city);
  loadDashKPIs(city);
}

document.addEventListener('DOMContentLoaded', async () => {
  await populateFilters();
  loadAll();

  document.getElementById('applyFilters').addEventListener('click', () => {
    const city  = document.getElementById('cityFilter').value;
    const ctype = document.getElementById('crimeTypeFilter').value;
    loadAll(city, ctype);
  });

  document.getElementById('resetFilters').addEventListener('click', () => {
    document.getElementById('cityFilter').value      = 'All';
    document.getElementById('crimeTypeFilter').value = 'All';
    loadAll();
  });
});
