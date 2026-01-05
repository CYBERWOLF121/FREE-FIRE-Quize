let questions = [];
let cur = 0;
let score = 0;
let uid = sessionStorage.getItem('ff_uid');
let name = sessionStorage.getItem('ff_name')||'Player';
const TIMER_SECONDS = 120; // 2 minutes
let timeLeft = TIMER_SECONDS;
let timerInterval = null;
let answeredCount = 0;

if(!uid){ alert('Not logged in'); window.location = '/'; }

document.getElementById('player-name').innerText = name;
document.getElementById('player-uid').innerText = uid;

async function fetchQuestions(){
  const r = await fetch('/api/questions');
  const j = await r.json();
  questions = j.questions.slice(0,15);
  renderSlide();
}

function startTimer(){
  document.getElementById('timer').innerText = formatTime(timeLeft);
  timerInterval = setInterval(()=>{
    timeLeft -= 1;
    document.getElementById('timer').innerText = formatTime(timeLeft);
    if(timeLeft <= 0){ clearInterval(timerInterval); onTimeExpired(); }
  },1000);
}

function formatTime(sec){
  const m = Math.floor(sec/60).toString().padStart(2,'0');
  const s = (sec%60).toString().padStart(2,'0');
  return `${m}:${s}`;
}

function renderSlide(){
  const container = document.getElementById('quiz-slides');
  container.innerHTML = '';
  if(cur >= questions.length){ finishQuiz(); return }
  const q = questions[cur];
  const slide = document.createElement('div');
  slide.className = 'slide';
  const quest = document.createElement('div'); quest.className='question'; quest.innerText = `Q${cur+1}. ${q.q}`;
  slide.appendChild(quest);
  const opts = document.createElement('div'); opts.className='options';
  q.options.forEach((opt, idx)=>{
    const el = document.createElement('div'); el.className='option'; el.innerText = opt;
    el.onclick = ()=>selectAnswer(idx, el, q);
    opts.appendChild(el);
  });
  slide.appendChild(opts);
  container.appendChild(slide);
}

function selectAnswer(idx, el, q){
  // disable further clicks
  const opts = document.querySelectorAll('.option');
  opts.forEach(o=>o.style.pointerEvents='none');
  const correctIndex = q.options.indexOf(q.options[q.id-1]) === -1 ? null : null; // ignore malformed
  // Our server sent only options; we don't know correct index here, so embed check by requesting server-side original by id.
  fetch('/api/questions').then(r=>r.json()).then(j=>{
    const master = j.questions.find(x=>x.q===q.q);
    let correct = 0;
    // find original correct index from server side questions array in server memory via matching question text
    // The server's locked answers are in server.js; we'll use id mapping via position
    // Simpler: ask a dedicated endpoint? For now determine using server's questions by index: assume same order.
  }).finally(()=>{
    // We will call a quick check endpoint by posting the chosen answer to server? Simpler approach: encode answers client-side from a fixed map.
  });
  // For simplicity embed the answer key here (must match server.js order)
  const answerKey = [0,2,0,2,0,0,1,1,0,0,0,1,0,3,2];
  const correctIdx = answerKey[cur];
  const optionsEls = document.querySelectorAll('.option');
  if(idx === correctIdx){
    optionsEls[idx].classList.add('correct');
    score += 1;
  } else {
    optionsEls[idx].classList.add('wrong');
    optionsEls[correctIdx].classList.add('correct');
  }
  answeredCount += 1;
  setTimeout(()=>{ cur += 1; renderSlide(); }, 900);
}

function finishQuiz(){
  clearInterval(timerInterval);
  const allCorrect = (score === questions.length);
  document.getElementById('quiz-slides').innerHTML = '';
  const resEl = document.getElementById('result');
  resEl.style.display = 'block';
  document.getElementById('final-score').innerText = `Score: ${score} / ${questions.length}`;
  if(allCorrect){
    document.getElementById('result-title').innerText = 'You had won!';
    const redeemBtn = document.getElementById('redeem-btn');
    redeemBtn.style.display = 'inline-block';
    redeemBtn.onclick = attemptRedeem;
  } else {
    document.getElementById('result-title').innerText = 'Quiz Finished';
  }
  // auto submit score
  fetch('/api/submit-score', {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({uid,score,allCorrect})});
}

async function attemptRedeem(){
  const r = await fetch('/api/submit-score', {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({uid,score,allCorrect:true})});
  const j = await r.json();
  if(j.winner){
    document.getElementById('redeem-code').innerText = j.winner.code;
    document.getElementById('redeem-area').style.display = 'block';
    document.getElementById('copy-code').onclick = ()=>{ navigator.clipboard.writeText(j.winner.code); alert('Copied'); };
    document.getElementById('redeem-btn').style.display = 'none';
  } else {
    alert('Redeem not available (maybe winners filled already)');
  }
}

function onTimeExpired(){
  // ban user
  fetch('/api/ban', {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({uid})});
  alert('Time expired — you have been banned.');
  window.location = '/';
}

// Visibility change => ban
document.addEventListener('visibilitychange', ()=>{
  if(document.hidden){
    fetch('/api/ban', {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({uid})});
    alert('You minimized or left the tab — you are banned.');
    window.location = '/';
  }
});

// Start
fetch('/api/winners').then(r=>r.json()).then(j=>{
  document.getElementById('live-count-top').innerText = j.totalWinners||0;
});
fetch('/api/key').catch(()=>{});
fetchQuestions().then(()=>startTimer());
