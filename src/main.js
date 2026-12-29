import * as THREE from 'three';

const $ = (id) => document.getElementById(id);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x91a69a);
scene.fog = new THREE.FogExp2(0x82958a, 0.011);
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 500);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('game').appendChild(renderer.domElement);

const hemi = new THREE.HemisphereLight(0xdde9d5, 0x1b2417, 1.8);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe7b5, 2.4);
sun.position.set(-40, 60, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -60; sun.shadow.camera.right = 60;
sun.shadow.camera.top = 60; sun.shadow.camera.bottom = -60;
scene.add(sun);

const terrain = new THREE.Mesh(new THREE.PlaneGeometry(240, 240, 64, 64), new THREE.MeshStandardMaterial({ color: 0x3b5134, roughness: 1 }));
const terrainPositions = terrain.geometry.attributes.position;
for (let i = 0; i < terrainPositions.count; i++) {
  const x = terrainPositions.getX(i), y = terrainPositions.getY(i);
  terrainPositions.setZ(i, Math.sin(x * 0.09) * 0.8 + Math.cos(y * 0.07) * 0.6 + (Math.random() - 0.5) * 0.12);
}
terrain.geometry.computeVertexNormals(); terrain.rotation.x = -Math.PI / 2; terrain.receiveShadow = true; scene.add(terrain);

function box(w, h, d, color, x, y, z, parent = scene) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.82 }));
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
// Crash clearing and cabin ruin.
box(18, 0.6, 18, 0x26331f, 0, -0.25, 0);
box(8, 3, 0.35, 0x57432d, -7, 1.5, -12); box(0.35, 3, 8, 0x57432d, -11, 1.5, -8);
box(8, 3, 0.35, 0x57432d, -7, 1.5, -4); box(8, 0.35, 0.35, 0x6a5637, -7, 3.1, -12);
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3522, roughness: 1 });
const leafMat = new THREE.MeshStandardMaterial({ color: 0x243e27, roughness: 0.9 });
for (let i = 0; i < 180; i++) {
  const x = (Math.random() - 0.5) * 210, z = (Math.random() - 0.5) * 210;
  if (Math.abs(x) < 12 && Math.abs(z) < 15) continue;
  const h = 5 + Math.random() * 8;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.55, h, 6), trunkMat);
  trunk.position.set(x, h / 2, z); trunk.castShadow = true; scene.add(trunk);
  for (let j = 0; j < 2; j++) {
    const crown = new THREE.Mesh(new THREE.ConeGeometry(2.2 - j * 0.35, h * 0.55, 7), leafMat);
    crown.position.set(x, h * 0.72 + j * 1.5, z); crown.castShadow = true; scene.add(crown);
  }
}

