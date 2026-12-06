import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signInAnonymously, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore, collection, addDoc, query, orderBy, limit, onSnapshot, serverTimestamp, doc, setDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const cfg = window.FIREBASE_CONFIG;
const statusEl = document.getElementById('onlineStatus');
const chatEl = document.getElementById('onlineChat');
const leaderboardEl = document.getElementById('onlineLeaderboard');
let auth, db, user, displayName='Guest';
function status(t){ if(statusEl) statusEl.textContent=t; }
function safe(s){return String(s).replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]));}
function showMessages(list){chatEl.innerHTML=list.map(m=>`<div class="chatmsg"><b>${safe(m.name||'Player')}</b> <span class="muted small">${m.time||''}</span><div>${safe(m.text||'')}</div></div>`).join('');chatEl.scrollTop=chatEl.scrollHeight;}
if(!cfg || !cfg.projectId){status('Firebase not configured. Set firebase-config.js after an adult creates/configures the Firebase project.');} else {
  try { const app=initializeApp(cfg); auth=getAuth(app); db=getFirestore(app); status('Connecting…');
    onAuthStateChanged(auth, async u=>{ user=u; if(!u){displayName='Guest';status('Signed out. You can sign in or use temporary guest mode.');return;} displayName=u.isAnonymous?(localStorage.getItem('onlineGuestName')||'Temporary Player'):(localStorage.getItem('onlineDisplayName')||u.email?.split('@')[0]||'Player'); status((u.isAnonymous?'Temporary online guest':'Signed in')+' as '+displayName); try{await setDoc(doc(db,'profiles',u.uid),{uid:u.uid,name:displayName,temporary:!!u.isAnonymous,updatedAt:serverTimestamp()},{merge:true});}catch(e){status('Connected, but profile save failed: '+e.message);} });
    const q=query(collection(db,'generalMessages'),orderBy('createdAt','desc'),limit(60)); onSnapshot(q,s=>showMessages(s.docs.map(d=>d.data()).reverse()),e=>status('Chat error: '+e.message));
    const lq=query(collection(db,'leaderboard'),orderBy('score','desc'),limit(100)); onSnapshot(lq,s=>{leaderboardEl.innerHTML='<table><tr><th>#</th><th>Player</th><th>Score</th><th>Rank</th></tr>'+s.docs.map((d,i)=>{let x=d.data();return `<tr><td>${i+1}</td><td>${safe(x.name||'Player')}</td><td>${Number(x.score||0)}</td><td>${safe(x.rank||'Wood')}</td></tr>`}).join('')+'</table>';},e=>leaderboardEl.textContent='Leaderboard error: '+e.message);
  } catch(e){status('Firebase initialization failed: '+e.message);}
}
function requireAuth(){if(!auth||!user){alert('Firebase must be configured and you must sign in first.');return false;}return true;}
document.getElementById('onlineSignup')?.addEventListener('click',async()=>{if(!auth)return alert('Firebase is not configured yet.');let email=document.getElementById('onlineEmail').value.trim(),pw=document.getElementById('onlinePassword').value;if(pw.length<8)return alert('Use a password with at least 8 characters.');try{await createUserWithEmailAndPassword(auth,email,pw);localStorage.setItem('onlineDisplayName',email.split('@')[0]);}catch(e){alert(e.message);}});
document.getElementById('onlineLogin')?.addEventListener('click',async()=>{if(!auth)return alert('Firebase is not configured yet.');try{await signInWithEmailAndPassword(auth,document.getElementById('onlineEmail').value.trim(),document.getElementById('onlinePassword').value);}catch(e){alert(e.message);}});
document.getElementById('onlineGuest')?.addEventListener('click',async()=>{if(!auth)return alert('Firebase is not configured yet.');let n=prompt('Choose a temporary display name (no personal information):','Guest'+Math.floor(Math.random()*9000+1000));if(!n)return;localStorage.setItem('onlineGuestName',n.slice(0,24));try{await signInAnonymously(auth);}catch(e){alert(e.message);}});
document.getElementById('onlineLogout')?.addEventListener('click',async()=>{if(auth)try{await signOut(auth);}catch(e){alert(e.message);}});
document.getElementById('onlineSend')?.addEventListener('click',async()=>{if(!requireAuth())return;let box=document.getElementById('onlineChatInput'),text=box.value.trim();if(!text)return;if(text.length>400)return alert('Message limit: 400 characters.');try{await addDoc(collection(db,'generalMessages'),{uid:user.uid,name:displayName,text,createdAt:serverTimestamp()});box.value='';}catch(e){alert('Could not send: '+e.message);}});
