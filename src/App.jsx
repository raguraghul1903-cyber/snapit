import React, { useMemo, useRef, useState } from 'react';
import {
  Activity, Apple, Bell, Camera, Check, ChevronRight, CircleHelp, Clock3,
  Coffee, Flame, Home, Leaf, Menu, MoreHorizontal, Plus, Salad, Search,
  Settings as SettingsIcon, Soup, Target, TrendingUp, Utensils, X, Zap,
  Pencil, Trash2, Save, Upload, Image as ImageIcon, CalendarDays, Scale,
  Droplets, RotateCcw
} from 'lucide-react';
import { useSnapIt } from './context/SnapItContext.jsx';

const navItems = [
  { label: 'Dashboard', icon: Home },
  { label: 'My Meals', icon: Utensils },
  { label: 'Nutrition', icon: Activity },
];
const categories = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];
const icons = { Breakfast: Coffee, Lunch: Soup, Dinner: Utensils, Snack: Apple };

const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const prettyDate = (date) => new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
const emptyMeal = { name: '', category: 'Breakfast', date: todayKey(), time: new Date().toTimeString().slice(0,5), detail: '', calories: '', protein: '', carbs: '', fat: '' };

function MacroBar({ label, amount, goal, color }) {
  const pct = goal > 0 ? Math.min(amount / goal * 100, 100) : 0;
  return <div className="macro-row"><div className="macro-top"><span><i className={`macro-dot ${color}`} />{label}</span><strong>{amount} <small>/ {goal}g</small></strong></div><div className="track"><span className={color} style={{ width: `${pct}%` }} /></div></div>;
}

