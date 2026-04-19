import os
import json
from flask import Flask, jsonify, render_template, request
import pandas as pd

app = Flask(__name__)

# ── Load & Preprocess ──────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CSV_PATH = os.path.join(BASE_DIR, 'crime_dataset_india.csv')

print("[INFO] Loading dataset...")
df = pd.read_csv(CSV_PATH)

# Parse dates – "Date of Occurrence" uses MM-DD-YYYY HH:MM
df['_dt'] = pd.to_datetime(df['Date of Occurrence'], dayfirst=False, errors='coerce')
df['_time_dt'] = pd.to_datetime(df['Time of Occurrence'], dayfirst=False, errors='coerce')
df['Year']  = df['_dt'].dt.year.fillna(2020).astype(int)
df['Month'] = df['_dt'].dt.month.fillna(1).astype(int)
df['Hour']  = df['_time_dt'].dt.hour.fillna(0).astype(int)

CRIMES_AGAINST_WOMEN = [
    'SEXUAL ASSAULT', 'DOMESTIC VIOLENCE', 'KIDNAPPING',
    'ROBBERY', 'ASSAULT', 'HOMICIDE'
]

df['Is_Female']      = df['Victim Gender'] == 'F'
df['Is_Women_Crime'] = df['Is_Female'] & df['Crime Description'].isin(CRIMES_AGAINST_WOMEN)
df['Case_Closed_Bool'] = df['Case Closed'].str.strip().str.upper() == 'YES'

print(f"[INFO] {len(df):,} records | {df['City'].nunique()} cities | {df['Crime Description'].nunique()} crime types")

# ── Page Routes ────────────────────────────────────────────────────────────────
@app.route('/')
def index():      return render_template('index.html')

@app.route('/dashboard')
def dashboard():  return render_template('dashboard.html')

@app.route('/women')
def women():      return render_template('women.html')

@app.route('/helpline')
def helpline():   return render_template('helpline.html')

@app.route('/legal')
def legal():      return render_template('legal.html')

# ── API: Meta ──────────────────────────────────────────────────────────────────
@app.route('/api/cities')
def api_cities():
    return jsonify(sorted(df['City'].dropna().unique().tolist()))

@app.route('/api/years')
def api_years():
    return jsonify(sorted(df['Year'].unique().tolist()))

@app.route('/api/crime-types-list')
def api_crime_types_list():
    return jsonify(sorted(df['Crime Description'].dropna().unique().tolist()))

# ── API: Overview KPIs ────────────────────────────────────────────────────────
@app.route('/api/overview')
def api_overview():
    total   = len(df)
    closed  = int(df['Case_Closed_Bool'].sum())
    women_c = int(df['Is_Women_Crime'].sum())
    return jsonify({
        'total_crimes':      f"{total:,}",
        'total_raw':         total,
        'closed_cases':      f"{closed:,}",
        'close_rate':        round(closed / total * 100, 1),
        'top_city':          df['City'].value_counts().index[0],
        'top_crime':         df['Crime Description'].value_counts().index[0],
        'women_crimes':      f"{women_c:,}",
        'women_crime_rate':  round(women_c / total * 100, 1),
        'cities_count':      int(df['City'].nunique()),
        'year_start':        int(df['Year'].min()),
        'year_end':          int(df['Year'].max()),
        'violent_crimes':    int(df[df['Crime Domain'] == 'Violent Crime'].shape[0]),
        'female_victims':    int(df['Is_Female'].sum()),
    })

# ── API: City Crimes ──────────────────────────────────────────────────────────
@app.route('/api/city-crimes')
def api_city_crimes():
    city  = request.args.get('city', 'All')
    ctype = request.args.get('type', 'All')
    filt  = df.copy()
    if city  != 'All': filt = filt[filt['City'] == city]
    if ctype != 'All': filt = filt[filt['Crime Description'] == ctype]
    counts = filt['City'].value_counts().head(20).reset_index()
    counts.columns = ['city', 'count']
    return jsonify(counts.to_dict('records'))