const state = { wood: 3, stone: 2, cloth: 1, berries: 2, stick: 2, waterBottles: 1, health: 100, stamina: 100, hunger: 100, thirst: 100, day: 1, time: 0.28, quest: 0, crafts: 0, crafted: {}, gathered: [], shelters: [], character: 'Survivor', characterApplied: false, guardianHealth: 100, ending: '', playerX: 0, playerZ: 8 };
try {
  const saved = JSON.parse(localStorage.getItem('wildshadow-save'));
  if (saved && saved.version === 2) Object.assign(state, saved);
} catch { /* Continue with a fresh run when storage is unavailable. */ }
const validCharacters = ['Survivor', 'Builder', 'Explorer', 'Medic'];
if (!validCharacters.includes(state.character)) state.character = 'Survivor';
state.quest = THREE.MathUtils.clamp(Math.floor(Number(state.quest) || 0), 0, 3);
state.gathered = Array.isArray(state.gathered) ? state.gathered.filter((id) => typeof id === 'string') : [];
state.shelters = Array.isArray(state.shelters) ? state.shelters.filter((item) => item && Number.isFinite(Number(item.x)) && Number.isFinite(Number(item.z))).map((item) => ({ x: Number(item.x), z: Number(item.z) })) : [];
state.crafted = state.crafted && typeof state.crafted === 'object' ? state.crafted : {};
state.characterApplied = Boolean(state.characterApplied);
if (!['', 'escaped', 'lost'].includes(state.ending)) state.ending = '';
const resources = [];
function addResource(type, color, x, z) {
  const mesh = new THREE.Mesh(type === 'stone' ? new THREE.DodecahedronGeometry(0.75, 0) : new THREE.CylinderGeometry(0.18, 0.25, 2.2, 6), new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
  mesh.position.set(x, type === 'stone' ? 0.7 : 1.05, z); mesh.userData = { type, amount: type === 'stone' ? 3 : 5, active: true };
  mesh.castShadow = true; scene.add(mesh); resources.push(mesh);
}
let resourceSeed = 0x51a7;
const resourceRandom = () => {
  resourceSeed = (resourceSeed * 1664525 + 1013904223) >>> 0;
  return resourceSeed / 0x100000000;
};
for (let i = 0; i < 32; i++) {
  const x = (resourceRandom() - 0.5) * 95, z = (resourceRandom() - 0.5) * 95;
  if (Math.abs(x) < 13 && Math.abs(z) < 13) continue;
  addResource(i % 3 ? 'wood' : 'stone', i % 3 ? 0x6b4b2e : 0x77786f, x, z);
  const resource = resources[resources.length - 1];
  resource.userData.id = `resource-${i}`;
  if (state.gathered.includes(resource.userData.id)) {
    resource.userData.active = false;
    resource.visible = false;
  }
}

// A radio relay points the survivor toward the heart of the forest.
const relay = new THREE.Group();
box(1.6, 3.4, 1.6, 0x4b5144, 0, 1.7, 0, relay);
const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.08, 8, 6), new THREE.MeshStandardMaterial({ color: 0x9b9b7b }));
antenna.position.set(0, 7.3, 0); relay.add(antenna);
const dish = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x777b68, side: THREE.DoubleSide }));
dish.position.set(0, 6.3, 0); dish.rotation.x = Math.PI; relay.add(dish);
const beacon = new THREE.PointLight(0xa4e6ff, 1.5, 15); beacon.position.y = 5; relay.add(beacon);
relay.position.set(28, 0, -36); scene.add(relay);
const beaconOrb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0x9be4ff }));
beaconOrb.position.set(28, 5, -36); scene.add(beaconOrb);

// Guardian arena / ancient ruin.
const arena = new THREE.Group();
for (let i = 0; i < 6; i++) {
  const a = i * Math.PI / 3;
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 5, 7), new THREE.MeshStandardMaterial({ color: 0x565747, roughness: 1 }));
  pillar.position.set(Math.cos(a) * 7, 2.5, Math.sin(a) * 7); pillar.castShadow = true; arena.add(pillar);
}
const rune = new THREE.Mesh(new THREE.TorusGeometry(4, 0.09, 8, 40), new THREE.MeshBasicMaterial({ color: 0x70a98b }));
rune.rotation.x = Math.PI / 2; rune.position.y = 0.12; arena.add(rune); arena.position.set(48, 0, -47); scene.add(arena);

const fire = new THREE.Group();
for (let i = 0; i < 7; i++) {
  const log = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2, 6), trunkMat);
  log.rotation.z = Math.PI / 2; log.rotation.y = i * Math.PI / 3.5; log.position.y = 0.18; fire.add(log);
}
const flame = new THREE.PointLight(0xff8b3d, 3, 20); flame.position.y = 1.2; fire.add(flame);
const flameMesh = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.8, 7), new THREE.MeshBasicMaterial({ color: 0xff7b24 }));
flameMesh.position.y = 0.9; fire.add(flameMesh); fire.position.set(4, 0.2, 6); scene.add(fire);

const player = new THREE.Group();
const bodyMat = new THREE.MeshStandardMaterial({ color: 0x6f7d64, roughness: 0.8 });
const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.4, 4, 8), bodyMat); body.position.y = 1.55; body.castShadow = true; player.add(body);
const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 8), new THREE.MeshStandardMaterial({ color: 0x8c6a50 })); head.position.y = 2.75; head.castShadow = true; player.add(head);
scene.add(player);
player.position.set(THREE.MathUtils.clamp(Number.isFinite(Number(state.playerX)) ? Number(state.playerX) : 0, -118, 118), 0, THREE.MathUtils.clamp(Number.isFinite(Number(state.playerZ)) ? Number(state.playerZ) : 8, -118, 118));