function MealForm({ initial, onSave, onClose }) {
  const [form, setForm] = useState(initial || emptyMeal);
  const update = (key, value) => setForm(old => ({ ...old, [key]: value }));
  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    onSave({ ...form, name: form.name.trim(), calories: Number(form.calories), protein: Number(form.protein), carbs: Number(form.carbs), fat: Number(form.fat) });
  };
  return <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}><form className="add-modal wide-modal" onSubmit={submit}>
    <div className="modal-heading"><div><span className="card-kicker">FOOD JOURNAL</span><h2>{initial?.id ? 'Edit meal' : 'Add a meal'}</h2></div><button type="button" className="icon-btn" onClick={onClose}><X size={20}/></button></div>
    <p className="modal-desc">Enter the meal details and nutrition values. You can update these values at any time.</p>
    <div className="form-grid">
      <label className="span-two">Food or meal name<input autoFocus value={form.name} onChange={e=>update('name',e.target.value)} placeholder="e.g. Chicken rice" required maxLength={80}/></label>
      <label>Meal type<select value={form.category} onChange={e=>update('category',e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
      <label>Date<input type="date" value={form.date} onChange={e=>update('date',e.target.value)} required/></label>
      <label>Time<input type="time" value={form.time} onChange={e=>update('time',e.target.value)}/></label>
      <label>Serving / notes<input value={form.detail} onChange={e=>update('detail',e.target.value)} placeholder="e.g. 1 bowl, 250 g"/></label>
      <label>Calories (kcal)<input type="number" min="0" max="10000" value={form.calories} onChange={e=>update('calories',e.target.value)} placeholder="610" required/></label>
      <label>Protein (g)<input type="number" min="0" max="1000" step="0.1" value={form.protein} onChange={e=>update('protein',e.target.value)} placeholder="42"/></label>
      <label>Carbohydrates (g)<input type="number" min="0" max="1000" step="0.1" value={form.carbs} onChange={e=>update('carbs',e.target.value)} placeholder="64"/></label>
      <label>Fat (g)<input type="number" min="0" max="1000" step="0.1" value={form.fat} onChange={e=>update('fat',e.target.value)} placeholder="18"/></label>
    </div>
    <div className="modal-actions"><button type="button" className="secondary-btn" onClick={onClose}>Cancel</button><button className="primary-btn" type="submit"><Save size={16}/>{initial?.id ? 'Save changes' : 'Add meal'}</button></div>
  </form></div>;
}

function MealRow({ meal, onEdit, onDelete }) {
  const Icon = icons[meal.category] || Salad;
  const [menuOpen, setMenuOpen] = useState(false);
  const color = meal.category === 'Breakfast' ? 'peach' : meal.category === 'Snack' ? 'purple' : 'green';
  return <div className="meal-row">
    <div className={`meal-thumb ${color}`}><Icon size={21}/></div>
    <div className="meal-info"><div className="meal-title-line"><strong>{meal.name}</strong><span className="meal-type">{meal.category}</span></div><span className="meal-detail"><Clock3 size={13}/> {meal.time || '—'} <span className="detail-sep">·</span>{meal.detail || 'Meal entry'} <span className="detail-sep">·</span>{prettyDate(meal.date)}</span></div>
    <div className="meal-nutrition"><strong>{meal.calories} <small>kcal</small></strong><span>P {meal.protein}g · C {meal.carbs}g · F {meal.fat}g</span></div>
    <div className="meal-actions-wrap"><button className="row-more" aria-label="Meal options" onClick={()=>setMenuOpen(v=>!v)}><MoreHorizontal size={19}/></button>{menuOpen && <div className="row-menu"><button onClick={()=>{setMenuOpen(false);onEdit(meal)}}><Pencil size={14}/> Edit</button><button className="danger-text" onClick={()=>{setMenuOpen(false);onDelete(meal)}}><Trash2 size={14}/> Delete</button></div>}</div>
  </div>;
}

function StatCard({ icon: Icon, title, value, unit, color, subtitle }) {
  return <article className="card stat-card"><div className={`metric-icon ${color}`}><Icon size={19}/></div><span className="card-kicker">{title}</span><strong>{value}<small>{unit}</small></strong><span className="stat-sub">{subtitle}</span></article>;
}

function App() {
  const { meals, addMeal, updateMeal, deleteMeal, goals, updateGoals, settings, updateSettings, resetData } = useSnapIt();
  const [active, setActive] = useState('Dashboard');
  const [mobileNav, setMobileNav] = useState(false);
  const [mealModal, setMealModal] = useState(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [mealDate, setMealDate] = useState(todayKey());
  const [notice, setNotice] = useState('');
  const [scannerFile, setScannerFile] = useState(null);
  const [scanResult, setScanResult] = useState(null);
  const [goalForm, setGoalForm] = useState(goals);
  const [showReset, setShowReset] = useState(false);
  const fileRef = useRef(null);
  const notify = (message) => { setNotice(message); window.setTimeout(() => setNotice(''), 2800); };

  const todaysMeals = useMemo(() => meals.filter(m => m.date === todayKey()), [meals]);
  const dayMeals = useMemo(() => meals.filter(m => m.date === mealDate), [meals, mealDate]);
  const totalsFor = list => list.reduce((t,m)=>({ calories:t.calories+Number(m.calories||0), protein:t.protein+Number(m.protein||0), carbs:t.carbs+Number(m.carbs||0), fat:t.fat+Number(m.fat||0) }),{calories:0,protein:0,carbs:0,fat:0});
  const totals = totalsFor(todaysMeals);
  const remaining = Math.max(goals.calories - totals.calories, 0);
  const caloriePct = goals.calories > 0 ? Math.min(totals.calories / goals.calories * 100, 100) : 0;
  const filteredMeals = dayMeals.filter(m => (category === 'All' || m.category === category) && `${m.name} ${m.category} ${m.detail}`.toLowerCase().includes(search.toLowerCase()));
  const weekData = Array.from({length:7},(_,i)=>{
    const d = new Date(); d.setDate(d.getDate()-(6-i)); const key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    return { label:d.toLocaleDateString(undefined,{weekday:'short'}).slice(0,1), calories:totalsFor(meals.filter(m=>m.date===key)).calories, key };
  });
  const weekAverage = Math.round(weekData.reduce((s,d)=>s+d.calories,0)/7);

  const saveMeal = (data) => {
    if (data.id) updateMeal(data.id, data); else addMeal(data);
    setMealModal(null); notify(data.id ? 'Meal updated successfully.' : 'Meal added successfully.');
  };
  const removeMeal = (meal) => {
    if (window.confirm(`Delete "${meal.name}" from your food journal?`)) { deleteMeal(meal.id); notify('Meal deleted.'); }
  };
  const handleScanFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { notify('Please choose an image file.'); return; }
    setScannerFile(file); setScanResult(null); setActive('Food Scanner');
  };
  const runMockScan = () => {
    setScanResult({ name:'Chicken rice (sample result)', calories:610, protein:42, carbs:64, fat:18, category:'Lunch', detail:'AI demo estimate · review before saving' });
  };
  const saveScan = () => {
    if (!scanResult) return;
    addMeal({...scanResult, date:todayKey(), time:new Date().toTimeString().slice(0,5)});
    setScannerFile(null); setScanResult(null); setActive('My Meals'); notify('Scanned meal saved to today’s journal.');
  };
  const openAdd = () => setMealModal({ mode:'add' });

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav?'sidebar-open':''}`}>
      <div className="brand"><div className="brand-mark"><Camera size={21} strokeWidth={2.5}/></div><span>snap<span className="brand-it">it</span><small>SMART NUTRITION</small></span><button className="icon-btn close-nav" onClick={()=>setMobileNav(false)}><X size={20}/></button></div>
      <div className="side-label">MENU</div>
      <nav className="nav-list">{navItems.map(({label,icon:Icon})=><button key={label} className={`nav-item ${active===label?'active':''}`} onClick={()=>{setActive(label);setMobileNav(false)}}><Icon size={19}/><span>{label}</span>{label==='My Meals'&&<span className="nav-count">{meals.length}</span>}</button>)}</nav>
      <div className="side-label goals-label">YOUR SPACE</div>
      <button className={`nav-item ${active==='My Goals'?'active':''}`} onClick={()=>{setActive('My Goals');setMobileNav(false)}}><Target size={19}/><span>My Goals</span></button>
      <button className={`nav-item ${active==='Settings'?'active':''}`} onClick={()=>{setActive('Settings');setMobileNav(false)}}><SettingsIcon size={19}/><span>Settings</span></button>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={18}/></div><strong>Need a little help?</strong><p>Small steps make a big difference.</p><button onClick={()=>notify('Help center will be available in a future release.')}>Visit help center <ChevronRight size={14}/></button></div><div className="profile"><div className="avatar">RG</div><div className="profile-text"><strong>{settings.name}</strong><span>Local demo account</span></div><MoreHorizontal size={20} className="profile-more"/></div></div>
    </aside>
    {mobileNav&&<button className="scrim" onClick={()=>setMobileNav(false)} aria-label="Close navigation"/>}
    <main className="main-content">
      <header className="topbar"><button className="icon-btn mobile-menu" onClick={()=>setMobileNav(true)}><Menu size={22}/></button><div className="breadcrumb">Workspace <ChevronRight size={14}/><strong>{active}</strong></div><div className="top-actions"><div className="date-pill"><span className="date-dot"/>{new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})}</div><button className="notification-btn" onClick={()=>notify('You’re all caught up!')}><Bell size={19}/><i/></button></div></header>
      <div className="page-wrap">
        <section className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line"/> YOUR DAILY CHECK-IN</div><h1>{active==='Dashboard'?`Good ${new Date().getHours()<12?'morning':new Date().getHours()<17?'afternoon':'evening'}, ${settings.name.split(' ')[0]}`:active} <span className="wave">✦</span></h1><p className="welcome-sub">{active==='Dashboard'?'A little progress each day adds up. Here’s your nutrition at a glance.':`Your ${active.toLowerCase()} overview, all in one place.`}</p></div>{active!=='Settings'&&active!=='Food Scanner'&&<button className="primary-btn" onClick={openAdd}><Plus size={18}/> Log a meal</button>}</section>

        {active==='Dashboard'&&<><section className="stats-grid">
          <article className="card calorie-card"><div className="card-heading"><div><span className="card-kicker">CALORIE INTAKE</span><h2>Today's calories</h2></div><div className="metric-icon orange"><Flame size={20}/></div></div><div className="calorie-main"><div><strong>{totals.calories.toLocaleString()}</strong><span>kcal eaten</span></div><div className="calorie-ring" style={{'--progress':`${caloriePct}%`}}><div className="ring-inner"><Flame size={20}/><strong>{Math.round(caloriePct)}%</strong></div></div></div><div className="calorie-track"><span style={{width:`${caloriePct}%`}}/></div><div className="goal-line"><span><i className="legend-dot orange-dot"/> Daily goal: {goals.calories.toLocaleString()} kcal</span><strong>{remaining.toLocaleString()} kcal left</strong></div></article>
          <article className="card macro-card"><div className="card-heading"><div><span className="card-kicker">MACRONUTRIENTS</span><h2>Today's balance</h2></div><div className="metric-icon green"><Leaf size={20}/></div></div><div className="macro-total-row"><div><strong>{totals.protein}g</strong><span>Protein</span></div><div><strong>{totals.carbs}g</strong><span>Carbs</span></div><div><strong>{totals.fat}g</strong><span>Fat</span></div></div><div className="macro-stacked"><span className="protein" style={{width:`${Math.min(totals.protein/Math.max(goals.protein,1)*100,100)}%`}}/><span className="carbs" style={{width:`${Math.min(totals.carbs/Math.max(goals.carbs,1)*100,100)}%`}}/><span className="fat" style={{width:`${Math.min(totals.fat/Math.max(goals.fat,1)*100,100)}%`}}/></div><div className="macro-legend"><span><i className="macro-dot protein"/>Protein</span><span><i className="macro-dot carbs"/>Carbs</span><span><i className="macro-dot fat"/>Fat</span></div><div className="macro-divider"/><MacroBar label="Protein" amount={totals.protein} goal={goals.protein} color="protein"/><MacroBar label="Carbohydrates" amount={totals.carbs} goal={goals.carbs} color="carbs"/><MacroBar label="Fat" amount={totals.fat} goal={goals.fat} color="fat"/></article>
        </section><section className="content-grid"><article className="card meals-card"><div className="section-heading"><div><span className="card-kicker">YOUR FOOD JOURNAL</span><h2>Today's meals <span className="count-badge">{todaysMeals.length}</span></h2></div><button className="text-btn" onClick={()=>setActive('My Meals')}>View all <ChevronRight size={15}/></button></div><div className="meal-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search today's meals..."/></div><div className="meal-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search today's meals..."/></div><div className="meal-list">{todaysMeals.filter(m=>`${m.name} ${m.category}`.toLowerCase().includes(search.toLowerCase())).slice(0,4).map(m=><MealRow key={m.id} meal={m} onEdit={meal=>setMealModal(meal)} onDelete={removeMeal}/>)}</div><button className="add-meal-btn" onClick={openAdd}><Plus size={17}/> Add another meal</button></article>
          <div className="right-column"><article className="scanner-card"><div className="scanner-top"><div className="scanner-icon"><Camera size={22}/></div><span className="coming-soon">SMART SCANNER</span></div><h2>Snap it. Track it.</h2><p>Take a photo of your food and let SNAPIT help estimate your nutrition.</p><button className="scan-btn" onClick={()=>fileRef.current?.click()}><Camera size={17}/> Scan your food <ChevronRight size={16}/></button><input ref={fileRef} className="hidden-file" type="file" accept="image/*" capture="environment" onChange={e=>handleScanFile(e.target.files?.[0])}/><div className="scanner-foot"><Zap size={14}/> AI-powered food recognition <span>Demo mode</span></div></article>
          <article className="card weekly-card"><div className="section-heading compact"><div><span className="card-kicker">YOUR CONSISTENCY</span><h2>Weekly calories</h2></div><button className="icon-btn" onClick={()=>setActive('Nutrition')}><MoreHorizontal size={20}/></button></div><div className="chart-summary"><strong>{weekAverage.toLocaleString()} <small>kcal avg.</small></strong><span className="trend"><TrendingUp size={14}/> This week</span></div><div className="chart">{weekData.map((d,i)=><div className="chart-col" key={d.key}><div className={`chart-bar ${i===6?'highlight':''}`} style={{height:`${Math.max(5,Math.min(d.calories/Math.max(goals.calories,1)*100,100))}%`}}/><small>{d.label}</small></div>)}</div><div className="chart-caption"><span><i className="legend-dot green-dot"/> Calories consumed</span><span>Goal: {goals.calories.toLocaleString()} kcal/day</span></div></article></div></section><section className="tip-banner"><div className="tip-icon"><Leaf size={20}/></div><div><strong>A small reminder</strong><p>Nutrition is about patterns, not perfection. Keep showing up for yourself.</p></div><button onClick={()=>notify('Keep going — consistency matters!')}>Got it <Check size={15}/></button></section></>}

        {active==='My Meals'&&<section className="card full-page-card"><div className="section-heading page-section-heading"><div><span className="card-kicker">YOUR FOOD JOURNAL</span><h2>All meals <span className="count-badge">{meals.length}</span></h2></div><button className="primary-btn" onClick={openAdd}><Plus size={17}/> Add meal</button></div><div className="filter-toolbar"><div className="meal-search search-wide"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search food, meal type or notes..."/></div><div className="filter-select"><CalendarDays size={15}/><input type="date" value={mealDate} onChange={e=>setMealDate(e.target.value)} aria-label="Filter by date"/></div></div><div className="category-tabs">{['All',...categories].map(c=><button key={c} className={category===c?'selected':''} onClick={()=>setCategory(c)}>{c}</button>)}</div><div className="meal-list full-meal-list">{filteredMeals.length?filteredMeals.map(m=><MealRow key={m.id} meal={m} onEdit={meal=>setMealModal(meal)} onDelete={removeMeal}/>):<div className="empty-state"><div className="placeholder-icon"><Utensils size={25}/></div><h3>No meals found</h3><p>Try another date or filter, or add a meal to your journal.</p><button className="primary-btn" onClick={openAdd}><Plus size={16}/> Add your first meal</button></div>}</div><div className="list-summary">Showing {filteredMeals.length} of {meals.length} saved meal entries</div></section>}

        {active==='Nutrition'&&<><section className="nutrition-summary-grid"><StatCard icon={Flame} title="CALORIES TODAY" value={totals.calories.toLocaleString()} unit=" kcal" color="orange" subtitle={`${remaining.toLocaleString()} kcal remaining`}/><StatCard icon={Activity} title="PROTEIN TODAY" value={totals.protein} unit=" g" color="green" subtitle={`Goal: ${goals.protein} g`}/><StatCard icon={Leaf} title="CARBS TODAY" value={totals.carbs} unit=" g" color="purple" subtitle={`Goal: ${goals.carbs} g`}/><StatCard icon={Droplets} title="FAT TODAY" value={totals.fat} unit=" g" color="blue" subtitle={`Goal: ${goals.fat} g`}/></section><section className="nutrition-grid"><article className="card nutrition-card"><div className="section-heading"><div><span className="card-kicker">DAILY TARGETS</span><h2>Today's nutrition balance</h2></div><span className="date-label">{prettyDate(todayKey())}</span></div><MacroBar label="Protein" amount={totals.protein} goal={goals.protein} color="protein"/><MacroBar label="Carbohydrates" amount={totals.carbs} goal={goals.carbs} color="carbs"/><MacroBar label="Fat" amount={totals.fat} goal={goals.fat} color="fat"/><div className="nutrition-note">Nutrition values are based on the meals you have logged. Estimates may vary by ingredients and portion size.</div></article><article className="card nutrition-card"><div className="section-heading"><div><span className="card-kicker">LAST 7 DAYS</span><h2>Calorie history</h2></div></div><div className="history-chart">{weekData.map((d,i)=><div className="history-col" key={d.key}><strong>{d.calories||'—'}</strong><div className="history-track"><span style={{height:`${Math.max(3,Math.min(d.calories/Math.max(goals.calories,1)*100,100))}%`}}/></div><small>{d.label}</small></div>)}</div><div className="chart-caption"><span><i className="legend-dot green-dot"/> Daily calories</span><span>Target: {goals.calories} kcal</span></div></article></section><article className="card history-table-card"><div className="section-heading"><div><span className="card-kicker">RECENT RECORDS</span><h2>Nutrition history</h2></div><button className="text-btn" onClick={()=>setActive('My Meals')}>View meals <ChevronRight size={15}/></button></div><div className="history-table"><div className="history-table-row history-head"><span>Date</span><span>Meals</span><span>Calories</span><span>Protein</span><span>Carbs</span><span>Fat</span></div>{[...new Set(meals.map(m=>m.date))].sort((a,b)=>b.localeCompare(a)).slice(0,7).map(date=>{const group=meals.filter(m=>m.date===date),t=totalsFor(group);return <div className="history-table-row" key={date}><span>{prettyDate(date)}</span><span>{group.length}</span><span>{t.calories} kcal</span><span>{t.protein} g</span><span>{t.carbs} g</span><span>{t.fat} g</span></div>})}{!meals.length&&<div className="empty-search">Your nutrition history will appear here after you log meals.</div>}</div></article></>}

        {active==='My Goals'&&<section className="card settings-card"><div className="section-heading"><div><span className="card-kicker">PERSONAL TARGETS</span><h2>Set your daily goals</h2></div><div className="metric-icon green"><Target size={20}/></div></div><p className="settings-intro">Set nutrition targets that match your routine. Your dashboard and nutrition page will update automatically.</p><form onSubmit={e=>{e.preventDefault();updateGoals(goalForm);notify('Your goals have been saved.')}}><div className="goal-form-grid"><label>Daily calories (kcal)<input type="number" min="500" max="10000" value={goalForm.calories} onChange={e=>setGoalForm({...goalForm,calories:Number(e.target.value)})} required/></label><label>Protein (g)<input type="number" min="0" max="1000" value={goalForm.protein} onChange={e=>setGoalForm({...goalForm,protein:Number(e.target.value)})} required/></label><label>Carbohydrates (g)<input type="number" min="0" max="1000" value={goalForm.carbs} onChange={e=>setGoalForm({...goalForm,carbs:Number(e.target.value)})} required/></label><label>Fat (g)<input type="number" min="0" max="1000" value={goalForm.fat} onChange={e=>setGoalForm({...goalForm,fat:Number(e.target.value)})} required/></label><label>Target weight (kg)<input type="number" min="20" max="400" step="0.1" value={goalForm.weight} onChange={e=>setGoalForm({...goalForm,weight:e.target.value})} placeholder="e.g. 65"/></label><label>Goal type<select value={goalForm.weightGoal} onChange={e=>setGoalForm({...goalForm,weightGoal:e.target.value})}><option value="Maintain weight">Maintain weight</option><option value="Lose weight">Lose weight</option><option value="Gain weight">Gain weight</option></select></label></div><div className="modal-actions"><button className="primary-btn" type="submit"><Save size={16}/> Save goals</button></div></form></section>}

        {active==='Settings'&&<section className="card settings-card"><div className="section-heading"><div><span className="card-kicker">PREFERENCES</span><h2>Application settings</h2></div><div className="metric-icon green"><SettingsIcon size={20}/></div></div><p className="settings-intro">Manage your local SNAPIT profile and food journal preferences.</p><form onSubmit={e=>{e.preventDefault();updateSettings(settings);notify('Settings saved.')}}><div className="goal-form-grid"><label>Display name<input value={settings.name} onChange={e=>updateSettings({...settings,name:e.target.value})} required/></label><label>Daily reminder<select value={settings.reminder} onChange={e=>updateSettings({...settings,reminder:e.target.value})}><option>Off</option><option>Morning</option><option>Afternoon</option><option>Evening</option></select></label><label>Units<select value={settings.units} onChange={e=>updateSettings({...settings,units:e.target.value})}><option value="Metric">Metric (kg, g)</option><option value="Imperial">Imperial (lb, oz)</option></select></label><label>Start of week<select value={settings.weekStart} onChange={e=>updateSettings({...settings,weekStart:e.target.value})}><option value="Monday">Monday</option><option value="Sunday">Sunday</option></select></label></div><div className="modal-actions"><button className="primary-btn" type="submit"><Save size={16}/> Save settings</button></div></form><div className="settings-divider"/><div className="danger-zone"><div><strong>Reset demo data</strong><p>Restore the sample meals, goals and settings stored in this browser.</p></div><button className="secondary-btn danger-outline" onClick={()=>setShowReset(true)}><RotateCcw size={15}/> Reset data</button></div></section>}

        {active==='Food Scanner'&&<section className="scanner-page-grid"><article className="card scanner-workspace"><div className="section-heading"><div><span className="card-kicker">SNAPIT FOOD SCANNER</span><h2>Scan your food</h2></div><div className="metric-icon green"><Camera size={20}/></div></div><p className="settings-intro">Upload or capture a food photo. This frontend demo returns a sample estimate; real AI recognition will be connected in a later backend phase.</p><input ref={fileRef} className="hidden-file" type="file" accept="image/*" capture="environment" onChange={e=>handleScanFile(e.target.files?.[0])}/>{scannerFile?<div className="image-preview"><img src={URL.createObjectURL(scannerFile)} alt="Selected food preview"/><button className="secondary-btn" onClick={()=>{setScannerFile(null);setScanResult(null)}} type="button">Remove image</button></div>:<button className="upload-zone" onClick={()=>fileRef.current?.click()} type="button"><Upload size={26}/><strong>Choose a food photo</strong><span>JPG, PNG or WEBP · Use your camera or upload an image</span></button>}{scannerFile&&!scanResult&&<button className="primary-btn scan-action" onClick={runMockScan}><Zap size={16}/> Estimate nutrition (demo)</button>}{scanResult&&<div className="scan-result"><div className="section-heading"><h3>Sample recognition result</h3><span className="count-badge">Review before saving</span></div><div className="scan-food-name"><ImageIcon size={18}/><strong>{scanResult.name}</strong></div><div className="scan-macro-grid"><span><strong>{scanResult.calories}</strong> kcal</span><span><strong>{scanResult.protein}g</strong> protein</span><span><strong>{scanResult.carbs}g</strong> carbs</span><span><strong>{scanResult.fat}g</strong> fat</span></div><button className="primary-btn" onClick={saveScan}><Plus size={16}/> Save to meal journal</button></div>}</article><aside className="scanner-info-card"><div className="scanner-icon"><Zap size={22}/></div><h3>How scanning works</h3><ol><li>Capture or upload a clear food image.</li><li>Review the estimated food and nutrition.</li><li>Confirm and save it to your meal journal.</li></ol><p><strong>Demo limitation:</strong> The current estimate is a fixed sample result, not actual image analysis.</p></aside></section>}

        <footer>© 2026 SNAPIT <span>Made for healthier everyday choices.</span><span className="footer-status"><i/> Local data · Saved in this browser</span></footer>
      </div>
    </main>
    {notice&&<div className="toast"><Check size={17}/>{notice}<button onClick={()=>setNotice('')}><X size={16}/></button></div>}
    {mealModal&&<MealForm initial={mealModal.id?mealModal:null} onSave={saveMeal} onClose={()=>setMealModal(null)}/>}
    {showReset&&<div className="modal-backdrop"><div className="add-modal"><div className="modal-heading"><h2>Reset SNAPIT data?</h2><button className="icon-btn" onClick={()=>setShowReset(false)}><X size={19}/></button></div><p className="modal-desc">This replaces your current browser data with the original sample meals and default targets.</p><div className="modal-actions"><button className="secondary-btn" onClick={()=>setShowReset(false)}>Cancel</button><button className="primary-btn danger-button" onClick={()=>{resetData();setGoalForm({calories:2200,protein:120,carbs:250,fat:70,weight:'65',weightGoal:'Maintain weight'});setShowReset(false);notify('Demo data restored.')}}>Reset data</button></div></div></div>}
  </div>;
}
export default App;