# ── API: Crime Distribution ───────────────────────────────────────────────────
@app.route('/api/crime-distribution')
def api_crime_distribution():
    city = request.args.get('city', 'All')
    filt = df if city == 'All' else df[df['City'] == city]
    counts = filt['Crime Description'].value_counts().reset_index()
    counts.columns = ['crime', 'count']
    return jsonify(counts.to_dict('records'))

# ── API: Year Trend ───────────────────────────────────────────────────────────
@app.route('/api/year-trend')
def api_year_trend():
    city = request.args.get('city', 'All')
    filt = df if city == 'All' else df[df['City'] == city]
    counts = filt.groupby('Year').size().reset_index()
    counts.columns = ['year', 'count']
    return jsonify(counts.to_dict('records'))

# ── API: Monthly Trend ────────────────────────────────────────────────────────
@app.route('/api/monthly-trend')
def api_monthly_trend():
    city = request.args.get('city', 'All')
    filt = df if city == 'All' else df[df['City'] == city]
    MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
    counts = filt.groupby('Month').size().reset_index()
    counts.columns = ['month_num', 'count']
    counts['month'] = counts['month_num'].apply(lambda x: MONTHS[x-1] if 1<=x<=12 else '?')
    return jsonify(counts[['month', 'count']].to_dict('records'))

# ── API: Hourly Distribution ──────────────────────────────────────────────────
@app.route('/api/hourly')
def api_hourly():
    city = request.args.get('city', 'All')
    filt = df if city == 'All' else df[df['City'] == city]
    counts = filt.groupby('Hour').size().reset_index()
    counts.columns = ['hour', 'count']
    return jsonify(counts.to_dict('records'))

# ── API: Crime Domain ─────────────────────────────────────────────────────────
@app.route('/api/crime-domain')
def api_crime_domain():
    city = request.args.get('city', 'All')
    filt = df if city == 'All' else df[df['City'] == city]
    counts = filt['Crime Domain'].value_counts().reset_index()
    counts.columns = ['domain', 'count']
    return jsonify(counts.to_dict('records'))

# ── API: Weapons ──────────────────────────────────────────────────────────────
@app.route('/api/weapons')
def api_weapons():
    city = request.args.get('city', 'All')
    filt = df if city == 'All' else df[df['City'] == city]
    counts = filt['Weapon Used'].value_counts().reset_index()
    counts.columns = ['weapon', 'count']
    return jsonify(counts.to_dict('records'))

# ── API: Case Closure Rate by City ───────────────────────────────────────────
@app.route('/api/closure-by-city')
def api_closure_by_city():
    stats = df.groupby('City').agg(
        total  = ('Case_Closed_Bool','count'),
        closed = ('Case_Closed_Bool','sum')
    ).reset_index()
    stats['rate'] = (stats['closed'] / stats['total'] * 100).round(1)
    stats = stats.sort_values('total', ascending=False).head(15)
    return jsonify(stats.to_dict('records'))

# ── API: Women Overview ───────────────────────────────────────────────────────
@app.route('/api/women-overview')
def api_women_overview():
    city = request.args.get('city', 'All')
    filt = df if city == 'All' else df[df['City'] == city]
    total        = len(filt)
    female_filt  = filt[filt['Is_Female']]
    women_filt   = filt[filt['Is_Women_Crime']]

    breakdown = women_filt['Crime Description'].value_counts().reset_index()
    breakdown.columns = ['crime', 'count']

    city_wise = df[df['Is_Women_Crime']].groupby('City').size().sort_values(ascending=False).head(10).reset_index()
    city_wise.columns = ['city', 'count']

    bins   = [0, 18, 30, 45, 60, 100]
    labels = ['0–18','19–30','31–45','46–60','60+']
    age_df = female_filt.copy()
    age_df['AgeGrp'] = pd.cut(age_df['Victim Age'], bins=bins, labels=labels, right=True)
    age_groups = age_df['AgeGrp'].value_counts().sort_index().reset_index()
    age_groups.columns = ['age_group','count']

    w_closed = int(women_filt['Case_Closed_Bool'].sum())
    w_close_rate = round(w_closed / len(women_filt) * 100, 1) if len(women_filt) else 0

    return jsonify({
        'total':                  total,
        'female_victims':         int(len(female_filt)),
        'female_rate':            round(len(female_filt)/total*100,1) if total else 0,
        'women_specific_crimes':  int(len(women_filt)),
        'women_specific_rate':    round(len(women_filt)/total*100,1) if total else 0,
        'crime_breakdown':        breakdown.to_dict('records'),
        'city_wise':              city_wise.to_dict('records'),
        'age_groups':             age_groups.to_dict('records'),
        'women_closure_rate':     w_close_rate,
    })