const enemies = [];
function createEnemy(x, z, boss = false) {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color: boss ? 0x473a35 : 0x242a25, roughness: 0.6, emissive: boss ? 0x190806 : 0x080b09 });
  const core = new THREE.Mesh(new THREE.CapsuleGeometry(boss ? 1.25 : 0.8, boss ? 2.2 : 1.2, 4, 8), material);
  core.position.y = boss ? 2.6 : 1.6; core.castShadow = true; group.add(core);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(boss ? 0.17 : 0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff996b }));
    eye.position.set(side * (boss ? 0.42 : 0.25), boss ? 3.15 : 2.1, boss ? 0.95 : 0.55); group.add(eye);
  }
  group.position.set(x, 0, z); group.userData = { hp: boss ? state.guardianHealth : 100, active: true, boss, hitCooldown: 0 }; group.active = true; scene.add(group); enemies.push(group); return group;
}
for (let i = 0; i < 8; i++) createEnemy((Math.random() - 0.5) * 130, (Math.random() - 0.5) * 130);
const guardian = createEnemy(48, -47, true);
if (state.guardianHealth <= 0 || state.quest >= 3) {
  guardian.active = false;
  guardian.userData.active = false;
  guardian.visible = false;
  guardian.userData.hp = 0;
}

const keys = {};
let playing = false, yaw = 0, pitch = 0.15, drag = false, nearest = null, attackCooldown = 0;
addEventListener('keydown', (event) => {
  keys[event.code] = true;
  if (event.code === 'KeyE') interact();
  if (event.code === 'KeyI') toggleMenu('inventory');
  if (event.code === 'KeyF' || event.code === 'Space') attack();
  if (event.code === 'KeyB') buildCamp();
  if (event.code === 'Escape') closeMenu();
});
addEventListener('keyup', (event) => { keys[event.code] = false; });
addEventListener('mousedown', () => { drag = true; });
addEventListener('mouseup', () => { drag = false; });
addEventListener('mousemove', (event) => {
  if (drag && playing && !$('menu').classList.contains('hidden')) return;
  if (drag && playing) { yaw -= event.movementX * 0.002; pitch = Math.max(-0.25, Math.min(0.55, pitch - event.movementY * 0.001)); }
});

let joystick = { x: 0, y: 0 };
const joy = $('joy'), knob = $('knob'); let joyTouch = null;
joy.addEventListener('touchstart', (event) => { joyTouch = event.changedTouches[0].identifier; }, { passive: true });
joy.addEventListener('touchmove', (event) => {
  for (const touch of event.changedTouches) if (touch.identifier === joyTouch) {
    const rect = joy.getBoundingClientRect(); let x = touch.clientX - (rect.left + rect.width / 2), y = touch.clientY - (rect.top + rect.height / 2);
    const distance = Math.hypot(x, y), max = 36; if (distance > max) { x = x / distance * max; y = y / distance * max; }
    knob.style.transform = `translate(${x}px,${y}px)`; joystick = { x: x / max, y: y / max };
  }
}, { passive: true });
function releaseJoy() { joystick = { x: 0, y: 0 }; knob.style.transform = ''; joyTouch = null; }
joy.addEventListener('touchend', releaseJoy); joy.addEventListener('touchcancel', releaseJoy);
$('interact').onclick = interact; $('attack').onclick = attack; $('jump').onclick = () => { if (playing && player.position.y < 0.05) player.userData.vy = 6; };
$('bag').onclick = () => toggleMenu('inventory'); $('map').onclick = () => toggleMenu('map');
$('begin').onclick = beginGame; $('restart').onclick = () => { localStorage.removeItem('wildshadow-save'); location.reload(); };
$('dialogueContinue').onclick = () => { $('dialogue').classList.add('hidden'); setQuest(2); notify('The signal reveals an ancient presence in the northern ruins.'); };
document.querySelectorAll('.character').forEach((card) => {
  card.classList.toggle('selected', card.dataset.character === state.character);
  card.onclick = () => {
    if (state.characterApplied) return;
    document.querySelectorAll('.character').forEach((item) => item.classList.remove('selected'));
    card.classList.add('selected'); state.character = card.dataset.character;
  };
});

