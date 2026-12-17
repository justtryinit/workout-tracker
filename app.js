const $=id=>document.getElementById(id);
const today=()=>new Date().toLocaleDateString(undefined,{year:"numeric",month:"short",day:"numeric"});
const uid=()=>Math.random().toString(36).slice(2,10);
const starter=[
 {id:"day1",name:"Day 1 – Squat, Press & Swings",exercises:[
  {name:"Goblet squat",weight:53,reps:5,sets:4,type:"both"},
  {name:"Strict overhead press",weight:53,reps:5,sets:4,type:"each"},
  {name:"Swings",weight:53,reps:10,sets:5,type:"both"}]},
 {id:"day2",name:"Day 2 – Hinge, Row & Carry",exercises:[
  {name:"Single-leg deadlift",weight:53,reps:5,sets:4,type:"each"},
  {name:"Kettlebell row",weight:53,reps:5,sets:4,type:"each"},
  {name:"Farmer's carry",weight:53,reps:40,sets:4,type:"timed"}]},
 {id:"day3",name:"Day 3 – Snatch, Split Squat & Swings",exercises:[
  {name:"Snatch",weight:53,reps:5,sets:4,type:"each"},
  {name:"Split squat",weight:53,reps:5,sets:4,type:"each"},
  {name:"Swings",weight:53,reps:10,sets:5,type:"both"}]}
];
const load=()=>{try{return JSON.parse(localStorage.getItem("wt_data"))||null}catch(e){return null}};
let data=load()||{routines:starter,history:[],settings:{rest:2}};
function persist(){localStorage.setItem("wt_data",JSON.stringify(data))}
let active=null, timer={running:false,end:0,remaining:120,interval:null}, wakeLock=null, editingRoutine=null, editingExercise=null, loggingExercise=null;
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2300)}
function showView(id){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===id));document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("selected",b.dataset.view===id));window.scrollTo(0,0)}
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>{showView(b.dataset.view);if(b.dataset.view==="historyView")renderHistory();if(b.dataset.view==="progressView")renderProgress()}));
document.querySelectorAll("[data-home]").forEach(b=>b.addEventListener("click",()=>showView("homeView")));
$("settingsBtn").onclick=()=>{showView("settingsView");$("defaultRest").value=data.settings.rest;$("permissionStatus").textContent="Notification permission: "+(Notification.permission||"not available")};
function renderHome(){
 $("routineList").innerHTML="";
 data.routines.forEach(r=>{const el=document.createElement("div");el.className="routine";el.innerHTML=`<div><h3>${esc(r.name)}</h3><p>${r.exercises.length} exercises</p></div><div class="routine-actions"><button class="small-btn" data-edit="${r.id}">Edit</button><button class="primary" data-start="${r.id}">Start</button></div>`;$("routineList").append(el)});
 if(!data.routines.length)$("routineList").innerHTML='<div class="empty">No workouts yet. Create your first routine.</div>';
 $("routineList").querySelectorAll("[data-start]").forEach(b=>b.onclick=()=>startWorkout(b.dataset.start));
 $("routineList").querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editRoutine(b.dataset.edit));
}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
$("startTodayBtn").onclick=()=>{if(data.routines.length)startWorkout(data.routines[0].id);else openRoutine()};
function startWorkout(id){
 const r=data.routines.find(x=>x.id===id);if(!r)return;
 active={id:uid(),routineId:r.id,name:r.name,date:new Date().toISOString(),rest:data.settings.rest,exercises:r.exercises.map(e=>({...e,id:uid(),logs:[]}))};
 timer.remaining=Math.round(active.rest*60);renderWorkout();showView("workoutView");requestWakeLock();
}
function renderWorkout(){
 if(!active)return;$("workoutDate").textContent=today();$("activeWorkoutName").textContent=active.name;$("restMinutes").value=active.rest;
 $("exerciseList").innerHTML="";
 active.exercises.forEach((e,i)=>{
  const el=document.createElement("div");el.className="exercise-card";
  const kind=e.type==="each"?"Each side":e.type==="timed"?"Timed":"Both together";
  const rows=e.logs.map((l,j)=>`<tr><td>${j+1}</td><td>${Number(l.weight)} lb</td><td>${Number(l.amount)} ${e.type==="timed"?"sec":"reps"}</td><td>${esc(sideName(l.side))}${l.notes?" · "+esc(l.notes):""}</td><td><button class="small-btn" data-del="${j}">×</button></td></tr>`).join("");
  el.innerHTML=`<div class="exercise-head"><div><h3>${esc(e.name)}</h3><div class="exercise-meta">Target: ${e.sets} sets × ${e.reps} ${e.type==="timed"?"sec": "reps"} · ${e.weight} lb · ${kind}</div></div><button class="small-btn" data-edit-ex="${i}">Edit</button></div>
  <table class="set-table"><thead><tr><th>Set</th><th>Weight</th><th>${e.type==="timed"?"Time":"Reps"}</th><th>Side / notes</th><th></th></tr></thead><tbody>${rows||'<tr><td colspan="5" style="color:#a6b2c5">No sets logged yet</td></tr>'}</tbody></table>
  <button class="log-set" data-log="${i}">＋ Log set ${e.logs.length+1}</button>`;
  $("exerciseList").append(el);
  el.querySelector("[data-log]").onclick=()=>openSet(i);
  el.querySelector("[data-edit-ex]").onclick=()=>editExercise(i);
  el.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{e.logs.splice(+b.dataset.del,1);renderWorkout()});
 });
 updateTimerDisplay();
}
function sideName(s){return ({both:"Both",each:"Each side",left:"Left",right:"Right"})[s]||s}
function openSet(i){
 loggingExercise=i;const e=active.exercises[i];$("setWeight").value=e.weight;$("setAmount").value=e.reps;$("setAmountLabel").firstChild.textContent=e.type==="timed"?"Seconds":"Reps";$("setSide").value=e.type==="each"?"each":"both";$("setNotes").value="";$("setDialog").showModal();
}
$("saveSetBtn").onclick=ev=>{ev.preventDefault();const e=active.exercises[loggingExercise];const amount=Number($("setAmount").value),weight=Number($("setWeight").value);if(!Number.isFinite(amount)||amount<0||!Number.isFinite(weight)||weight<0){toast("Enter a valid weight and amount");return}
 e.logs.push({weight,amount,side:$("setSide").value,notes:$("setNotes").value,at:new Date().toISOString()});persist();$("setDialog").close();renderWorkout();toast("Set saved");};
