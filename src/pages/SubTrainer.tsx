import { useEffect, useMemo, useState } from 'react';
import { mikesWay, subs, type Sub } from '../data/subMenu';
import './sub-trainer.css';

type Mode = 'cold' | 'hot' | 'mixed';
type Exercise = 'build' | 'identify';
type Round = { sub: Sub; options: string[]; choices: Sub[] };
const STORAGE_KEY = 'sub-trainer-stats-v1';

function makeRound(mode: Mode, previous?: string, target?: Sub): Round {
  const pool = subs.filter(sub => mode === 'mixed' || sub.type === mode);
  const candidates = pool.filter(sub => sub.id !== previous);
  const sub = target ?? candidates[Math.floor(Math.random() * candidates.length)] ?? pool[0];
  const allIngredients = [...new Set(pool.flatMap(item => item.ingredients))];
  const distractors = allIngredients.filter(item => !sub.ingredients.includes(item)).sort(() => Math.random() - 0.5).slice(0, Math.max(5, 9 - sub.ingredients.length));
  const otherSubs = pool.filter(item => item.id !== sub.id).sort(() => Math.random() - 0.5).slice(0, 3);
  return { sub, options: [...sub.ingredients, ...distractors].sort(() => Math.random() - 0.5), choices: [sub, ...otherSubs].sort(() => Math.random() - 0.5) };
}

function readBest() {
  try { return Number(localStorage.getItem(STORAGE_KEY) || 0); } catch { return 0; }
}