function beginGame() {
  if (state.ending) {
    notify('This journey has ended. Choose NEW JOURNEY to begin again.');
    return;
  }
  playing = true; $('start').classList.add('hidden');
  if (!state.characterApplied) {
    if (state.character === 'Builder') { state.wood += 2; state.stone += 1; }
    if (state.character === 'Explorer') state.stamina = 125;
    if (state.character === 'Medic') state.health = 120;
    state.characterApplied = true;
  }
  updateQuest(); updateBars(); saveGame();
  notify(`You are ${state.character}. Find supplies before nightfall.`);
}
function notify(text) {
  const notice = document.createElement('div'); notice.className = 'notice'; notice.textContent = text; $('toast').appendChild(notice);
  setTimeout(() => notice.remove(), 3500);
}
function damageHit() { const layer = $('damage'); layer.classList.remove('hit'); void layer.offsetWidth; layer.classList.add('hit'); }
function closeMenu() { $('menu').classList.add('hidden'); }
function toggleMenu(tab) {
  if (!playing) return;
  const menu = $('menu');
  if (!menu.classList.contains('hidden')) { closeMenu(); return; }
  menu.classList.remove('hidden'); renderMenu(tab);
}

function setQuest(stage) { state.quest = stage; updateQuest(); saveGame(); }
function updateQuest() {
  const title = $('questText'), sub = $('questSub'), chapter = $('chapter');
  if (state.quest === 0) {
    chapter.textContent = 'Chapter I · The Crash'; title.innerHTML = '<strong>Prepare for the night</strong>';
    sub.textContent = `Gather wood ${Math.min(state.wood, 5)}/5 · stone ${Math.min(state.stone, 3)}/3`;
    if (state.wood >= 5 && state.stone >= 3) { state.quest = 1; chapter.textContent = 'Chapter II · The Signal'; title.innerHTML = '<strong>Find the research relay</strong>'; sub.textContent = 'Follow the blue beacon northeast'; notify('Supplies secured · Chapter II unlocked'); saveGame(); }
  } else if (state.quest === 1) {
    chapter.textContent = 'Chapter II · The Signal'; title.innerHTML = '<strong>Find the research relay</strong>'; sub.textContent = 'Follow the blue beacon northeast';
  } else if (state.quest === 2) {
    chapter.textContent = 'Chapter III · The Guardian'; title.innerHTML = '<strong>Defeat the Ancient Guardian</strong>'; sub.textContent = 'Enter the rune circle in the northern ruins';
  } else {
    chapter.textContent = 'Epilogue · First Light'; title.innerHTML = '<strong>Reach the forest edge</strong>'; sub.textContent = 'The signal is restored. Find your way home.';
  }
  if (state.quest === 2 && guardian) { $('bossbar').classList.add('show'); $('bosshp').style.width = `${Math.max(0, guardian.userData.hp)}%`; }
  else $('bossbar').classList.remove('show');
}
function updateBars() {
  $('hp').style.width = `${Math.max(0, Math.min(100, state.health))}%`;
  $('st').style.width = `${Math.max(0, Math.min(100, state.stamina))}%`;
  $('food').style.width = `${Math.max(0, state.hunger)}%`; $('water').style.width = `${Math.max(0, state.thirst)}%`;
}