function editExercise(i){
 editingExercise=i;const e=active.exercises[i];$("exerciseDialogTitle").textContent="Edit exercise";$("exerciseName").value=e.name;$("exerciseWeight").value=e.weight;$("exerciseReps").value=e.reps;$("exerciseSets").value=e.sets;$("exerciseType").value=e.type;$("exerciseDialog").showModal();
}
$("addExerciseBtn").onclick=()=>{editingExercise=-1;$("exerciseDialogTitle").textContent="Add exercise";$("exerciseName").value="";$("exerciseWeight").value=53;$("exerciseReps").value=5;$("exerciseSets").value=4;$("exerciseType").value="both";$("exerciseDialog").showModal()};
$("saveExerciseBtn").onclick=ev=>{ev.preventDefault();const e={name:$("exerciseName").value.trim(),weight:Number($("exerciseWeight").value),reps:Number($("exerciseReps").value),sets:Number($("exerciseSets").value),type:$("exerciseType").value,logs:[],id:uid()};if(!e.name)return;if(editingExercise<0)active.exercises.push(e);else{e.logs=active.exercises[editingExercise].logs;e.id=active.exercises[editingExercise].id;active.exercises[editingExercise]=e}$("exerciseDialog").close();renderWorkout()};
$("finishWorkoutBtn").onclick=()=>{if(!active)return;const count=active.exercises.reduce((n,e)=>n+e.logs.length,0);if(!count&&!confirm("No sets have been logged. Save this workout anyway?"))return;data.history.unshift({...active,finished:new Date().toISOString()});persist();active=null;stopTimer();releaseWakeLock();showView("homeView");renderHome();toast("Workout saved to history")};
function openRoutine(){editingRoutine=null;$("routineDialogTitle").textContent="Create workout";$("routineName").value="";$("routineExercises").value="";$("routineDialog").showModal()}
$("newWorkoutBtn").onclick=openRoutine;
function editRoutine(id){editingRoutine=id;const r=data.routines.find(x=>x.id===id);$("routineDialogTitle").textContent="Edit workout";$("routineName").value=r.name;$("routineExercises").value=r.exercises.map(e=>e.name).join("\n");$("routineDialog").showModal()}
$("saveRoutineBtn").onclick=ev=>{ev.preventDefault();const name=$("routineName").value.trim();if(!name)return;const names=$("routineExercises").value.split("\n").map(x=>x.trim()).filter(Boolean);if(editingRoutine){const r=data.routines.find(x=>x.id===editingRoutine);r.name=name;const old=r.exercises;r.exercises=names.map(n=>old.find(e=>e.name.toLowerCase()===n.toLowerCase())||{name:n,weight:53,reps:5,sets:4,type:"both"})}else data.routines.push({id:uid(),name,exercises:names.map(n=>({name:n,weight:53,reps:5,sets:4,type:"both"}))});persist();$("routineDialog").close();renderHome();toast("Workout saved")};
function updateTimerDisplay(){const s=Math.max(0,Math.ceil(timer.remaining));$("timerDisplay").textContent=String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");$("timerState").textContent=timer.running?"Resting":s===0?"Time's up!":"Ready"}
function startTimer(){if(timer.running)return;if(timer.remaining<=0)timer.remaining=Math.round((active?.rest??data.settings.rest)*60);timer.end=Date.now()+timer.remaining*1000;timer.running=true;timer.interval=setInterval(tick,200);tick();requestWakeLock()}
function tick(){timer.remaining=Math.max(0,(timer.end-Date.now())/1000);updateTimerDisplay();if(timer.remaining<=0){stopTimer();timer.remaining=0;updateTimerDisplay();alarm();}}
function stopTimer(){timer.running=false;if(timer.interval)clearInterval(timer.interval);timer.interval=null}
function pauseTimer(){if(timer.running){timer.remaining=Math.max(0,(timer.end-Date.now())/1000);stopTimer();updateTimerDisplay()}}
function resetTimer(){stopTimer();timer.remaining=Math.round((active?.rest??data.settings.rest)*60);updateTimerDisplay()}
$("timerStart").onclick=startTimer;$("timerPause").onclick=pauseTimer;$("timerReset").onclick=resetTimer;
$("applyRest").onclick=()=>{const n=Number($("restMinutes").value);if(!Number.isFinite(n)||n<0||n>30){toast("Choose 0–30 minutes");return}if(active)active.rest=n;data.settings.rest=n;persist();resetTimer();toast("Rest timer updated")};
async function alarm(){
 try{const C=window.AudioContext||window.webkitAudioContext;if(C){const c=new C();[0,.22,.44].forEach((t)=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=880;o.connect(g);g.connect(c.destination);g.gain.setValueAtTime(.001,c.currentTime+t);g.gain.exponentialRampToValueAtTime(.25,c.currentTime+t+.02);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+t+.18);o.start(c.currentTime+t);o.stop(c.currentTime+t+.2)});setTimeout(()=>c.close(),1200)}}catch(e){}
 if(navigator.vibrate)navigator.vibrate([250,120,250,120,450]);
 if("Notification"in window&&Notification.permission==="granted")new Notification("Rest complete",{body:"Time for your next set!",icon:"icons/icon-192.png"});
 toast("Rest complete — next set!");
}
async function requestWakeLock(){try{if("wakeLock"in navigator&&!wakeLock)wakeLock=await navigator.wakeLock.request("screen")}catch(e){}}
function releaseWakeLock(){if(wakeLock){wakeLock.release();wakeLock=null}}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&active)requestWakeLock()});
$("saveSettings").onclick=()=>{const n=Number($("defaultRest").value);if(n<0||n>30){toast("Choose 0–30 minutes");return}data.settings.rest=n;persist();toast("Settings saved")};
$("enableAlerts").onclick=async()=>{if("Notification"in window){const p=await Notification.requestPermission();$("permissionStatus").textContent="Notification permission: "+p;toast(p==="granted"?"Notifications enabled":"Notifications not enabled")}else $("permissionStatus").textContent="Notifications are not supported in this browser."};
function renderHistory(){
 const el=$("historyList");el.innerHTML="";if(!data.history.length){el.innerHTML='<div class="empty">Your completed workouts will appear here.</div>';return}
 data.history.forEach((w,i)=>{const sets=w.exercises.reduce((n,e)=>n+e.logs.length,0),d=new Date(w.date).toLocaleString();const item=document.createElement("div");item.className="history-item";item.innerHTML=`<div><h3>${esc(w.name)}</h3><p>${d} · ${sets} sets logged</p></div><button class="small-btn" data-detail="${i}">View</button>`;el.append(item);item.querySelector("button").onclick=()=>showDetails(w)});
}
function showDetails(w){$("detailContent").innerHTML=`<p class="hint">${new Date(w.date).toLocaleString()}</p>`+w.exercises.map(e=>`<div class="progress-item"><h3>${esc(e.name)}</h3><p>${e.logs.length} sets</p>${e.logs.map((l,i)=>`<p>Set ${i+1}: ${l.weight} lb · ${l.amount} ${e.type==="timed"?"sec":"reps"} · ${sideName(l.side)} ${l.notes?"· "+esc(l.notes):""}</p>`).join("")}</div>`).join("");$("detailDialog").showModal()}
function renderProgress(){
 const el=$("progressContent");const all={};data.history.forEach(w=>w.exercises.forEach(e=>{if(!all[e.name])all[e.name]=[];e.logs.forEach(l=>all[e.name].push({weight:l.weight,amount:l.amount,date:w.date}))}));
 if(!Object.keys(all).length){el.innerHTML='<div class="empty">Log a few workouts and your progress will show here.</div>';return}
 el.innerHTML=Object.entries(all).map(([name,logs])=>{const best=Math.max(...logs.map(x=>x.weight)),last=logs[logs.length-1],total=logs.length;return `<div class="progress-item"><h3>${esc(name)}</h3><div class="metric">${best} lb</div><p>Heaviest logged weight · ${total} sets recorded</p><p>Most recent: ${last.weight} lb × ${last.amount} · ${new Date(last.date).toLocaleDateString()}</p></div>`}).join("");
}
$("exportBtn").onclick=()=>{const blob=new Blob([JSON.stringify({app:"Workout Tracker",version:1,exported:new Date().toISOString(),data},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="workout-tracker-backup-"+new Date().toISOString().slice(0,10)+".json";a.click();URL.revokeObjectURL(a.href);toast("Backup downloaded")};
$("importFile").onchange=async ev=>{const f=ev.target.files[0];if(!f)return;try{const parsed=JSON.parse(await f.text());const incoming=parsed.data||parsed;if(!Array.isArray(incoming.routines)||!Array.isArray(incoming.history))throw Error("Invalid backup");if(!confirm("This will replace the routines and history currently on this phone. Continue?"))return;data=incoming;persist();renderHome();toast("Backup restored")}catch(e){alert("Could not restore that file. Please choose a backup exported from Workout Tracker.")}ev.target.value=""};
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
renderHome();