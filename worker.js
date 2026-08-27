const APP = `<!doctype html>
<html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>TrackFlow — Shipment Tracking</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f5f7fb;color:#172033;font-family:Arial,sans-serif}
header{background:#fff;border-bottom:1px solid #ddd;padding:18px 6%;display:flex;justify-content:space-between}
header b{font-size:20px}nav a{margin-left:18px;text-decoration:none;color:#2563eb}
main{max-width:1000px;margin:auto;padding:45px 20px}
.hero{max-width:760px}.hero small{color:#2563eb;font-weight:bold;letter-spacing:1px}
h1{font-size:clamp(38px,8vw,60px);margin:12px 0}
p{color:#718096;line-height:1.6}
form{display:flex;gap:8px;margin:20px 0;flex-wrap:wrap}
input,select,button{padding:13px;border-radius:9px;border:1px solid #d6dce5;font-size:15px}
input,select{background:#fff;flex:1;min-width:160px}button{background:#2563eb;color:white;border:0;font-weight:bold}
.card{background:white;border:1px solid #e0e5ec;border-radius:15px;padding:22px;margin-top:20px}
.top{display:flex;justify-content:space-between;gap:20px}
.status{background:#e8f7ef;color:#087a49;padding:8px 12px;border-radius:20px;height:max-content}
.facts{display:grid;grid-template-columns:repeat(3,1fr);gap:15px;margin:25px 0}
.fact{padding:15px;background:#f7f9fc;border-radius:10px}.fact small{display:block;color:#8994a5}
.timeline{border-left:2px solid #e1e5eb;padding-left:22px}
.event{position:relative;padding-bottom:20px}.event i{position:absolute;left:-29px;top:4px;width:11px;height:11px;border-radius:50%;background:#2563eb}
.admin{max-width:850px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.hidden{display:none}.shipment{display:grid;grid-template-columns:1.5fr 1fr 1fr auto;gap:8px;align-items:center}
@media(max-width:650px){.facts,.grid,.shipment{grid-template-columns:1fr}.top{display:block}}
</style>
</head>
<body>
<header>
<b>✦ TrackFlow</b>
<nav><a href="/">Track</a><a href="/admin">Admin</a></nav>
</header>
<main id="app"></main>
<script>
const app=document.getElementById("app");
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function api(url,opt={}){
 const r=await fetch(url,{headers:{"content-type":"application/json"},...opt});
 const j=await r.json();if(!r.ok)throw Error(j.error||"Request failed");return j;
}

function tracking(){
app.innerHTML=\`
<section class="hero">
<small>GLOBAL SHIPMENT TRACKING</small>
<h1>Track your goods from origin to destination.</h1>
<p>Enter your tracking number to see the current shipment status, location and movement history.</p>
<form id="trackForm">
<input id="number" placeholder="TF-2026-000001" required>
<button>Track shipment</button>
</form>
</section><div id="result"></div>\`;

trackForm.onsubmit=async e=>{
e.preventDefault();
result.innerHTML="<p>Searching shipment...</p>";
try{
const s=await api("/api/track/"+encodeURIComponent(number.value.trim()));
result.innerHTML=\`
<div class="card">
<div class="top">
<div><small>\${esc(s.tracking_number)}</small>
<h2>\${esc(s.origin)} → \${esc(s.destination)}</h2></div>
<div class="status">\${esc(s.status)}</div>
</div>
<div class="facts">
<div class="fact"><small>CURRENT LOCATION</small><b>\${esc(s.current_location)}</b></div>
<div class="fact"><small>ESTIMATED DELIVERY</small><b>\${esc(s.eta||"Not available")}</b></div>
<div class="fact"><small>WEIGHT</small><b>\${esc(s.weight||"Not specified")}</b></div>
</div>
<h3>Shipment history</h3>
<div class="timeline">
\${s.events.map(e=>\`
<div class="event"><i></i><b>\${esc(e.title)}</b>
<div><small>\${esc(e.event_time)} · \${esc(e.location)}</small></div>
<p>\${esc(e.description)}</p></div>\`).join("")}
</div>
</div>\`;
}catch(e){result.innerHTML=\`<div class="card"><h2>Shipment not found</h2><p>\${esc(e.message)}</p></div>\`}
};
}

async function admin(){
app.innerHTML=\`
<section class="admin">
<h1>Admin Dashboard</h1>
<div id="login">
<div class="card">
<form id="loginForm">
<input id="username" placeholder="Username" required>
<input id="password" type="password" placeholder="Password" required>
<button>Sign in</button>
</form>
</div>
</div>
<div id="dashboard" class="hidden">
<div class="card">
<h2>Create shipment</h2>
<form id="createForm" class="grid">
<input name="origin" placeholder="Origin country/city" required>
<input name="destination" placeholder="Destination country/city" required>
<input name="current_location" placeholder="Current location" required>
<select name="status">
<option>Pending</option>
<option>In Transit</option>
<option>Customs Clearance</option>
<option>Out for Delivery</option>
<option>Delivered</option>
</select>
<input name="eta" placeholder="Estimated delivery">
<input name="weight" placeholder="Weight">
<input name="service" value="Standard">
<button>Create shipment</button>
</form>
</div>
<div id="shipments"></div>
<button id="logout">Log out</button>
</div>
</section>\`;

const me=await api("/api/me");
if(me.authenticated)openDashboard();

loginForm.onsubmit=async e=>{
e.preventDefault();
try{
await api("/api/login",{method:"POST",body:JSON.stringify({
username:username.value,password:password.value})});
openDashboard();
}catch(e){alert(e.message)}
};

logout.onclick=async()=>{
await api("/api/logout",{method:"POST"});location.reload();
};

createForm.onsubmit=async e=>{
e.preventDefault();
try{
const s=await api("/api/admin/shipments",{method:"POST",
body:JSON.stringify(Object.fromEntries(new FormData(createForm)))});
alert("Shipment created: "+s.tracking_number);
createForm.reset();loadShipments();
}catch(e){alert(e.message)}
};
}

function openDashboard(){
login.classList.add("hidden");
dashboard.classList.remove("hidden");
loadShipments();
}

async function loadShipments(){
const list=await api("/api/admin/shipments");
shipments.innerHTML=list.map(s=>\`
<div class="card shipment">
<div><b>\${esc(s.tracking_number)}</b>
<p>\${esc(s.origin)} → \${esc(s.destination)}</p></div>
<select data-status="\${s.id}">
\${["Pending","In Transit","Customs Clearance","Out for Delivery","Delivered"]
.map(x=>\`<option \${x===s.status?"selected":""}>\${x}</option>\`).join("")}
</select>
<input data-location="\${s.id}" value="\${esc(s.current_location)}">
<button onclick="updateShipment(\${s.id})">Update</button>
</div>\`).join("");
}

async function updateShipment(id){
try{
await api("/api/admin/shipments/"+id,{
method:"PATCH",
body:JSON.stringify({
status:document.querySelector("[data-status='"+id+"']").value,
current_location:document.querySelector("[data-location='"+id+"']").value
})});
alert("Updated");loadShipments();
}catch(e){alert(e.message)}
}

location.pathname==="/admin"?admin():tracking();
</script>
</body>
</html>`;