function interact() {
  if (!playing || !nearest) return;
  if (nearest.kind === 'resource') {
    const resource = nearest.object, type = resource.userData.type;
    state[type] += resource.userData.amount;
    if (!state.gathered.includes(resource.userData.id)) state.gathered.push(resource.userData.id);
    resource.userData.active = false; resource.visible = false;
    notify(`Collected ${resource.userData.amount} ${type}`); updateQuest(); saveGame(); return;
  }
  if (nearest.kind === 'relay') {
    if (state.quest === 1) {
      $('dialogueText').textContent = '...if anyone is listening, the evacuation point is lost. The old stone ring is awake. There is a way out, but something guards the path. Do not let it reach the relay.';
      $('dialogue').classList.remove('hidden');
    } else notify(state.quest < 1 ? 'The relay needs power. Gather wood and stone first.' : 'The relay crackles with a steady signal.');
    return;
  }
  if (nearest.kind === 'fire') eatOrDrink();
  if (nearest.kind === 'exit' && state.quest === 3) completeEnding();
}
function attack() {
  if (!playing || attackCooldown > 0) return;
  attackCooldown = 0.45;
  let target = null, closest = 3.7;
  for (const enemy of enemies) {
    if (!enemy.active || (enemy.userData.boss && state.quest < 2)) continue;
    const distance = enemy.position.distanceTo(player.position);
    if (distance < closest) { closest = distance; target = enemy; }
  }
  if (!target) { notify('Your strike cuts through empty air.'); return; }
  const damage = (state.character === 'Explorer' ? 42 : 35) + (state.crafted.axe > 0 ? 15 : 0);
  target.userData.hp -= damage; target.rotation.y = Math.atan2(player.position.x - target.position.x, player.position.z - target.position.z);
  if (target.userData.boss) { state.guardianHealth = Math.max(0, target.userData.hp); $('bosshp').style.width = `${state.guardianHealth}%`; }
  if (target.userData.hp <= 0) {
    target.active = false; target.userData.active = false; target.visible = false;
    if (target.userData.boss) { setQuest(3); notify('The Guardian falls. A path opens at the forest edge.'); }
    else { state.wood += 1; notify('Shadow creature defeated · +1 wood'); }
  } else notify(target.userData.boss ? `Guardian struck · ${Math.max(0, Math.ceil(target.userData.hp))}% remains` : 'Shadow creature struck');
  saveGame();
}
function placeShelter(x, z) {
  const shelter = new THREE.Group();
  box(3, 0.15, 3, 0x8a633d, 0, 0.15, 0, shelter);
  const roof = box(3.4, 0.15, 2.3, 0x53432d, 0, 1.8, 0, shelter); roof.rotation.z = -0.42;
  shelter.position.set(x, 0, z); scene.add(shelter);
}
function buildCamp() {
  if (state.wood < 4 || state.stone < 2) { notify('A shelter costs 4 wood and 2 stone.'); return false; }
  state.wood -= 4; state.stone -= 2;
  state.crafted.camp = (state.crafted.camp || 0) + 1;
  state.crafts++;
  const location = { x: player.position.x + 2, z: player.position.z + 2 };
  state.shelters.push(location);
  placeShelter(location.x, location.z);
  notify('Camp shelter built. You can rest by the fire.'); saveGame(); updateQuest(); return true;
}
state.shelters.forEach((location) => placeShelter(location.x, location.z));

function eatOrDrink() {
  if (state.berries > 0 && state.hunger < 96) { state.berries--; state.hunger = Math.min(100, state.hunger + 25); notify('Ate forest berries · hunger restored'); }
  else if (state.waterBottles > 0 && state.thirst < 96) { state.waterBottles--; state.thirst = Math.min(100, state.thirst + 35); notify('Drank clean water · thirst restored'); }
  else if (state.health < 100) { state.health = Math.min(100, state.health + 15); notify('Rested beside the fire · health restored'); }
  else notify('You are not hungry or thirsty.');
  updateBars(); saveGame();
}
function saveGame() {
  try {
    state.playerX = player.position.x;
    state.playerZ = player.position.z;
    localStorage.setItem('wildshadow-save', JSON.stringify({ ...state, version: 2 }));
  } catch { /* Storage may be disabled. */ }
}

