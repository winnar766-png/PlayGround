import * as THREE from 'three';
import './style.css';

const app=document.getElementById('app');
app.innerHTML=`
<div id="game"><canvas id="c"></canvas>
  <div id="vignette"></div>
  <div id="topbar"><div class="brand"><span>WILDSHADOW</span><small>THE LAST SURVIVORS</small></div><div class="day">DAY <b id="day">01</b><i></i><span id="clock">06:42</span></div></div>
  <div id="hud"><div class="health"><div class="portrait">ᛉ</div><div class="bars"><b>ELENA</b><div class="bar hp"><i id="hpbar"></i></div><div class="bar st"><i id="stbar"></i></div></div></div>
    <div id="objective"><small>ACTIVE OBJECTIVE</small><b id="objtitle">Find the Research Relay</b><span id="objdist">◉ 184 m</span></div>
  </div>
  <div id="minimap"><canvas id="map" width="190" height="190"></canvas><span>N</span><b id="zone">BLACKWOOD FOREST</b></div>
  <div id="crosshair"><i></i></div>
  <div id="prompt"><b>E</b><span id="promptText">Gather Wood</span></div>
  <div id="hotbar"><div class="slot active"><span>1</span><div class="axe">🪓</div><b>AXE</b></div><div class="slot"><span>2</span><div>🔦</div><b>TORCH</b></div><div class="slot"><span>3</span><div>🧪</div><b>MEDKIT</b></div><div class="slot"><span>4</span><div>🪨</div><b>STONE</b></div></div>
  <div id="inventory"><header><span>FIELD PACK</span><button id="closeInv">×</button></header><div class="invgrid" id="invgrid"></div><aside><h3>ELENA ROSS</h3><p>Explorer • LV. 4</p><div class="stats"><span>Health <b id="healthStat">100</b></span><span>Stamina <b id="staminaStat">100</b></span><span>Hunger <b id="hungerStat">72</b></span></div></aside></div>
  <div id="pause"><div class="pausecard"><small>GAME PAUSED</small><h1>WILDSHADOW</h1><button id="resume">RESUME JOURNEY</button><button id="craftOpen">CRAFT & BUILD</button><button id="save">SAVE GAME</button><button id="restart">LEAVE TO TITLE</button></div></div>
  <div id="title"><div class="titlefog"></div><div class="titlemenu"><div class="logo"><small>WILDSHADOW</small><h1>THE LAST<br>SURVIVORS</h1></div><nav><button id="start" class="primary"><b>CONTINUE</b><span>DAY 01 • ELENA ROSS</span></button><button id="newgame">NEW JOURNEY</button><button id="how">HOW TO PLAY</button><button id="settings">SETTINGS</button></nav><footer>PROTOTYPE BUILD • v0.1.0</footer></div></div>
  <div id="mobile"><button id="ml">◀</button><button id="mr">▶</button><button id="mf">▲</button><button id="mb">▼</button><button id="ma">A</button></div>
</div>`;

const cssItems=[['Wood',12,'🪵'],['Stone',8,'🪨'],['Fiber',5,'🌿'],['Food',3,'🥫'],['Relic',1,'◈']];
const inv=document.getElementById('invgrid');
function renderInv(){inv.innerHTML='';cssItems.forEach(([n,q,i])=>{const d=document.createElement('div');d.className='item';d.innerHTML=`<i>${i}</i><b>${n}</b><span>${q}</span>`;inv.appendChild(d)});for(let i=0;i<12-cssItems.length;i++){const d=document.createElement('div');d.className='item empty';inv.appendChild(d)}}renderInv();

const canvas=document.getElementById('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x91a69c);scene.fog=new THREE.FogExp2(0x7d9188,.008);
const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,500);