const enc=new TextEncoder();

function b64(bytes){
return btoa(String.fromCharCode(...new Uint8Array(bytes)))
.replaceAll("+","-").replaceAll("/","_").replaceAll("=","");
}
function unb64(s){
s=s.replaceAll("-","+").replaceAll("_","/");
s+="=".repeat((4-s.length%4)%4);
return Uint8Array.from(atob(s),c=>c.charCodeAt(0));
}

async function hmac(secret){
return crypto.subtle.importKey(
"raw",enc.encode(secret),
{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);
}

async function sessionSign(data,secret){
const value=btoa(JSON.stringify(data));
const key=await hmac(secret);
const sig=await crypto.subtle.sign("HMAC",key,enc.encode(value));
return value+"."+b64(sig);
}

async function sessionVerify(token,secret){
try{
const i=token.lastIndexOf(".");
const value=token.slice(0,i);
const sig=unb64(token.slice(i+1));
const key=await hmac(secret);
const ok=await crypto.subtle.verify("HMAC",key,sig,enc.encode(value));
if(!ok)return null;
const data=JSON.parse(atob(value));
return data.exp>Date.now()?data:null;
}catch{return null}
}

function cookie(req){
return (req.headers.get("Cookie")||"").split(";")
.map(x=>x.trim()).find(x=>x.startsWith("tf_session="))?.slice(11);
}

async function currentUser(req,env){
const token=cookie(req);
return token?sessionVerify(token,env.SESSION_SECRET):null;
}

async function hashPassword(password,salt=crypto.getRandomValues(new Uint8Array(16))){
const key=await crypto.subtle.importKey(
"raw",enc.encode(password),"PBKDF2",false,["deriveBits"]);
const bits=await crypto.subtle.deriveBits({
name:"PBKDF2",salt,iterations:210000,hash:"SHA-256"
},key,256);
return "pbkdf2$210000$"+b64(salt)+"$"+b64(bits);
}

async function verifyPassword(password,stored){
const p=stored.split("$");
if(p.length!==4)return false;
const key=await crypto.subtle.importKey(
"raw",enc.encode(password),"PBKDF2",false,["deriveBits"]);
const bits=await crypto.subtle.deriveBits({
name:"PBKDF2",salt:unb64(p[2]),
iterations:Number(p[1]),hash:"SHA-256"
},key,256);
return b64(bits)===p[3];
}

const json=(data,status=200,headers={})=>
new Response(JSON.stringify(data),{
status,
headers:{"content-type":"application/json","cache-control":"no-store",...headers}
});

async function shipment(env,id){
const s=await env.DB.prepare(
"SELECT * FROM shipments WHERE id=?").bind(id).first();
if(!s)return null;
s.events=(await env.DB.prepare(
"SELECT title,location,description,event_time FROM events WHERE shipment_id=? ORDER BY event_time DESC"
).bind(id).all()).results;
return s;
}

export default {
async fetch(req,env){

try{
const url=new URL(req.url);
const path=url.pathname;
const method=req.method;

if(path==="/api/setup" && method==="POST"){
const d=await req.json();

if(!env.SETUP_KEY)
return json({error:"SETUP_KEY secret is not configured"},500);

if(d.setup_key!==env.SETUP_KEY)
return json({error:"Invalid setup key"},403);

if(!d.username||!d.password||d.password.length<8)
return json({error:"Username and password are required. Password must be at least 8 characters."},400);

const existing=await env.DB.prepare(
"SELECT id FROM admins LIMIT 1").first();

if(existing)
return json({error:"Admin setup has already been completed"},403);

const hash=await hashPassword(d.password);

await env.DB.prepare(
"INSERT INTO admins(username,password_hash) VALUES(?,?)"
).bind(d.username,hash).run();

return json({ok:true,message:"Administrator created. Delete or change SETUP_KEY now."});
}

if(path==="/api/login"&&method==="POST"){
const d=await req.json();

const admin=await env.DB.prepare(
"SELECT * FROM admins WHERE username=?"
).bind(d.username||"").first();

if(!admin||!(await verifyPassword(d.password||"",admin.password_hash)))
return json({error:"Invalid username or password"},401);

const token=await sessionSign({
id:admin.id,
username:admin.username,
exp:Date.now()+8*60*60*1000
},env.SESSION_SECRET);

return json({ok:true},200,{
"Set-Cookie":
"tf_session="+token+
"; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=28800"
});
}

if(path==="/api/logout"){
return json({ok:true},200,{
"Set-Cookie":
"tf_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0"
});
}

if(path==="/api/me"){
return json({authenticated:!!await currentUser(req,env)});
}

if(path.startsWith("/api/track/")){
const number=decodeURIComponent(path.slice(11)).toUpperCase();

const s=await env.DB.prepare(
"SELECT id FROM shipments WHERE tracking_number=?"
).bind(number).first();

if(!s)return json({error:"Shipment not found"},404);

return json(await shipment(env,s.id));
}

const user=await currentUser(req,env);

if(path.startsWith("/api/admin")&&!user)
return json({error:"Authentication required"},401);

if(path==="/api/admin/shipments"&&method==="GET"){
return json((await env.DB.prepare(
"SELECT * FROM shipments ORDER BY id DESC").all()).results);
}

if(path==="/api/admin/shipments"&&method==="POST"){
const d=await req.json();

const allowed=[
"Pending","In Transit","Customs Clearance",
"Out for Delivery","Delivered"
];

if(!d.origin||!d.destination||!d.current_location||
!allowed.includes(d.status))
return json({error:"Please complete the shipment fields"},400);

const random=crypto.getRandomValues(new Uint32Array(1))[0];
const tracking=
"TF-"+new Date().getFullYear()+"-"+
String(random%999999+1).padStart(6,"0");

const result=await env.DB.prepare(
`INSERT INTO shipments
(tracking_number,origin,destination,current_location,status,eta,weight,service)
VALUES(?,?,?,?,?,?,?,?)`
).bind(
tracking,d.origin,d.destination,d
