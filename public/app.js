async function refreshWinners(){
  try{
    const r=await fetch('/api/winners');
    const j=await r.json();
    document.getElementById('live-count').innerText = j.totalWinners||0;
  }catch(e){console.warn(e)}
}

document.getElementById('create-form').addEventListener('submit', async (e)=>{
  e.preventDefault();
  const username=document.getElementById('c-username').value.trim();
  const uid=document.getElementById('c-uid').value.trim();
  const password=document.getElementById('c-password').value;
  const key=document.getElementById('c-key').value.trim();
  const res=await fetch('/api/create-account',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username,uid,password,key})});
  const j=await res.json();
  if(!res.ok){alert(j.error||'Error creating account');return}
  alert('Account created! Now login on the form to play.');
  document.getElementById('create-form').reset();
  refreshWinners();
});

document.getElementById('login-form').addEventListener('submit', async (e)=>{
  e.preventDefault();
  const uid=document.getElementById('l-uid').value.trim();
  const password=document.getElementById('l-password').value;
  const key=document.getElementById('l-key').value.trim();
  const res=await fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({uid,password,key})});
  const j=await res.json();
  if(!res.ok){alert(j.error||'Login failed');return}
  // store session
  sessionStorage.setItem('ff_uid', uid);
  sessionStorage.setItem('ff_name', j.username||'Player');
  window.location = '/quiz.html';
});

refreshWinners();
setInterval(refreshWinners, 5000);