# ── API: Women Trend ──────────────────────────────────────────────────────────
@app.route('/api/women-trend')
def api_women_trend():
    city = request.args.get('city', 'All')
    filt = df if city == 'All' else df[df['City'] == city]

    overall = filt.groupby('Year').size().reset_index()
    overall.columns = ['year','total']

    women_yr = filt[filt['Is_Women_Crime']].groupby('Year').size().reset_index()
    women_yr.columns = ['year','women_crimes']

    trend = overall.merge(women_yr, on='year', how='left').fillna(0)
    trend['women_crimes'] = trend['women_crimes'].astype(int)
    trend['year']         = trend['year'].astype(int)

    spec = {}
    for crime in CRIMES_AGAINST_WOMEN:
        ct = filt[filt['Is_Female'] & (filt['Crime Description'] == crime)].groupby('Year').size().reset_index()
        ct.columns = ['year','count']
        ct['year'] = ct['year'].astype(int)
        spec[crime] = ct.to_dict('records')

    return jsonify({'trend': trend.to_dict('records'), 'specific_trends': spec})

# ── API: Helplines ────────────────────────────────────────────────────────────
@app.route('/api/helplines')
def api_helplines():
    NATIONAL = [
        {"name":"Police Emergency",            "name_hi":"पुलिस आपातकाल",       "number":"112",          "desc":"All India Emergency Number",         "color":"blue"},
        {"name":"Women Helpline",              "name_hi":"महिला हेल्पलाइन",     "number":"1091",         "desc":"Women in Distress",                  "color":"pink"},
        {"name":"Police (Direct)",             "name_hi":"पुलिस सहायता",        "number":"100",          "desc":"Local Police Assistance",            "color":"blue"},
        {"name":"Domestic Abuse Helpline",     "name_hi":"घरेलू हिंसा हेल्पलाइन","number":"181",        "desc":"Women facing domestic violence",     "color":"pink"},
        {"name":"Child Helpline",             "name_hi":"बाल हेल्पलाइन",       "number":"1098",         "desc":"Children in need or danger",         "color":"violet"},
        {"name":"Ambulance",                  "name_hi":"एम्बुलेंस",            "number":"102",          "desc":"Medical Emergency",                  "color":"green"},
        {"name":"Cyber Crime Helpline",        "name_hi":"साइबर अपराध हेल्पलाइन","number":"1930",       "desc":"Report cyber fraud & crimes",        "color":"orange"},
        {"name":"Senior Citizen Helpline",     "name_hi":"वरिष्ठ नागरिक हेल्पलाइन","number":"14567",   "desc":"Eldercare and safety support",       "color":"teal"},
        {"name":"Anti-Drug Helpline",         "name_hi":"नशा मुक्ति हेल्पलाइन", "number":"1800-11-0031","desc":"Drug abuse helpline (toll-free)",    "color":"orange"},
        {"name":"Railway Security",            "name_hi":"रेलवे सुरक्षा",       "number":"182",          "desc":"Crime on trains/railways",           "color":"blue"},
    ]
    CITY_HLP = {
        "Delhi":         [{"name":"Delhi Police Control Room","number":"011-23490000"},{"name":"Women Safety Cell","number":"011-1091"},{"name":"Crime Branch","number":"011-26862222"}],
        "Mumbai":        [{"name":"Mumbai Police Control Room","number":"022-100"},{"name":"Crime Branch","number":"022-26520048"},{"name":"Women Helpline","number":"022-103"}],
        "Bangalore":     [{"name":"Bengaluru Police Control","number":"080-22943225"},{"name":"Vanitha Sahayavani","number":"1091"},{"name":"Cyber Crime Cell","number":"080-22094498"}],
        "Chennai":       [{"name":"Chennai City Police","number":"044-28447777"},{"name":"Crime Branch","number":"044-28447600"}],
        "Hyderabad":     [{"name":"Hyderabad Police Control","number":"040-27852600"},{"name":"SHE Teams","number":"040-27852601"},{"name":"Cyber Crime","number":"040-27852555"}],
        "Kolkata":       [{"name":"Kolkata Police Control","number":"033-22143028"},{"name":"Women's Grievance Cell","number":"033-22509899"}],
        "Jaipur":        [{"name":"Jaipur Police Control","number":"0141-2740400"},{"name":"Abhay Command Centre","number":"0141-2740600"}],
        "Ahmedabad":     [{"name":"Ahmedabad Police Control","number":"079-25505051"},{"name":"Women Cell","number":"079-25506655"}],
        "Pune":          [{"name":"Pune Police Control","number":"020-26125601"},{"name":"Women Safety Cell","number":"020-26126999"}],
        "Lucknow":       [{"name":"Lucknow Police Control","number":"0522-2609999"},{"name":"Women Help Desk","number":"0522-2610999"}],
        "Surat":         [{"name":"Surat Police Control","number":"0261-2420100"},{"name":"Women Cell","number":"0261-2420200"}],
        "Kanpur":        [{"name":"Kanpur Police Control","number":"0512-2531100"},{"name":"Women Power Line","number":"1090"}],
        "Nagpur":        [{"name":"Nagpur Police Control","number":"0712-2565009"},{"name":"Women Safety Cell","number":"0712-2561004"}],
        "Bhopal":        [{"name":"Bhopal Police Control","number":"0755-2443500"},{"name":"Dial 100","number":"100"}],
        "Indore":        [{"name":"Indore Police Control","number":"0731-2400100"},{"name":"Women Safety Cell","number":"0731-2400200"}],
        "Patna":         [{"name":"Patna Police Control","number":"0612-2201999"},{"name":"Women Help Cell","number":"0612-2201876"}],
        "Visakhapatnam": [{"name":"Vizag Police Control","number":"0891-2754810"},{"name":"Women Safety Wing","number":"0891-1091"}],
        "Ludhiana":      [{"name":"Ludhiana Police Control","number":"0161-2401110"}],
        "Meerut":        [{"name":"Meerut Police Control","number":"0121-2660100"},{"name":"Women Power Line","number":"1090"}],
        "Ghaziabad":     [{"name":"Ghaziabad Police Control","number":"0120-2820000"},{"name":"Women Power Line","number":"1090"}],
        "Agra":          [{"name":"Agra Police Control","number":"0562-2850700"},{"name":"Women Power Line","number":"1090"}],
        "Varanasi":      [{"name":"Varanasi Police Control","number":"0542-2224203"},{"name":"Women Power Line","number":"1090"}],
        "Nashik":        [{"name":"Nashik Police Control","number":"0253-2310100"}],
        "Thane":         [{"name":"Thane Police Control","number":"022-25367777"}],
        "Srinagar":      [{"name":"Srinagar Police Control","number":"0194-2452000"}],
        "Faridabad":     [{"name":"Faridabad Police Control","number":"0129-2415524"}],
        "Rajkot":        [{"name":"Rajkot Police Control","number":"0281-2444801"}],
    }
    city = request.args.get('city', 'All')
    return jsonify({
        'national':     NATIONAL,
        'city_specific': CITY_HLP.get(city, []),
        'city_name':    city,
        'all_cities':   sorted(CITY_HLP.keys()),
    })