function renderMenu(tab) {
  document.querySelectorAll('.tab').forEach((item) => item.classList.toggle('active', item.dataset.tab === tab));
  const content = $('menuContent');
  if (tab === 'inventory') {
    const items = { Wood: state.wood, Stone: state.stone, Cloth: state.cloth, Berries: state.berries, Sticks: state.stick, 'Clean water': state.waterBottles, 'Stone hatchets': state.crafted.axe || 0, 'Signal torches': state.crafted.torch || 0, Shelters: state.crafted.camp || 0 };
    content.innerHTML = `<div class="grid">${Object.entries(items).map(([name, amount]) => `<div class="slot">${name}<b>${amount}</b></div>`).join('')}</div><p>Carry load: ${state.wood + state.stone + state.cloth + state.berries + state.stick}/40</p><p>Survivor: ${state.character} · Day ${state.day}</p><button class="secondary" id="saveButton">SAVE GAME</button>`;
    $('saveButton').onclick = () => { saveGame(); notify('Journey saved locally.'); };
  } else if (tab === 'craft') {
    content.innerHTML = '<div class="craft"><div class="recipe" data-r="axe"><b>Stone Hatchet</b><span>4 wood · 3 stone</span></div><div class="recipe" data-r="torch"><b>Signal Torch</b><span>2 wood · 1 cloth</span></div><div class="recipe" data-r="camp"><b>Camp Shelter</b><span>4 wood · 2 stone</span></div><div class="recipe" data-r="water"><b>Clean Water</b><span>1 cloth · 1 berries</span></div></div><p>Crafting is performed instantly from gathered supplies.</p>';
    content.querySelectorAll('.recipe').forEach((recipe) => recipe.onclick = () => craft(recipe.dataset.r));
  } else {
    const stages = ['Gather wood and stone to prepare for the night.', 'Locate the blue research relay northeast of the crash.', 'Reach the rune circle and defeat the Ancient Guardian.', 'Travel west to the forest edge and complete your escape.'];
    content.innerHTML = `<h3>BLACKWOOD FOREST · DAY ${state.day}</h3><p>${stages[Math.min(state.quest, stages.length - 1)]}</p><p><b>Current location:</b> ${state.quest === 0 ? 'Crash clearing' : state.quest === 1 ? 'Deep forest · relay signal detected' : state.quest === 2 ? 'Northern ruins · guardian active' : 'Signal path · west edge'}</p><p><b>Conditions:</b> ${state.time * 24 < 5 || state.time * 24 > 20 ? 'Night · hostile activity increased' : 'Foggy woodland'}<br><b>Threat:</b> ${state.quest >= 2 ? 'Severe' : 'Moderate'}</p><p><b>Controls:</b> WASD / joystick to move · Shift to sprint · E to interact · F or Space to attack · I for pack · B to build.</p>`;
  }
}
document.querySelectorAll('.tab').forEach((tab) => tab.onclick = () => renderMenu(tab.dataset.tab));
function craft(recipe) {
  const recipes = {
    axe: [state.wood >= 4 && state.stone >= 3, () => { state.wood -= 4; state.stone -= 3; state.crafted.axe = (state.crafted.axe || 0) + 1; state.crafts++; }],
    torch: [state.wood >= 2 && state.cloth >= 1, () => { state.wood -= 2; state.cloth--; state.crafted.torch = (state.crafted.torch || 0) + 1; state.crafts++; }],
    camp: [state.wood >= 4 && state.stone >= 2, () => buildCamp()],
    water: [state.berries >= 1 && state.cloth >= 1, () => { state.berries--; state.cloth--; state.waterBottles++; state.crafts++; }],
  };
  const item = recipes[recipe];
  if (!item || !item[0]) { notify('You do not have the required materials.'); return; }
  item[1]();
  if (recipe !== 'camp') notify('Crafted successfully.');
  updateQuest(); saveGame(); renderMenu('craft');
}

function completeEnding() {
  state.ending = 'escaped'; saveGame(); playing = false;
  $('endingTitle').textContent = 'FIRST LIGHT';
  $('endingText').textContent = 'The relay comes alive behind you. At dawn, a rescue beacon answers from beyond Blackwood. You survived the forest—and gave the last survivors a way home.';
  $('ending').classList.remove('hidden');
}
function gameOver() {
  state.ending = 'lost'; saveGame(); playing = false;
  $('endingTitle').textContent = 'LOST TO THE WILDS';
  $('endingText').textContent = 'The forest grows quiet again. Your supplies and discoveries remain in this saved run; begin a new journey to try another path.';
  $('ending').classList.remove('hidden');
}

