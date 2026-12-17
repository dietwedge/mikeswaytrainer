import { useEffect, useMemo, useState } from 'react';
import { mikesWay, subs, type Sub } from '../data/subMenu';
import './sub-trainer.css';

type Mode = 'cold' | 'hot' | 'mixed';
type Exercise = 'build' | 'identify' | 'mikes-way';
type Round = { sub: Sub; options: string[]; choices: Sub[] };
type ReviewProgress = Record<string, { misses: number; correctStreak: number }>;
const STORAGE_KEY = 'sub-trainer-stats-v1';
const REVIEW_STORAGE_KEY = 'sub-trainer-review-v1';
const ENTRY_STORAGE_KEY = 'sub-trainer-mikes-way-check-v1';
const ENTRY_BUTTONS_STORAGE_KEY = 'sub-trainer-mikes-way-buttons-v1';
const MIKE_WAY_SEQUENCE = ['Onions', 'Lettuce', 'Tomato', 'Vinegar', 'Oil', 'Oregano', 'Salt'];
const MIKE_WAY_BUTTONS = ['Onions', 'Lettuce', 'Tomato', 'Vinegar', 'Oil', 'Oregano', 'Salt'];

function getShuffledMikeWayButtons() {
  const shuffled = [...MIKE_WAY_BUTTONS];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  try {
    const previous = JSON.parse(sessionStorage.getItem(ENTRY_BUTTONS_STORAGE_KEY) || 'null') as string[] | null;
    if (previous?.length === shuffled.length && shuffled.every((item, index) => item === previous[index])) {
      [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
    }
  } catch { /* session storage is optional */ }
  return shuffled;
}

function readReviewProgress(): ReviewProgress {
  try {
    const saved = JSON.parse(localStorage.getItem(REVIEW_STORAGE_KEY) || '{}') as ReviewProgress;
    return saved && typeof saved === 'object' ? saved : {};
  } catch { return {}; }
}

function makeRound(mode: Mode, previous?: string, target?: Sub, exercise: Exercise = 'build', reviewProgress: ReviewProgress = {}): Round {
  const pool = subs.filter(sub => mode === 'mixed' || sub.type === mode);
  const candidates = pool.filter(sub => sub.id !== previous);
  const weightedCandidates = candidates.map(sub => ({
    sub,
    weight: 1 + (reviewProgress[sub.id]?.misses ?? 0) * Math.max(0, 3 - (reviewProgress[sub.id]?.correctStreak ?? 0)),
  }));
  const totalWeight = weightedCandidates.reduce((sum, item) => sum + item.weight, 0);
  let randomWeight = Math.random() * totalWeight;
  const weightedPick = weightedCandidates.find(item => (randomWeight -= item.weight) < 0)?.sub;
  const sub = target ?? weightedPick ?? candidates[0] ?? pool[0];
  const allIngredients = [...new Set(pool.flatMap(item => item.ingredients))];
  const expectedIngredients = exercise === 'mikes-way' ? mikesWay : sub.ingredients;
  const distractors = allIngredients.filter(item => !expectedIngredients.includes(item) && !(exercise === 'mikes-way' && item === 'Tomato')).sort(() => Math.random() - 0.5).slice(0, exercise === 'mikes-way' ? 5 : Math.max(5, 9 - sub.ingredients.length));
  const otherSubs = pool.filter(item => item.id !== sub.id).sort(() => Math.random() - 0.5).slice(0, 3);
  return { sub, options: [...expectedIngredients, ...distractors].sort(() => Math.random() - 0.5), choices: [sub, ...otherSubs].sort(() => Math.random() - 0.5) };
}

function readBest() {
  try { return Number(localStorage.getItem(STORAGE_KEY) || 0); } catch { return 0; }
}

function profileHref(subId: string) {
  const params = new URLSearchParams(window.location.search);
  params.set('sub', subId);
  return `${window.location.pathname}?${params.toString()}`;
}

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
  const remainder = (seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remainder}`;
}

export default function SubTrainer() {
  const [mode, setMode] = useState<Mode>('cold');
  const [exercise, setExercise] = useState<Exercise>('build');
  const [reviewProgress, setReviewProgress] = useState<ReviewProgress>(readReviewProgress);
  const [round, setRound] = useState<Round>(() => makeRound('cold', undefined, undefined, 'build', readReviewProgress()));
  const [selected, setSelected] = useState<string[]>([]);
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(readBest);
  const [roundNumber, setRoundNumber] = useState(1);
  const [sessionLength, setSessionLength] = useState(5);
  const [correctCount, setCorrectCount] = useState(0);
  const [missedSubIds, setMissedSubIds] = useState<string[]>([]);
  const [missedMikeWay, setMissedMikeWay] = useState(false);
  const [sessionFinished, setSessionFinished] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [reviewQueue, setReviewQueue] = useState<Sub[]>([]);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [reviewingMissed, setReviewingMissed] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [view, setView] = useState<'play' | 'study'>('play');
  const [studyMode, setStudyMode] = useState<'cold' | 'hot'>('cold');
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);
  const [profileSubId, setProfileSubId] = useState(() => new URLSearchParams(window.location.search).get('sub'));
  const [entryUnlocked, setEntryUnlocked] = useState(() => {
    try { return sessionStorage.getItem(ENTRY_STORAGE_KEY) === 'complete'; } catch { return false; }
  });
  const [entryButtons, setEntryButtons] = useState<string[]>(getShuffledMikeWayButtons);
  const [entryProgress, setEntryProgress] = useState<string[]>([]);
  const [entryError, setEntryError] = useState(false);

  const profileSub = subs.find(sub => sub.id === profileSubId);
  const buildCorrect = useMemo(() => selected.length === round.sub.ingredients.length && round.sub.ingredients.every(item => selected.includes(item)), [selected, round]);
  const expectedIngredients = exercise === 'mikes-way' ? mikesWay : round.sub.ingredients;
  const mikesWayCorrect = selected.length === mikesWay.length && mikesWay.every(item => selected.includes(item));
  const correct = exercise === 'build' ? buildCorrect : exercise === 'identify' ? selectedSubId === round.sub.id : mikesWayCorrect;
  const progress = Math.min(100, Math.round((roundNumber / sessionLength) * 100));
  const isFinalRound = reviewingMissed ? reviewIndex >= reviewQueue.length - 1 : roundNumber >= sessionLength;
  const studySubs = subs.filter(sub => sub.type === studyMode && `${sub.number ?? ''} ${sub.name} ${sub.ingredients.join(' ')}`.toLowerCase().includes(search.toLowerCase()));

  useEffect(() => {
    document.title = profileSub ? `${profileSub.name} | Mike's Way SubTrainer` : "Mike's Way SubTrainer";
  }, [profileSub]);

  useEffect(() => {
    try { sessionStorage.setItem(ENTRY_BUTTONS_STORAGE_KEY, JSON.stringify(entryButtons)); } catch { /* session storage is optional */ }
  }, [entryButtons]);

  useEffect(() => {
    if (startedAt === null || sessionFinished) return;
    const updateElapsed = () => setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
    updateElapsed();
    const timer = window.setInterval(updateElapsed, 1000);
    return () => window.clearInterval(timer);
  }, [startedAt, sessionFinished]);

  useEffect(() => {
    const syncProfileFromUrl = () => setProfileSubId(new URLSearchParams(window.location.search).get('sub'));
    window.addEventListener('popstate', syncProfileFromUrl);
    return () => window.removeEventListener('popstate', syncProfileFromUrl);
  }, []);

  function openProfile(sub: Sub) {
    window.history.pushState({ subId: sub.id }, '', profileHref(sub.id));
    setProfileSubId(sub.id);
  }

  function closeProfile() {
    const params = new URLSearchParams(window.location.search);
    params.delete('sub');
    const query = params.toString();
    window.history.pushState({}, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
    setProfileSubId(null);
  }

  function practiceSub(sub: Sub) {
    const nextMode = mode === 'mixed' ? 'mixed' : sub.type;
    startSession(nextMode, exercise === 'mikes-way' ? 'build' : exercise, sessionLength, sub);
    setView('play');
    closeProfile();
  }

  function resetMikeWayCheckIn() {
    try { sessionStorage.removeItem(ENTRY_STORAGE_KEY); } catch { /* session storage is optional */ }
    setEntryButtons(getShuffledMikeWayButtons());
    setEntryProgress([]);
    setEntryError(false);
    setEntryUnlocked(false);
  }

  function chooseEntryIngredient(ingredient: string) {
    const expected = MIKE_WAY_SEQUENCE[entryProgress.length];
    if (ingredient !== expected) {
      setEntryProgress([]);
      setEntryError(true);
      return;
    }
    const nextProgress = [...entryProgress, ingredient];
    setEntryProgress(nextProgress);
    setEntryError(false);
    if (nextProgress.length === MIKE_WAY_SEQUENCE.length) {
      try { sessionStorage.setItem(ENTRY_STORAGE_KEY, 'complete'); } catch { /* session storage is optional */ }
      setEntryUnlocked(true);
    }
  }

  function startSession(nextMode: Mode = mode, nextExercise: Exercise = exercise, length = sessionLength, target?: Sub) {
    if (nextMode === 'hot' && nextExercise === 'mikes-way') nextExercise = 'build';
    setMode(nextMode); setExercise(nextExercise); setSessionLength(length);
    setRound(makeRound(nextMode, undefined, target, nextExercise, reviewProgress));
    setSelected([]); setSelectedSubId(null); setChecked(false); setRoundNumber(1);
    setCorrectCount(0); setMissedSubIds([]); setMissedMikeWay(false); setSessionFinished(false);
    setStartedAt(null); setElapsedSeconds(0);
    setReviewQueue([]); setReviewIndex(0); setReviewingMissed(false);
    setScore(0); setStreak(0);
  }

  function setMenuMode(next: Mode) {
    startSession(next, exercise, sessionLength);
  }

  function setExerciseMode(next: Exercise) {
    if (next === 'mikes-way' && mode === 'hot') return;
    startSession(mode, next, sessionLength);
  }

  function toggleIngredient(ingredient: string) {
    if (checked) return;
    setSelected(current => current.includes(ingredient) ? current.filter(item => item !== ingredient) : [...current, ingredient]);
  }

  function checkAnswer() {
    if (checked || (exercise === 'identify' ? !selectedSubId : selected.length === 0)) return;
    if (startedAt === null) setStartedAt(Date.now());
    setChecked(true);
    setCorrectCount(value => value + (correct ? 1 : 0));
    if (!correct && exercise === 'mikes-way') setMissedMikeWay(true);
    if (!correct && exercise !== 'mikes-way') setMissedSubIds(current => current.includes(round.sub.id) ? current : [...current, round.sub.id]);
    if (exercise !== 'mikes-way') {
      const previous = reviewProgress[round.sub.id] ?? { misses: 0, correctStreak: 0 };
      const nextProgress = {
        ...reviewProgress,
        [round.sub.id]: correct
          ? { ...previous, correctStreak: previous.correctStreak + 1 }
          : { misses: previous.misses + 1, correctStreak: 0 },
      };
      setReviewProgress(nextProgress);
      try { localStorage.setItem(REVIEW_STORAGE_KEY, JSON.stringify(nextProgress)); } catch { /* local review progress is optional */ }
    }
    if (correct) {
      setScore(value => value + 100 + streak * 10);
      setStreak(value => value + 1);
      const nextBest = Math.max(best, score + 100 + streak * 10);
      setBest(nextBest);
      try { localStorage.setItem(STORAGE_KEY, String(nextBest)); } catch { /* local progress is optional */ }
    } else setStreak(0);
  }

  function nextRound() {
    if (reviewingMissed) {
      const nextIndex = reviewIndex + 1;
      if (nextIndex >= reviewQueue.length) { finishSession(); return; }
      setReviewIndex(nextIndex);
      setRound(makeRound(mode, round.sub.id, reviewQueue[nextIndex], exercise, reviewProgress));
    } else {
      if (roundNumber >= sessionLength) { finishSession(); return; }
      setRound(makeRound(mode, round.sub.id, undefined, exercise, reviewProgress));
    }
    setSelected([]); setSelectedSubId(null); setChecked(false); setRoundNumber(value => value + 1);
  }

  function finishSession() {
    if (startedAt !== null) setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
    setSessionFinished(true);
  }

  function reviewMissed() {
    const queue = missedSubIds.map(id => subs.find(sub => sub.id === id)).filter((sub): sub is Sub => Boolean(sub));
    if (queue.length === 0) return;
    setMode('mixed'); setSessionLength(queue.length); setReviewQueue(queue); setReviewIndex(0); setReviewingMissed(true);
    setRound(makeRound('mixed', undefined, queue[0], exercise, reviewProgress));
    setSelected([]); setSelectedSubId(null); setChecked(false); setRoundNumber(1);
    setCorrectCount(0); setMissedSubIds([]); setMissedMikeWay(false); setSessionFinished(false); setStartedAt(null); setElapsedSeconds(0); setScore(0); setStreak(0);
  }

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: profileSub ? `${profileSub.name} | Mike's Way SubTrainer` : 'Sub Trainer', text: profileSub ? `Study the ${profileSub.name} build.` : 'Practice the Jersey Mike’s menu with me.', url });
      else { await navigator.clipboard.writeText(url); setCopied(true); window.setTimeout(() => setCopied(false), 1800); }
    } catch { /* sharing was dismissed */ }
  }

  if (!entryUnlocked) return <MikeWayCheckIn progress={entryProgress} error={entryError} buttons={entryButtons} onChoose={chooseEntryIngredient} />;
  if (profileSub) return <SubProfilePage sub={profileSub} onBack={closeProfile} onPractice={practiceSub} onShare={share} copied={copied} />;

  return <main className="trainer-page">
    <header className="trainer-topbar"><a className="trainer-brand" href="/"><span className="brand-mark">S</span><span>MIKE'S WAY <span className="brand-red">SUBTRAINER</span></span></a><div className="top-actions"><span className="saved-label"><i /> Progress saved on this device</span><button className="share-button" onClick={share}>{copied ? 'Link copied' : '↗ Share'}</button></div></header>
    <div className="trainer-content">
      <section className="trainer-hero"><div className="hero-copy"><div className="eyebrow"><span /> YOUR FIRST SHIFT STARTS HERE</div><h1>Know every sub.<br/><em>Own the line.</em></h1><p>Practice the menu. Get sharper with every round.</p><div className="hero-note"><span>✳</span><span><b>Quick tip</b><br/>Choose a build challenge, identify a sub, or recall Mike’s Way.</span></div></div><div className="hero-art" aria-hidden="true"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="sandwich-emoji">🥪</div><span className="float-tag tag-top">FRESH SLICED</span><span className="float-tag tag-bottom">MADE RIGHT</span><span className="sparkle sparkle-a">✳</span><span className="sparkle sparkle-b">✦</span></div></section>

      <section className="trainer-board">
        <div className="trainer-view-row"><div className="view-switch" role="tablist" aria-label="Trainer view"><button role="tab" aria-selected={view==='play'} className={view==='play'?'selected':''} onClick={()=>setView('play')}>⚡ Play</button><button role="tab" aria-selected={view==='study'} className={view==='study'?'selected':''} onClick={()=>setView('study')}>▤ Study the menu</button></div><button className="repeat-check-in" onClick={resetMikeWayCheckIn}>Practice Mike’s Way ↻</button></div>
        {view === 'study' ? <section className="study-view"><div className="board-head study-heading"><div><div className="section-kicker">THE FULL LINEUP</div><h2>Learn the menu</h2><p>Browse each sub and its listed ingredients. Tap a card to flip it.</p></div><a className="official-link" href={`https://www.jerseymikes.com/menu/${studyMode}-subs`} target="_blank" rel="noreferrer">Official {studyMode} menu ↗</a></div>
          <div className="study-controls"><div className="study-tabs"><button className={studyMode==='cold'?'active':''} onClick={()=>{setStudyMode('cold');setSearch('')}}>❄ Cold <span>15</span></button><button className={studyMode==='hot'?'active':''} onClick={()=>{setStudyMode('hot');setSearch('')}}>♨ Hot <span>10</span></button></div><label className="study-search"><span>⌕</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Find a sub or ingredient"/><kbd>⌘ K</kbd></label></div>
          <div className="study-grid">{studySubs.map(sub=><details className={`study-card ${sub.type}`} key={sub.id}><summary><span className="study-card-number">{sub.number?`#${sub.number}`:'✳'}</span><span className="study-card-title"><b>{sub.name}</b><small>{sub.ingredients.length} build {sub.ingredients.length===1?'item':'items'}</small></span><span className="study-card-caret">⌄</span></summary><div className="study-card-content"><div className="study-ingredient-list">{sub.ingredients.map(item=><span key={item}><i/> {item}</span>)}</div>{sub.fillingDetails&&<div className="prepared-filling"><b>Inside the prepared chicken salad</b><span>{sub.fillingDetails.join(' · ')}</span><small>These are mixed into the filling, not added separately when building the sub.</small></div>}{sub.hint&&<small className="study-note">ⓘ {sub.hint}</small>}<div className="study-card-actions"><button className="study-practice" onClick={()=>{startSession(sub.type,exercise,sessionLength,sub);setView('play')}}>Practice this sub →</button><a className="study-profile-link" href={profileHref(sub.id)} onClick={e=>{e.preventDefault();openProfile(sub)}}>View profile ↗</a></div></div></details>)}</div>
          <div className="study-mikes-way"><span>✳</span><div><b>Mike’s Way finish</b><p>{mikesWay.join(' · ')}</p><small>Learn the standard cold sub finish; customer modifications may vary.</small></div></div>
          <button className="study-start" onClick={()=>setView('play')}>Ready? Start a round <span>→</span></button>
        </section> : sessionFinished ? <SessionResults correctCount={correctCount} total={sessionLength} score={score} elapsedSeconds={elapsedSeconds} focusMode={focusMode} onToggleFocus={()=>setFocusMode(value=>!value)} missedSubs={missedSubIds.map(id=>subs.find(sub=>sub.id===id)).filter((sub):sub is Sub=>Boolean(sub))} missedMikeWay={missedMikeWay} onReview={reviewMissed} onRetryMikeWay={()=>startSession('cold','mikes-way',sessionLength)} onRestart={()=>startSession(mode,exercise,sessionLength)} onOpenProfile={openProfile}/> : <div className="play-view"><div className="board-head"><div><div className="section-kicker">PICK YOUR ROUND</div><h2>What are we making?</h2></div><label className="practice-toggle"><input type="checkbox" checked={focusMode} onChange={e => setFocusMode(e.target.checked)}/><span className="toggle-track"/><span>Focus mode</span></label></div>
        <div className="mode-tabs"><button className={mode==='cold'?'active':''} onClick={()=>setMenuMode('cold')}><span className="mode-icon cold-icon">❄</span><span><b>Cold subs</b><small>15 sandwiches</small></span><span className="mode-arrow">↗</span></button><button className={mode==='hot'?'active':''} onClick={()=>setMenuMode('hot')}><span className="mode-icon hot-icon">♨</span><span><b>Hot subs</b><small>10 sandwiches</small></span><span className="mode-arrow">↗</span></button><button className={mode==='mixed'?'active':''} onClick={()=>setMenuMode('mixed')}><span className="mode-icon mixed-icon">✳</span><span><b>Mix it up</b><small>All the subs</small></span><span className="mode-arrow">↗</span></button></div>

        <div className="session-controls"><span className="section-kicker">SESSION LENGTH</span><div className="session-length-picker"><button className={!reviewingMissed&&sessionLength===5?'active':''} onClick={()=>startSession(mode,exercise,5)}>5 questions</button><button className={!reviewingMissed&&sessionLength===10?'active':''} onClick={()=>startSession(mode,exercise,10)}>10 questions</button></div><span className="session-note">A short set keeps practice focused.</span></div>

        <div className="exercise-switch" role="group" aria-label="Choose an exercise"><button className={exercise==='build'?'active':''} onClick={()=>setExerciseMode('build')}><span className="exercise-symbol">▱</span><span><b>Build a sub</b><small>Choose the ingredients</small></span></button><button className={exercise==='identify'?'active':''} onClick={()=>setExerciseMode('identify')}><span className="exercise-symbol">⌕</span><span><b>Name that sub</b><small>Identify it from the build</small></span></button><button disabled={mode==='hot'} title={mode==='hot'?'Mike’s Way is a cold sub finish':''} className={`mikes-way-exercise ${exercise==='mikes-way'?'active':''}`} onClick={()=>setExerciseMode('mikes-way')}><span className="exercise-symbol">✳</span><span><b>Mike’s Way</b><small>Recall the cold finish</small></span></button></div>

        <div className="round-meta"><span>{reviewingMissed?'REVIEW':`QUESTION ${String(roundNumber).padStart(2,'0')} / ${String(sessionLength).padStart(2,'0')}`}</span><span className="round-progress"><i style={{width:`${progress}%`}}/></span>{!focusMode&&<><span>⏱ {formatTime(elapsedSeconds)}</span><span>{score.toLocaleString()} PTS</span></>}</div>
        {exercise === 'identify' ? <section className="identify-panel"><div className="identify-top"><div><div className="section-kicker">NAME THAT SUB</div><h3>Which sub has this build?</h3><p>Read the ingredients, then choose the matching menu sub.</p></div><span className={`category-badge ${round.sub.type}`}>{round.sub.type==='cold'?'❄ COLD':'♨ HOT'}</span></div><div className="identify-ingredients"><span className="identify-label">INGREDIENTS</span><div className="identify-chips">{round.sub.ingredients.map(item=><span className="identify-chip" key={item}><i/> {item}</span>)}</div>{round.sub.hint&&<small className="identify-hint">ⓘ {round.sub.hint}</small>}</div><div className="identify-choice-heading"><span>YOUR ANSWER</span><small>Choose one</small></div><div className="sub-choice-grid">{round.choices.map(choice=><button key={choice.id} disabled={checked} onClick={()=>setSelectedSubId(choice.id)} className={`sub-choice ${selectedSubId===choice.id?'chosen':''} ${checked&&choice.id===round.sub.id?'choice-correct':''} ${checked&&selectedSubId===choice.id&&choice.id!==round.sub.id?'choice-wrong':''}`}><span className="sub-choice-number">{choice.number?`#${choice.number}`:'✳'}</span><span className="sub-choice-name">{choice.name}</span><span className="sub-choice-mark">{checked&&choice.id===round.sub.id?'✓':selectedSubId===choice.id?'●':''}</span></button>)}</div>{checked&&<div className={`answer-feedback ${correct?'good':'try-again'}`}><b>{correct?'Correct! ':'The answer is '}<a href={profileHref(round.sub.id)} onClick={e=>{e.preventDefault();openProfile(round.sub)}}>{round.sub.name}</a>{correct ? (focusMode ? '' : ` +${100+(streak-1)*10} points`) : '.'}</b><span>{correct?'You recognized the build. Read it once more to lock it in.':'Take a moment to connect this ingredient combination with the sub name.'}</span></div>}<div className="build-actions">{!checked?<button className="check-button" onClick={checkAnswer} disabled={!selectedSubId}>Check my answer <span>→</span></button>:<button className="check-button" onClick={nextRound}>{isFinalRound?'See results':'Next question'} <span>→</span></button>}{!focusMode&&<span className="streak-label">🔥 {streak} streak</span>}</div></section> : <div className="build-exercise"><div className="game-grid"><section className="build-panel">{exercise==='mikes-way'?<div className="build-header"><div><div className="section-kicker">MIKE’S WAY DRILL</div><h3>What goes on a cold sub Mike’s Way?</h3></div><span className="category-badge cold">❄ COLD FINISH</span></div>:<div className="build-header"><div><div className="section-kicker">BUILD THE SUB</div><h3>{round.sub.number ? <span className="sub-number">#{round.sub.number}</span> : null}{round.sub.name}</h3></div><span className={`category-badge ${round.sub.type}`}>{round.sub.type==='cold'?'❄ COLD':'♨ HOT'}</span></div>}<p className="build-prompt">{exercise==='mikes-way'?'Select every ingredient in the standard Mike’s Way finish.':'Select every ingredient in the standard build.'}</p>
          <div className={`drop-zone ${checked ? correct?'success':'miss' : ''}`}><div className="drop-label"><span>{exercise==='mikes-way'?'YOUR MIKE’S WAY FINISH':'YOUR BUILD'}</span><span>{selected.length} SELECTED</span></div><div className="selected-chips">{selected.length ? selected.map(item=><button key={item} className={`ingredient-chip ${checked ? expectedIngredients.includes(item)?'chip-correct':'chip-wrong' : ''}`} onClick={()=>toggleIngredient(item)}>{item}{!checked&&<span>×</span>}</button>) : <span className="drop-placeholder">Tap or drag ingredients here <b>↓</b></span>}</div></div>
          {checked && <div className={`answer-feedback ${correct?'good':'try-again'}`}><b>{correct?`Nailed it!${focusMode?'':` +${100+(streak-1)*10} points`}`:exercise==='mikes-way'?'Not quite — check the Mike’s Way finish.':'Not quite — check the build.'}</b><span>{correct?exercise==='mikes-way'?'You remembered the cold sub finish.':'That’s the standard build.':exercise==='mikes-way'?'Green shows the finish items; red shows any extra picks.':'Green shows what you needed; red shows an extra pick.'}</span></div>}
          {exercise==='build'&&round.sub.hint&&<p className="location-hint">ⓘ {round.sub.hint}</p>}
          <div className="build-actions">{!checked?<button className="check-button" onClick={checkAnswer} disabled={!selected.length}>{exercise==='mikes-way'?'Check my answer':'Check my build'} <span>→</span></button>:<button className="check-button" onClick={nextRound}>{isFinalRound?'See results':'Next question'} <span>→</span></button>}{!focusMode&&<span className="streak-label">🔥 {streak} streak</span>}</div>
        </section>
        <section className="ingredient-panel"><div className="ingredient-head"><div><div className="section-kicker">{exercise==='mikes-way'?'MIKE’S WAY OPTIONS':'INGREDIENT TRAY'}</div><h3>{exercise==='mikes-way'?'Choose the finish':'Build your answer'}</h3></div><span>{round.options.length} ITEMS</span></div><div className="ingredient-tray">{round.options.map((item,index)=><button key={item} draggable={!checked} onDragStart={e=>e.dataTransfer.setData('text/plain',item)} onClick={()=>toggleIngredient(item)} className={`ingredient-option ${selected.includes(item)?'picked':''} ${checked&&expectedIngredients.includes(item)?'answer-option':''} ${checked&&selected.includes(item)&&!expectedIngredients.includes(item)?'wrong-option':''}`}><span className="ingredient-dot" style={{'--dot':['#db674a','#91a35b','#d6ac64','#8f7a9c','#638c9a'][index%5]} as React.CSSProperties}/>{item}<span className="option-mark">{selected.includes(item)?'✓':'+'}</span></button>)}</div><div className="tray-hint">{exercise==='mikes-way'?'Choose the cold sub finish ingredients.':'Tap or drag · every option appears on a menu sub'}</div></section></div>
        {exercise==='build'&&<div className="learn-strip"><span className="learn-icon">✳</span><span><b>One more thing: Mike’s Way</b><small>{mikesWay.join(' · ')}. Practice this finish separately from the base build.</small></span><span className="learn-arrow">↓</span></div>}</div>}</div>}
      </section>
      {!focusMode&&<section className="score-row"><div className="score-card"><span className="score-symbol">✦</span><div><small>YOUR SCORE</small><b>{score.toLocaleString()} <i>pts</i></b></div></div><div className="score-card"><span className="score-symbol flame">♨</span><div><small>CURRENT STREAK</small><b>{streak} <i>{streak===1?'sub':'subs'}</i></b></div></div><div className="score-card"><span className="score-symbol star">★</span><div><small>PERSONAL BEST</small><b>{best.toLocaleString()} <i>pts</i></b></div></div><button className="reset-button" onClick={()=>startSession(mode,exercise,sessionLength)}>↻ <span>Reset round</span></button></section>}
      <footer className="trainer-footer"><span>Made for your next shift. <b>Keep it fresh.</b></span><div><a href="https://www.jerseymikes.com/menu/cold-subs" target="_blank" rel="noreferrer">Cold menu ↗</a><a href="https://www.jerseymikes.com/menu/hot-subs" target="_blank" rel="noreferrer">Hot menu ↗</a></div><span className="footer-disclaimer">Independent study tool · Not affiliated with Jersey Mike’s</span></footer>
    </div>
  </main>;
}

function MikeWayCheckIn({ progress, error, buttons, onChoose }: { progress: string[]; error: boolean; buttons: string[]; onChoose: (ingredient: string) => void }) {
  return <main className="trainer-page check-in-page">
    <header className="trainer-topbar"><a className="trainer-brand" href="/"><span className="brand-mark">S</span><span>MIKE'S WAY <span className="brand-red">SUBTRAINER</span></span></a><span className="check-in-label">MENU CHECK-IN</span></header>
    <div className="trainer-content check-in-content"><section className="check-in-card">
      <div className="section-kicker">BEFORE YOU START</div>
      <h1>Build the Mike’s Way finish.</h1>
      <p className="check-in-instruction">Tap the ingredients in the right order to continue.</p>
      <div className="sequence-progress" aria-label={`${progress.length} of ${MIKE_WAY_SEQUENCE.length} ingredients selected`}>
        {MIKE_WAY_SEQUENCE.map((ingredient, index) => <span key={ingredient} className={index < progress.length ? 'complete' : ''}>{index < progress.length ? ingredient : index + 1}</span>)}
      </div>
      <div className="check-in-ingredients" role="group" aria-label="Choose the next Mike’s Way ingredient">
        {buttons.map(ingredient => <button key={ingredient} aria-pressed={progress.includes(ingredient)} disabled={progress.includes(ingredient)} onClick={() => onChoose(ingredient)}>{ingredient}</button>)}
      </div>
      <p className={`check-in-feedback ${error ? 'error' : ''}`} aria-live="polite">{error ? 'Not quite. The sequence has restarted.' : `${progress.length} of ${MIKE_WAY_SEQUENCE.length} in order`}</p>
      <p className="check-in-session-note">You’ll only see this once in this tab session. Refreshing the page won’t restart it.</p>
    </section></div>
  </main>;
}

function SessionResults({ correctCount, total, score, elapsedSeconds, focusMode, onToggleFocus, missedSubs, missedMikeWay, onReview, onRetryMikeWay, onRestart, onOpenProfile }: {
  correctCount: number;
  total: number;
  score: number;
  elapsedSeconds: number;
  focusMode: boolean;
  onToggleFocus: () => void;
  missedSubs: Sub[];
  missedMikeWay: boolean;
  onReview: () => void;
  onRetryMikeWay: () => void;
  onRestart: () => void;
  onOpenProfile: (sub: Sub) => void;
}) {
  const accuracy = total ? Math.round(correctCount / total * 100) : 0;
  const hasMisses = missedSubs.length > 0 || missedMikeWay;

  return <section className="session-results">
    <div className="results-heading"><div><div className="section-kicker">SESSION COMPLETE</div><h2>Good work. Keep it fresh.</h2><p>{focusMode?'Review any missed items below.':`You answered ${correctCount} of ${total} questions correctly.`}</p></div><label className="practice-toggle"><input type="checkbox" checked={focusMode} onChange={onToggleFocus}/><span className="toggle-track"/><span>Focus mode</span></label></div>
    {focusMode?<div className="focus-results-note">Timer and score are hidden in Focus mode.</div>:<div className="results-metrics"><div className="result-metric"><small>ACCURACY</small><b>{accuracy}%</b></div><div className="result-metric"><small>CORRECT</small><b>{correctCount}<i> / {total}</i></b></div><div className="result-metric"><small>SESSION SCORE</small><b>{score.toLocaleString()}<i> pts</i></b></div><div className="result-metric"><small>TIME</small><b>⏱ {formatTime(elapsedSeconds)}</b></div></div>}
    {hasMisses?<div className="missed-review"><div className="section-kicker">LOCK IN THE MISSES</div><h3>Give these another look</h3>{missedSubs.map(sub=><a className="missed-sub-link" href={profileHref(sub.id)} key={sub.id} onClick={e=>{e.preventDefault();onOpenProfile(sub)}}><span className="sub-choice-number">{sub.number?`#${sub.number}`:'✳'}</span><span><b>{sub.name}</b><small>{sub.ingredients.join(' · ')}</small></span><span aria-hidden="true">↗</span></a>)}{missedMikeWay&&<div className="missed-mikes-way"><span className="sub-choice-number">✳</span><span><b>Mike’s Way finish</b><small>{mikesWay.join(' · ')}</small></span></div>}</div>:<div className="all-correct"><span>✓</span><div><b>Clean sweep.</b><small>You got every question right this session.</small></div></div>}
    <div className="results-actions">{missedSubs.length>0&&<button className="check-button" onClick={onReview}>Review missed subs <span>→</span></button>}{missedMikeWay&&<button className="check-button secondary-action" onClick={onRetryMikeWay}>Retry Mike’s Way <span>→</span></button>}<button className="results-restart" onClick={onRestart}>Start another session</button></div>
  </section>;
}

function SubProfilePage({ sub, onBack, onPractice, onShare, copied }: { sub: Sub; onBack: () => void; onPractice: (sub: Sub) => void; onShare: () => void; copied: boolean }) {
  const menuUrl = `https://www.jerseymikes.com/menu/${sub.type}-subs`;

  return <main className="trainer-page sub-profile-page">
    <header className="trainer-topbar"><a className="trainer-brand" href="/" onClick={e=>{e.preventDefault();onBack()}}><span className="brand-mark">S</span><span>MIKE'S WAY <span className="brand-red">SUBTRAINER</span></span></a><div className="top-actions"><button aria-label={copied?'Profile link copied':'Share this sandwich profile'} className="share-button profile-share-button" onClick={onShare}><span aria-hidden="true">↗</span><span className="profile-share-label">{copied?'Link copied':'Share'}</span></button><button aria-label="Back to trainer" className="profile-back profile-back-header" onClick={onBack}><span aria-hidden="true">←</span><span className="profile-back-label">Back to trainer</span></button></div></header>
    <div className="trainer-content profile-content">
      <section className={`sub-profile-hero ${sub.type}`}><div className="profile-copy"><div className="eyebrow"><span/> SANDWICH PROFILE</div><div className="profile-title-row"><h1>{sub.number&&<span className="sub-number">#{sub.number}</span>}{sub.name}</h1><span className={`category-badge ${sub.type}`}>{sub.type==='cold'?'❄ COLD':'♨ HOT'}</span></div><p>Review the listed build, then practice it from memory.</p><a className="official-link" href={menuUrl} target="_blank" rel="noreferrer">Official {sub.type} menu ↗</a></div><div className="profile-sandwich" aria-hidden="true">🥪</div></section>
      <section className="profile-card"><div className="section-kicker">MENU BUILD</div><h2>What goes on this sub</h2><div className="profile-ingredients">{sub.ingredients.map(item=><span className="profile-ingredient" key={item}><i/> {item}</span>)}</div>{sub.hint&&<p className="profile-note">ⓘ {sub.hint}</p>}</section>
      {sub.fillingDetails&&<section className="profile-card prepared-filling-profile"><div className="section-kicker">PREPARED FILLING</div><h2>Inside the chicken salad</h2><p>{sub.fillingDetails.join(' · ')}</p><small>These ingredients are mixed into the filling. They are not added separately when building the sandwich.</small></section>}
      {sub.type==='cold'&&<section className="profile-card profile-finish"><span className="profile-finish-icon">✳</span><div><div className="section-kicker">OPTIONAL COLD SUB FINISH</div><h2>Mike’s Way</h2><p>{mikesWay.join(' · ')}</p><small>This finish is separate from the sandwich’s listed build; customer modifications may vary.</small></div></section>}
      <div className="profile-actions"><button className="check-button" onClick={()=>onPractice(sub)}>Practice this sub <span>→</span></button><button className="profile-back secondary" onClick={onBack}>Back to exercise</button></div>
      <footer className="trainer-footer profile-footer"><span>Made for your next shift. <b>Keep it fresh.</b></span><span className="footer-disclaimer">Independent study tool · Not affiliated with Jersey Mike’s</span></footer>
    </div>
  </main>;
}