# ── API: Legal Info ───────────────────────────────────────────────────────────
@app.route('/api/legal')
def api_legal():
    data = [
        {"crime":"Murder / Homicide","crime_hi":"हत्या","section":"IPC § 302","act":"Indian Penal Code, 1860","punishment":"Death or Life Imprisonment + Fine","category":"Violent","bailable":"No","cognizable":"Yes","description":"Whoever commits murder shall be punished with death, or imprisonment for life."},
        {"crime":"Sexual Assault / Rape","crime_hi":"यौन उत्पीड़न","section":"IPC § 376","act":"Indian Penal Code, 1860","punishment":"10 years to Life Imprisonment + Fine","category":"Violent","bailable":"No","cognizable":"Yes","description":"Minimum 10 years rigorous imprisonment, extendable to life or death in aggravated cases. (Post 2013 Amendment)"},
        {"crime":"Domestic Violence","crime_hi":"घरेलू हिंसा","section":"DV Act § 3","act":"Protection of Women from Domestic Violence Act, 2005","punishment":"Imprisonment up to 1 year + Fine ₹20,000","category":"Violent","bailable":"Yes","cognizable":"Yes","description":"Physical, sexual, verbal, emotional or economic abuse within the household."},
        {"crime":"Assault","crime_hi":"हमला","section":"IPC § 351","act":"Indian Penal Code, 1860","punishment":"Imprisonment up to 2 years + Fine","category":"Violent","bailable":"Yes","cognizable":"No","description":"Any gesture or preparation likely to cause apprehension of criminal force."},
        {"crime":"Robbery","crime_hi":"डकैती / लूट","section":"IPC § 392","act":"Indian Penal Code, 1860","punishment":"Rigorous Imprisonment up to 10 years + Fine","category":"Property","bailable":"No","cognizable":"Yes","description":"Theft accompanied by use or threat of force."},
        {"crime":"Kidnapping","crime_hi":"अपहरण","section":"IPC § 363","act":"Indian Penal Code, 1860","punishment":"Imprisonment up to 7 years + Fine","category":"Violent","bailable":"No","cognizable":"Yes","description":"Taking or enticing a minor or any person from lawful guardianship."},
        {"crime":"Burglary / House Breaking","crime_hi":"सेंधमारी","section":"IPC § 457","act":"Indian Penal Code, 1860","punishment":"Imprisonment up to 14 years + Fine","category":"Property","bailable":"No","cognizable":"Yes","description":"Lurking house-trespass or house-breaking by night."},
        {"crime":"Theft / Shoplifting","crime_hi":"चोरी","section":"IPC § 378","act":"Indian Penal Code, 1860","punishment":"Imprisonment up to 3 years + Fine","category":"Property","bailable":"Yes","cognizable":"No","description":"Dishonestly taking moveable property from another without consent."},
        {"crime":"Vehicle Theft","crime_hi":"वाहन चोरी","section":"IPC § 379","act":"Indian Penal Code, 1860","punishment":"Imprisonment up to 3 years + Fine","category":"Property","bailable":"Yes","cognizable":"Yes","description":"Theft of motor vehicles – two-wheelers, four-wheelers, etc."},
        {"crime":"Fraud / Cheating","crime_hi":"धोखाधड़ी","section":"IPC § 420","act":"Indian Penal Code, 1860","punishment":"Imprisonment up to 7 years + Fine","category":"Economic","bailable":"No","cognizable":"Yes","description":"Dishonestly inducing a person to deliver property by deception."},
        {"crime":"Extortion","crime_hi":"जबरन वसूली","section":"IPC § 383","act":"Indian Penal Code, 1860","punishment":"Imprisonment up to 3 years + Fine","category":"Economic","bailable":"Yes","cognizable":"Yes","description":"Putting a person in fear of injury to dishonestly obtain property or valuable security."},
        {"crime":"Identity Theft","crime_hi":"पहचान की चोरी","section":"IT Act § 66C","act":"Information Technology Act, 2000","punishment":"Imprisonment up to 3 years + Fine ₹1 Lakh","category":"Cyber","bailable":"Yes","cognizable":"Yes","description":"Fraudulent use of another person's electronic signature, password, or unique identification."},
        {"crime":"Cybercrime / Hacking","crime_hi":"साइबर अपराध","section":"IT Act § 66","act":"Information Technology Act, 2000","punishment":"Imprisonment up to 3 years + Fine ₹5 Lakh","category":"Cyber","bailable":"Yes","cognizable":"Yes","description":"Unauthorized access to computer systems or networks."},
        {"crime":"Drug Offense","crime_hi":"नशीले पदार्थ अपराध","section":"NDPS Act § 21","act":"NDPS Act, 1985","punishment":"6 months to 20 years Imprisonment + Fine","category":"Drug","bailable":"No","cognizable":"Yes","description":"Contravention relating to narcotic drugs and psychotropic substances – varies by quantity."},
        {"crime":"Arson","crime_hi":"आगजनी","section":"IPC § 435","act":"Indian Penal Code, 1860","punishment":"Imprisonment up to 7 years + Fine","category":"Property","bailable":"No","cognizable":"Yes","description":"Committing mischief by fire or explosive substance causing damage."},
        {"crime":"Vandalism / Mischief","crime_hi":"तोड़फोड़","section":"IPC § 427","act":"Indian Penal Code, 1860","punishment":"Imprisonment up to 2 years + Fine","category":"Property","bailable":"Yes","cognizable":"Yes","description":"Causing loss or damage by committing mischief."},
        {"crime":"Illegal Weapon Possession","crime_hi":"अवैध हथियार","section":"Arms Act § 25","act":"Arms Act, 1959","punishment":"Imprisonment up to 3 years + Fine","category":"Weapons","bailable":"No","cognizable":"Yes","description":"Acquiring, possessing or carrying firearm or ammunition without licence."},
        {"crime":"Firearm Offense","crime_hi":"आग्नेयास्त्र अपराध","section":"Arms Act § 27","act":"Arms Act, 1959","punishment":"Imprisonment up to 7 years + Fine","category":"Weapons","bailable":"No","cognizable":"Yes","description":"Use of firearms in commission of an offence."},
        {"crime":"Public Intoxication","crime_hi":"सार्वजनिक नशा","section":"IPC § 510","act":"Indian Penal Code, 1860","punishment":"Simple Imprisonment up to 24 hours + Fine ₹10","category":"Public Order","bailable":"Yes","cognizable":"No","description":"Appearing in a public place in a state of intoxication and causing annoyance."},
        {"crime":"Counterfeiting Currency","crime_hi":"नकली मुद्रा","section":"IPC § 489A","act":"Indian Penal Code, 1860","punishment":"Life Imprisonment + Fine","category":"Economic","bailable":"No","cognizable":"Yes","description":"Counterfeiting currency notes or bank notes – one of the most severe offences."},
        {"crime":"Traffic Violation (Fatal)","crime_hi":"यातायात उल्लंघन","section":"MV Act § 184","act":"Motor Vehicles Act, 1988","punishment":"Imprisonment up to 6 months + Fine ₹1,000","category":"Traffic","bailable":"Yes","cognizable":"No","description":"Driving in a manner dangerous to the public; higher penalties for fatal accidents causing death."},
    ]
    category = request.args.get('category', 'All')
    if category != 'All':
        data = [d for d in data if d['category'] == category]
    return jsonify(data)

# ── Run ───────────────────────────────────────────────────────────────────────
if __name__ == '__main__':
    app.run(debug=True, port=5000)