let clock = new THREE.Clock(), saveTimer = 0, step = 0, damageTimer = 0;
function updateNearest() {
  nearest = null; let distance = 4.1;
  const consider = (kind, object, max = distance) => {
    const d = object.position.distanceTo(player.position);
    if (d < max && d < distance) { distance = d; nearest = { kind, object }; }
  };
  for (const resource of resources) if (resource.userData.active) consider('resource', resource);
  if (state.quest === 1) consider('relay', relay, 4.5);
  if (player.position.distanceTo(fire.position) < distance) { distance = player.position.distanceTo(fire.position); nearest = { kind: 'fire', object: fire }; }
  const exitPoint = new THREE.Vector3(-108, 0, 8);
  if (state.quest === 3 && player.position.distanceTo(exitPoint) < 8) nearest = { kind: 'exit', object: player };
  const prompt = $('prompt');
  if (!nearest) { prompt.classList.remove('show'); return; }
  prompt.textContent = nearest.kind === 'resource' ? `E · Gather ${nearest.object.userData.type}` : nearest.kind === 'relay' ? 'E · Access research relay' : nearest.kind === 'fire' ? 'E · Rest / consume' : 'E · Leave Blackwood';
  prompt.classList.add('show');
}
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  attackCooldown = Math.max(0, attackCooldown - dt); damageTimer = Math.max(0, damageTimer - dt);
  if (playing) {
    state.time = (state.time + dt * 0.006) % 1;
    const hour = state.time * 24, night = hour < 5 || hour > 20;
    sun.intensity = night ? 0.15 : 1.8; scene.background.set(night ? 0x07120e : 0x91a69a); scene.fog.color.set(night ? 0x07120e : 0x82958a); hemi.intensity = night ? 0.35 : 1.8;
    const forward = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) - joystick.y;
    const sideways = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joystick.x;
    const sprinting = (keys.ShiftLeft || keys.ShiftRight) && state.stamina > 2 && (forward || sideways);
    const speed = sprinting ? 8.5 : 4.8;
    if (forward || sideways) {
      const angle = Math.atan2(sideways, forward) + yaw;
      player.position.x += Math.sin(angle) * speed * dt; player.position.z += Math.cos(angle) * speed * dt;
      player.rotation.y = angle; step += dt * (sprinting ? 14 : 10); body.position.y = 1.55 + Math.sin(step) * 0.035;
      if (sprinting) state.stamina = Math.max(0, state.stamina - dt * 13);
    } else state.stamina = Math.min(state.character === 'Explorer' ? 125 : 100, state.stamina + dt * 7);
    if (player.userData.vy !== undefined) {
      player.userData.vy -= 16 * dt; player.position.y += player.userData.vy * dt;
      if (player.position.y < 0) { player.position.y = 0; delete player.userData.vy; }
    }
    player.position.x = THREE.MathUtils.clamp(player.position.x, -118, 118); player.position.z = THREE.MathUtils.clamp(player.position.z, -118, 118);
    const direction = new THREE.Vector3(Math.sin(yaw), 0, -Math.cos(yaw));
    const desired = player.position.clone().add(direction.multiplyScalar(-7)).add(new THREE.Vector3(0, 4.2 + pitch * 3, 0));
    camera.position.lerp(desired, 1 - Math.pow(0.001, dt)); camera.lookAt(player.position.x, 1.8, player.position.z);
    updateNearest();
    for (const enemy of enemies) {
      if (!enemy.active || (enemy.userData.boss && state.quest < 2)) continue;
      const d = enemy.position.distanceTo(player.position);
      if (d < (enemy.userData.boss ? 25 : 18)) {
        const towards = player.position.clone().sub(enemy.position).normalize();
        if (d > (enemy.userData.boss ? 3.2 : 1.8)) enemy.position.addScaledVector(towards, dt * (enemy.userData.boss ? 1.45 : 2.1));
        enemy.lookAt(player.position.x, enemy.position.y, player.position.z);
        enemy.userData.hitCooldown -= dt;
        if (d < (enemy.userData.boss ? 4 : 2.2) && enemy.userData.hitCooldown <= 0) {
          state.health -= enemy.userData.boss ? 17 : 8; enemy.userData.hitCooldown = enemy.userData.boss ? 1.25 : 1.6; damageHit();
        }
      }
    }
    state.hunger = Math.max(0, state.hunger - dt * 0.22); state.thirst = Math.max(0, state.thirst - dt * 0.34);
    if (state.hunger === 0 || state.thirst === 0) state.health -= dt * 2;
    if (state.health <= 0) gameOver();
    updateBars(); saveTimer += dt;
    if (saveTimer > 20) { saveGame(); saveTimer = 0; }
    $('compass').textContent = `${Math.round((yaw * -57.2957 + 360) % 360)}°  |  ${Math.floor(hour).toString().padStart(2, '0')}:${Math.floor((hour % 1) * 60).toString().padStart(2, '0')}`;
  } else {
    camera.position.lerp(new THREE.Vector3(0, 7, 15), 0.02); camera.lookAt(0, 1, 0);
  }
  const pulse = 0.85 + Math.sin(performance.now() * 0.004) * 0.15;
  beaconOrb.scale.setScalar(pulse); beacon.intensity = 1.3 + Math.sin(performance.now() * 0.005) * 0.45;
  flameMesh.scale.setScalar(0.8 + Math.sin(performance.now() * 0.012) * 0.18); flame.intensity = 2.5 + Math.sin(performance.now() * 0.008) * 0.5;
  renderer.render(scene, camera);
}

addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
updateQuest(); updateBars();
if (state.quest >= 2) $('bossbar').classList.add('show');
if (state.quest > 0 && !state.ending) $('startText').textContent = 'Your last journey is saved. Continue as the same survivor, or begin anew.';
if (state.ending === 'escaped') { $('startText').textContent = 'You have already escaped Blackwood. Begin again to replay the journey.'; }
animate();