// Terrain
const groundGeo=new THREE.PlaneGeometry(260,260,80,80);const pos=groundGeo.attributes.position;
for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i);pos.setZ(i,(Math.sin(x*.09)*Math.cos(y*.08)*1.7+Math.sin((x+y)*.035)*1.2));}groundGeo.computeVertexNormals();
const ground=new THREE.Mesh(groundGeo,new THREE.MeshStandardMaterial({color:0x66705a,roughness:.95}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);

// Sky light
scene.add(new THREE.HemisphereLight(0xdde5d8,0x27351f,2.1));const sun=new THREE.DirectionalLight(0xffe7c2,3);sun.position.set(-45,70,25);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-80;sun.shadow.camera.right=80;sun.shadow.camera.top=80;sun.shadow.camera.bottom=-80;scene.add(sun);

// Trees
const trees=[];const trunks=new THREE.CylinderGeometry(.35,1.1,7,7), crown=new THREE.ConeGeometry(3.7,9,7);const tm=new THREE.MeshStandardMaterial({color:0x3b4633,roughness:1}), cm=new THREE.MeshStandardMaterial({color:0x46583b,roughness:1});
for(let i=0;i<260;i++){const x=(Math.random()-.5)*220,z=(Math.random()-.5)*220;if(Math.hypot(x,z)<10)continue;const g=new THREE.Group();const trunk=new THREE.Mesh(trunks,tm);trunk.position.y=3.5;trunk.castShadow=true;const top=new THREE.Mesh(crown,cm);top.position.y=9;top.castShadow=true;g.add(trunk,top);g.position.set(x,(Math.sin(x*.09)*Math.cos(z*.08)*1.7+Math.sin((x+z)*.035)*1.2)-.2,z);g.rotation.y=Math.random()*6;g.scale.setScalar(.7+Math.random()*.55);scene.add(g);trees.push(g)}

// Cabin / landmark
const cabin=new THREE.Group();const wall=new THREE.Mesh(new THREE.BoxGeometry(16,7,12),new THREE.MeshStandardMaterial({color:0x4b4435,roughness:.9}));wall.position.y=3.5;wall.castShadow=true;cabin.add(wall);const roof=new THREE.Mesh(new THREE.ConeGeometry(12,5,4),new THREE.MeshStandardMaterial({color:0x2d2d25,roughness:1}));roof.position.y=9;roof.rotation.y=Math.PI/4;roof.scale.z=.75;roof.castShadow=true;cabin.add(roof);for(const x of [-5,5]){const win=new THREE.Mesh(new THREE.BoxGeometry(2.5,2.5,.15),new THREE.MeshStandardMaterial({color:0xffc86b,emissive:0xff9d32,emissiveIntensity:2}));win.position.set(x,4.2,6.08);cabin.add(win)}cabin.position.set(-28,-.2,-38);scene.add(cabin);

// Radio tower
const tower=new THREE.Group();for(let y=0;y<20;y+=4){const ring=new THREE.Mesh(new THREE.TorusGeometry(3-y*.08, .09,4,6),new THREE.MeshStandardMaterial({color:0x9a8f75,metalness:.7}));ring.position.y=y;ring.rotation.x=Math.PI/2;tower.add(ring)}for(let s=-1;s<=1;s+=2){const beam=new THREE.Mesh(new THREE.BoxGeometry(.12,22,.12),new THREE.MeshStandardMaterial({color:0x756d5c,metalness:.6}));beam.position.set(s*2,11,0);tower.add(beam)}tower.position.set(38,0,-48);scene.add(tower);

// Rocks, campfire, collectibles
const rocks=[];for(let i=0;i<45;i++){const r=new THREE.Mesh(new THREE.DodecahedronGeometry(.6+Math.random(),0),new THREE.MeshStandardMaterial({color:0x77766b,roughness:1}));r.position.set((Math.random()-.5)*180,.4,(Math.random()-.5)*180);r.scale.y=.5+Math.random();r.castShadow=true;scene.add(r);rocks.push(r)}
const fire=new THREE.Group();const glow=new THREE.PointLight(0xff7b32,0,14);glow.position.y=2;fire.add(glow);const logMat=new THREE.MeshStandardMaterial({color:0x3a2417});for(const a of [0,Math.PI/2]){const l=new THREE.Mesh(new THREE.CylinderGeometry(.18,.22,2.5,6),logMat);l.rotation.z=Math.PI/2;l.rotation.y=a;l.position.y=.25;fire.add(l)}for(let i=0;i<8;i++){const f=new THREE.Mesh(new THREE.ConeGeometry(.25,.9+Math.random(),5),new THREE.MeshBasicMaterial({color:i%2?0xff4b16:0xffb32e}));f.position.set((Math.random()-.5)*.8,.7,(Math.random()-.5)*.8);fire.add(f)}fire.position.set(4,0,6);scene.add(fire);

// Player
const player=new THREE.Group();const body=new THREE.Mesh(new THREE.CylinderGeometry(.55,.65,1.8,8),new THREE.MeshStandardMaterial({color:0x26352f}));body.position.y=1.8;body.castShadow=true;player.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.48,12,8),new THREE.MeshStandardMaterial({color:0xc69d7d}));head.position.y=3.05;head.castShadow=true;player.add(head);const pack=new THREE.Mesh(new THREE.BoxGeometry(.9,1.2,.45),new THREE.MeshStandardMaterial({color:0x5a4a32}));pack.position.set(0,1.8,-.55);player.add(pack);scene.add(player);player.position.set(0,0,18);

let yaw=0,pitch=-.22,keys={},health=100,stamina=100,hunger=72,paused=false,started=false,invOpen=false,last=performance.now(),time=6.7;
const walkPos=new THREE.Vector3();
function groundY(x,z){return Math.sin(x*.09)*Math.cos(z*.08)*1.7+Math.sin((x+z)*.035)*1.2}
function updateCamera(){const dist=8.5;const target=player.position.clone().add(new THREE.Vector3(0,2.8,0));camera.position.copy(target).add(new THREE.Vector3(Math.sin(yaw)*dist*Math.cos(pitch),3.5-Math.sin(pitch)*dist,Math.cos(yaw)*dist*Math.cos(pitch)));camera.lookAt(target)}updateCamera();

addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Escape')togglePause();if(e.code==='KeyI')toggleInv();if(e.code==='KeyE')interact()});addEventListener('keyup',e=>keys[e.code]=false);
let dragging=false,lastX=0,lastY=0;
canvas.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY});addEventListener('pointerup',()=>dragging=false);addEventListener('pointermove',e=>{if(dragging&&started&&!paused){yaw-= (e.clientX-lastX)*.004;pitch=Math.max(-.55,Math.min(.35,pitch+(e.clientY-lastY)*.002));lastX=e.clientX;lastY=e.clientY}});

function interact(){const d=player.position.distanceTo(fire.position);if(d<5){health=Math.min(100,health+8);hunger=Math.min(100,hunger+5);document.getElementById('promptText').textContent='Restored at Campfire';setTimeout(()=>document.getElementById('promptText').textContent='Gather Wood',1000)}}
function togglePause(){if(!started)return;paused=!paused;document.getElementById('pause').classList.toggle('show',paused)}
function toggleInv(){if(!started)return;invOpen=!invOpen;document.getElementById('inventory').classList.toggle('show',invOpen)}
document.getElementById('closeInv').onclick=toggleInv;document.getElementById('resume').onclick=togglePause;
document.getElementById('start').onclick=startGame;document.getElementById('newgame').onclick=startGame;document.getElementById('restart').onclick=()=>location.reload();
document.getElementById('save').onclick=e=>{e.currentTarget.textContent='SAVED ✓';setTimeout(()=>e.currentTarget.textContent='SAVE GAME',1200)};
document.getElementById('craftOpen').onclick=toggleInv;
function startGame(){started=true;document.getElementById('title').classList.add('hidden')}

// Mobile controls
let touchDir={x:0,y:0};for(const [id,x,y] of [['ml',-1,0],['mr',1,0],['mf',0,1],['mb',0,-1]]){const b=document.getElementById(id);b.addPointerCapture?.(0);b.addEventListener('pointerdown',()=>touchDir={x,y});b.addEventListener('pointerup',()=>touchDir={x:0,y:0})}document.getElementById('ma').onclick=interact;

function animate(now){requestAnimationFrame(animate);const dt=Math.min(.04,(now-last)/1000);last=now;if(started&&!paused){time+=dt*.035;const hrs=Math.floor(time)%24,min=Math.floor((time%1)*60);document.getElementById('clock').textContent=String(hrs).padStart(2,'0')+':'+String(min).padStart(2,'0');
  let mx=(keys.KeyD||touchDir.x===1?1:0)-(keys.KeyA||touchDir.x===-1?1:0),mz=(keys.KeyW||touchDir.y===1?1:0)-(keys.KeyS||touchDir.y===-1?1:0);if(mx||mz){const len=Math.hypot(mx,mz);mx/=len;mz/=len;const sprint=keys.ShiftLeft&&stamina>5;const speed=sprint?12:7;const sin=Math.sin(yaw),cos=Math.cos(yaw);player.position.x+=(mx*cos-mz*sin)*speed*dt;player.position.z+=(mx*sin+mz*cos)*speed*dt;player.position.y=groundY(player.position.x,player.position.z);player.rotation.y=yaw+Math.atan2(mx,mz);if(sprint)stamina=Math.max(0,stamina-dt*12);else stamina=Math.min(100,stamina+dt*5)}else stamina=Math.min(100,stamina+dt*8);
  document.getElementById('hpbar').style.width=health+'%';document.getElementById('stbar').style.width=stamina+'%';document.getElementById('healthStat').textContent=Math.round(health);document.getElementById('staminaStat').textContent=Math.round(stamina);document.getElementById('hungerStat').textContent=Math.round(hunger);
  hunger=Math.max(0,hunger-dt*.12);if(hunger<15)health=Math.max(0,health-dt*.5);
  const dist=Math.round(player.position.distanceTo(tower.position));document.getElementById('objdist').textContent='◉ '+dist+' m';
 }
 fire.children.forEach((c,i)=>{if(c.isMesh&&i>8){} });
 updateCamera();
 drawMap();renderer.render(scene,camera)}requestAnimationFrame(animate);

function drawMap(){const c=document.getElementById('map'),x=c.getContext('2d');x.clearRect(0,0,190,190);x.fillStyle='rgba(25,39,33,.92)';x.fillRect(0,0,190,190);x.strokeStyle='rgba(190,205,184,.12)';for(let i=0;i<190;i+=23){x.beginPath();x.moveTo(i,0);x.lineTo(i,190);x.stroke();x.beginPath();x.moveTo(0,i);x.lineTo(190,i);x.stroke()}x.strokeStyle='#738a79';x.lineWidth=2;x.beginPath();x.moveTo(0,145);x.bezierCurveTo(35,110,55,155,90,120);x.bezierCurveTo(120,95,130,75,190,45);x.stroke();x.fillStyle='#dbb768';x.beginPath();x.arc(95+player.position.x*.35,95+player.position.z*.35,4,0,7);x.fill();x.strokeStyle='#d9c56f';x.beginPath();x.arc(95+tower.position.x*.35,95+tower.position.z*.35,7,0,7);x.stroke()}

addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