export default function SubTrainer() {
  const [mode, setMode] = useState<Mode>('cold');
  const [exercise, setExercise] = useState<Exercise>('build');
  const [round, setRound] = useState<Round>(() => makeRound('cold'));
  const [selected, setSelected] = useState<string[]>([]);
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(readBest);
  const [roundNumber, setRoundNumber] = useState(1);
  const [practice, setPractice] = useState(false);
  const [view, setView] = useState<'play' | 'study'>('play');
  const [studyMode, setStudyMode] = useState<'cold' | 'hot'>('cold');
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);

  const buildCorrect = useMemo(() => selected.length === round.sub.ingredients.length && round.sub.ingredients.every(item => selected.includes(item)), [selected, round]);
  const correct = exercise === 'build' ? buildCorrect : selectedSubId === round.sub.id;
  const progress = Math.min(100, ((roundNumber - 1) % 10) * 10);
  const studySubs = subs.filter(sub => sub.type === studyMode && `${sub.number ?? ''} ${sub.name} ${sub.ingredients.join(' ')}`.toLowerCase().includes(search.toLowerCase()));

  useEffect(() => {
    document.title = "Mike's Way SubTrainer";
    return () => { document.title = "Mike's Way SubTrainer"; };
  }, []);

  function setMenuMode(next: Mode) {
    setMode(next); setRound(makeRound(next)); setSelected([]); setSelectedSubId(null); setChecked(false); setRoundNumber(1); setScore(0); setStreak(0);
  }

  function setExerciseMode(next: Exercise) {
    setExercise(next); setSelected([]); setSelectedSubId(null); setChecked(false);
  }

  function toggleIngredient(ingredient: string) {
    if (checked) return;
    setSelected(current => current.includes(ingredient) ? current.filter(item => item !== ingredient) : [...current, ingredient]);
  }

  function checkAnswer() {
    if (checked || (exercise === 'build' ? selected.length === 0 : !selectedSubId)) return;
    setChecked(true);
    if (correct) {
      setScore(value => value + 100 + streak * 10);
      setStreak(value => value + 1);
      const nextBest = Math.max(best, score + 100 + streak * 10);
      setBest(nextBest);
      try { localStorage.setItem(STORAGE_KEY, String(nextBest)); } catch { /* local progress is optional */ }
    } else setStreak(0);
  }

  function nextRound() {
    setRound(makeRound(mode, round.sub.id)); setSelected([]); setSelectedSubId(null); setChecked(false); setRoundNumber(value => value + 1);
  }

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: 'Sub Trainer', text: 'Practice the Jersey Mike’s menu with me.', url });
      else { await navigator.clipboard.writeText(url); setCopied(true); window.setTimeout(() => setCopied(false), 1800); }
    } catch { /* sharing was dismissed */ }
  }

  return <main className="trainer-page">
    <header className="trainer-topbar"><a className="trainer-brand" href="/"><span className="brand-mark">S</span><span>MIKE'S WAY <span className="brand-red">SUBTRAINER</span></span></a><div className="top-actions"><span className="saved-label"><i /> Progress saved on this device</span><button className="share-button" onClick={share}>{copied ? 'Link copied' : '↗ Share'}</button></div></header>
    <div className="trainer-content">
      <section className="trainer-hero"><div className="hero-copy"><div className="eyebrow"><span /> YOUR FIRST SHIFT STARTS HERE</div><h1>Know every sub.<br/><em>Own the line.</em></h1><p>Build the sandwiches from memory. Get faster with every round.</p><div className="hero-note"><span>✳</span><span><b>Quick tip</b><br/>Pick a menu to start. Tap ingredients to add or remove them.</span></div></div><div className="hero-art" aria-hidden="true"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="sandwich-emoji">🥪</div><span className="float-tag tag-top">FRESH SLICED</span><span className="float-tag tag-bottom">MADE RIGHT</span><span className="sparkle sparkle-a">✳</span><span className="sparkle sparkle-b">✦</span></div></section>

      <section className="trainer-board">
        <div className="view-switch" role="tablist" aria-label="Trainer view"><button role="tab" aria-selected={view==='play'} className={view==='play'?'selected':''} onClick={()=>setView('play')}>⚡ Play</button><button role="tab" aria-selected={view==='study'} className={view==='study'?'selected':''} onClick={()=>setView('study')}>▤ Study the menu</button></div>
        {view === 'study' ? <section className="study-view"><div className="board-head study-heading"><div><div className="section-kicker">THE FULL LINEUP</div><h2>Learn the menu</h2><p>Browse each sub and its listed ingredients. Tap a card to flip it.</p></div><a className="official-link" href={`https://www.jerseymikes.com/menu/${studyMode}-subs`} target="_blank" rel="noreferrer">Official {studyMode} menu ↗</a></div>
          <div className="study-controls"><div className="study-tabs"><button className={studyMode==='cold'?'active':''} onClick={()=>{setStudyMode('cold');setSearch('')}}>❄ Cold <span>15</span></button><button className={studyMode==='hot'?'active':''} onClick={()=>{setStudyMode('hot');setSearch('')}}>♨ Hot <span>10</span></button></div><label className="study-search"><span>⌕</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Find a sub or ingredient"/><kbd>⌘ K</kbd></label></div>
          <div className="study-grid">{studySubs.map(sub=><details className={`study-card ${sub.type}`} key={sub.id}><summary><span className="study-card-number">{sub.number?`#${sub.number}`:'✳'}</span><span className="study-card-title"><b>{sub.name}</b><small>{sub.ingredients.length} build {sub.ingredients.length===1?'item':'items'}</small></span><span className="study-card-caret">⌄</span></summary><div className="study-card-content"><div className="study-ingredient-list">{sub.ingredients.map(item=><span key={item}><i/> {item}</span>)}</div>{sub.fillingDetails&&<div className="prepared-filling"><b>Inside the prepared chicken salad</b><span>{sub.fillingDetails.join(' · ')}</span><small>These are mixed into the filling, not added separately when building the sub.</small></div>}{sub.hint&&<small className="study-note">ⓘ {sub.hint}</small>}<button className="study-practice" onClick={()=>{setMenuMode(sub.type);setRound(makeRound(sub.type, undefined, sub));setSelected([]);setSelectedSubId(null);setChecked(false);setView('play')}}>Practice this sub →</button></div></details>)}</div>
          <div className="study-mikes-way"><span>✳</span><div><b>Mike’s Way finish</b><p>{mikesWay.join(' · ')}</p><small>Learn the standard cold sub finish; customer modifications may vary.</small></div></div>
          <button className="study-start" onClick={()=>setView('play')}>Ready? Start a round <span>→</span></button>
        </section> : <div className="play-view"><div className="board-head"><div><div className="section-kicker">PICK YOUR ROUND</div><h2>What are we making?</h2></div><label className="practice-toggle"><input type="checkbox" checked={practice} onChange={e => setPractice(e.target.checked)}/><span className="toggle-track"/><span>Practice mode</span></label></div>
        <div className="mode-tabs"><button className={mode==='cold'?'active':''} onClick={()=>setMenuMode('cold')}><span className="mode-icon cold-icon">❄</span><span><b>Cold subs</b><small>15 sandwiches</small></span><span className="mode-arrow">↗</span></button><button className={mode==='hot'?'active':''} onClick={()=>setMenuMode('hot')}><span className="mode-icon hot-icon">♨</span><span><b>Hot subs</b><small>10 sandwiches</small></span><span className="mode-arrow">↗</span></button><button className={mode==='mixed'?'active':''} onClick={()=>setMenuMode('mixed')}><span className="mode-icon mixed-icon">✳</span><span><b>Mix it up</b><small>All the subs</small></span><span className="mode-arrow">↗</span></button></div>

        <div className="exercise-switch" role="group" aria-label="Choose an exercise"><button className={exercise==='build'?'active':''} onClick={()=>setExerciseMode('build')}><span className="exercise-symbol">▱</span><span><b>Build a sub</b><small>Choose the ingredients</small></span></button><button className={exercise==='identify'?'active':''} onClick={()=>setExerciseMode('identify')}><span className="exercise-symbol">⌕</span><span><b>Name that sub</b><small>Identify it from the build</small></span></button></div>

        <div className="round-meta"><span>ROUND {String(roundNumber).padStart(2,'0')}</span><span className="round-progress"><i style={{width:`${progress || 10}%`}}/></span><span>{score.toLocaleString()} PTS</span></div>
        {exercise === 'identify' ? <section className="identify-panel"><div className="identify-top"><div><div className="section-kicker">NAME THAT SUB</div><h3>Which sub has this build?</h3><p>Read the ingredients, then choose the matching menu sub.</p></div><span className={`category-badge ${round.sub.type}`}>{round.sub.type==='cold'?'❄ COLD':'♨ HOT'}</span></div><div className="identify-ingredients"><span className="identify-label">INGREDIENTS</span><div className="identify-chips">{round.sub.ingredients.map(item=><span className="identify-chip" key={item}><i/> {item}</span>)}</div>{round.sub.hint&&<small className="identify-hint">ⓘ {round.sub.hint}</small>}</div><div className="identify-choice-heading"><span>YOUR ANSWER</span><small>Choose one</small></div><div className="sub-choice-grid">{round.choices.map(choice=><button key={choice.id} disabled={checked} onClick={()=>setSelectedSubId(choice.id)} className={`sub-choice ${selectedSubId===choice.id?'chosen':''} ${checked&&choice.id===round.sub.id?'choice-correct':''} ${checked&&selectedSubId===choice.id&&choice.id!==round.sub.id?'choice-wrong':''}`}><span className="sub-choice-number">{choice.number?`#${choice.number}`:'✳'}</span><span className="sub-choice-name">{choice.name}</span><span className="sub-choice-mark">{checked&&choice.id===round.sub.id?'✓':selectedSubId===choice.id?'●':''}</span></button>)}</div>{checked&&<div className={`answer-feedback ${correct?'good':'try-again'}`}><b>{correct?`Correct! ${round.sub.name} +${100+(streak-1)*10} points`:`The answer is ${round.sub.name}.`}</b><span>{correct?'You recognized the build. Read it once more to lock it in.':'Take a moment to connect this ingredient combination with the sub name.'}</span></div>}<div className="build-actions">{!checked?<button className="check-button" onClick={checkAnswer} disabled={!selectedSubId}>Check my answer <span>→</span></button>:<button className="check-button" onClick={nextRound}>Next sub <span>→</span></button>}<span className="streak-label">🔥 {streak} streak</span></div></section> : <div className="build-exercise"><div className="game-grid"><section className="build-panel"><div className="build-header"><div><div className="section-kicker">BUILD THE SUB</div><h3>{round.sub.number ? <span className="sub-number">#{round.sub.number}</span> : null}{round.sub.name}</h3></div><span className={`category-badge ${round.sub.type}`}>{round.sub.type==='cold'?'❄ COLD':'♨ HOT'}</span></div><p className="build-prompt">Select every ingredient in the standard build.</p>
          <div className={`drop-zone ${checked ? correct?'success':'miss' : ''}`}><div className="drop-label"><span>YOUR BUILD</span><span>{selected.length} SELECTED</span></div><div className="selected-chips">{selected.length ? selected.map(item=><button key={item} className={`ingredient-chip ${checked ? round.sub.ingredients.includes(item)?'chip-correct':'chip-wrong' : ''}`} onClick={()=>toggleIngredient(item)}>{item}{!checked&&<span>×</span>}</button>) : <span className="drop-placeholder">Tap or drag ingredients here <b>↓</b></span>}</div></div>
          {checked && <div className={`answer-feedback ${correct?'good':'try-again'}`}><b>{correct?'Nailed it! +'+(100+(streak-1)*10)+' points':'Not quite — check the build.'}</b><span>{correct?'That’s the standard build.':'Green shows what you needed; red shows an extra pick.'}</span></div>}
          {round.sub.hint&&<p className="location-hint">ⓘ {round.sub.hint}</p>}
          <div className="build-actions">{!checked?<button className="check-button" onClick={checkAnswer} disabled={!selected.length}>Check my build <span>→</span></button>:<button className="check-button" onClick={nextRound}>Next sub <span>→</span></button>}<span className="streak-label">🔥 {streak} streak</span></div>
        </section>
        <section className="ingredient-panel"><div className="ingredient-head"><div><div className="section-kicker">INGREDIENT TRAY</div><h3>Build your answer</h3></div><span>{round.options.length} ITEMS</span></div><div className="ingredient-tray">{round.options.map((item,index)=><button key={item} draggable={!checked} onDragStart={e=>e.dataTransfer.setData('text/plain',item)} onClick={()=>toggleIngredient(item)} className={`ingredient-option ${selected.includes(item)?'picked':''} ${checked&&round.sub.ingredients.includes(item)?'answer-option':''} ${checked&&selected.includes(item)&&!round.sub.ingredients.includes(item)?'wrong-option':''}`}><span className="ingredient-dot" style={{'--dot':['#db674a','#91a35b','#d6ac64','#8f7a9c','#638c9a'][index%5]} as React.CSSProperties}/>{item}<span className="option-mark">{selected.includes(item)?'✓':'+'}</span></button>)}</div><div className="tray-hint">Tap or drag · every option appears on a menu sub</div></section></div>
        <div className="learn-strip"><span className="learn-icon">✳</span><span><b>One more thing: Mike’s Way</b><small>{mikesWay.join(' · ')}. Practice this finish separately from the base build.</small></span><span className="learn-arrow">↓</span></div></div>}</div>}
      </section>
      <section className="score-row"><div className="score-card"><span className="score-symbol">✦</span><div><small>YOUR SCORE</small><b>{score.toLocaleString()} <i>pts</i></b></div></div><div className="score-card"><span className="score-symbol flame">♨</span><div><small>CURRENT STREAK</small><b>{streak} <i>{streak===1?'sub':'subs'}</i></b></div></div><div className="score-card"><span className="score-symbol star">★</span><div><small>PERSONAL BEST</small><b>{best.toLocaleString()} <i>pts</i></b></div></div><button className="reset-button" onClick={()=>{setScore(0);setStreak(0);setRoundNumber(1);setRound(makeRound(mode));setChecked(false);setSelected([]);setSelectedSubId(null)}}>↻ <span>Reset round</span></button></section>
      <footer className="trainer-footer"><span>Made for your next shift. <b>Keep it fresh.</b></span><div><a href="https://www.jerseymikes.com/menu/cold-subs" target="_blank" rel="noreferrer">Cold menu ↗</a><a href="https://www.jerseymikes.com/menu/hot-subs" target="_blank" rel="noreferrer">Hot menu ↗</a></div><span className="footer-disclaimer">Independent study tool · Not affiliated with Jersey Mike’s</span></footer>
    </div>
  </main>;
}

