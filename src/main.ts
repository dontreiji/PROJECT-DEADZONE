import * as pc from 'playcanvas';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const stats = document.querySelector<HTMLDivElement>('#stats')!;
const message = document.querySelector<HTMLDivElement>('#message')!;
const intro = document.querySelector<HTMLDivElement>('#intro')!;
const startButton = document.querySelector<HTMLButtonElement>('#start')!;
const vrButton = document.querySelector<HTMLButtonElement>('#vr')!;
const vrNotice = document.querySelector<HTMLParagraphElement>('#vrNotice')!;
const sensitivityInput = document.querySelector<HTMLInputElement>('#sensitivity')!;
const sensitivityValue = document.querySelector<HTMLElement>('#sensitivityValue')!;
const coverButton = document.querySelector<HTMLButtonElement>('#cover')!;
const reloadButton = document.querySelector<HTMLButtonElement>('#reload')!;
const reloadModeInput = document.querySelector<HTMLSelectElement>('#reloadMode')!;

const app = new pc.Application(canvas, {
  mouse: new pc.Mouse(canvas),
  keyboard: new pc.Keyboard(window),
  graphicsDeviceOptions: { antialias: true, powerPreference: 'high-performance' }
});
app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
app.setCanvasResolution(pc.RESOLUTION_AUTO);
app.scene.ambientLight = new pc.Color(0.42, 0.46, 0.5);
app.start();

const camera = new pc.Entity('Camera');
camera.addComponent('camera', { clearColor: new pc.Color(0.035, 0.055, 0.07), fov: 68 });
camera.setPosition(0, 1.65, 5.8);
camera.lookAt(0, 1.5, -5);
app.root.addChild(camera);

function material(color: pc.Color, metalness = 0, gloss = 0.35) {
  const m = new pc.StandardMaterial();
  m.diffuse = color; m.metalness = metalness; m.shininess = gloss * 100; m.update();
  return m;
}
const concrete = material(new pc.Color(0.22, 0.26, 0.28));
const wallMat = material(new pc.Color(0.12, 0.17, 0.2));
const red = material(new pc.Color(0.72, 0.12, 0.1), 0.15);
const gold = material(new pc.Color(0.9, 0.52, 0.12), 0.25);
const green = material(new pc.Color(0.12, 0.48, 0.25));
const headMat = material(new pc.Color(0.82, 0.68, 0.54));
const limbMat = material(new pc.Color(0.28, 0.32, 0.35));
const coverMat = material(new pc.Color(0.25, 0.29, 0.3), 0.35);

function box(name: string, position: pc.Vec3, scale: pc.Vec3, mat: pc.StandardMaterial) {
  const e = new pc.Entity(name);
  e.addComponent('render', { type: 'box', material: mat });
  e.setPosition(position); e.setLocalScale(scale); app.root.addChild(e); return e;
}

// Industrial corridor blockout
box('Floor', new pc.Vec3(0, -0.18, -5), new pc.Vec3(9, 0.35, 24), concrete);
box('Ceiling', new pc.Vec3(0, 4.1, -5), new pc.Vec3(9, 0.25, 24), wallMat);
box('Left wall', new pc.Vec3(-4.55, 2, -5), new pc.Vec3(0.3, 4.2, 24), wallMat);
box('Right wall', new pc.Vec3(4.55, 2, -5), new pc.Vec3(0.3, 4.2, 24), wallMat);
for (let z = 3; z >= -15; z -= 4) {
  box('Ceiling beam', new pc.Vec3(0, 3.85, z), new pc.Vec3(8.8, 0.22, 0.28), concrete);
  box('Warning light', new pc.Vec3(0, 3.55, z - 0.2), new pc.Vec3(0.8, 0.08, 0.08), gold);
}
// Waist-high reinforced barricade: the player can lower behind it for cover.
box('Cover barricade', new pc.Vec3(0, 0.48, 4.55), new pc.Vec3(5.8, 0.96, 0.72), coverMat);
box('Cover left brace', new pc.Vec3(-2.55, 0.5, 4.5), new pc.Vec3(0.28, 1.05, 0.9), gold);
box('Cover right brace', new pc.Vec3(2.55, 0.5, 4.5), new pc.Vec3(0.28, 1.05, 0.9), gold);
box('Forward cover barricade', new pc.Vec3(0, 0.48, -7.55), new pc.Vec3(5.8, 0.96, 0.72), coverMat);
box('Forward cover left brace', new pc.Vec3(-2.55, 0.5, -7.55), new pc.Vec3(0.28, 1.05, 0.9), gold);
box('Forward cover right brace', new pc.Vec3(2.55, 0.5, -7.55), new pc.Vec3(0.28, 1.05, 0.9), gold);
// Flank barricades for reinforcements entering from protected positions.
box('Reinforcement cover left A', new pc.Vec3(-3.35, 0.78, -11.1), new pc.Vec3(1.25, 1.55, 0.72), coverMat);
box('Reinforcement cover right A', new pc.Vec3(3.35, 0.78, -12.9), new pc.Vec3(1.25, 1.55, 0.72), coverMat);
box('Reinforcement cover left B', new pc.Vec3(-3.35, 0.78, -16.1), new pc.Vec3(1.25, 1.55, 0.72), coverMat);
box('Reinforcement cover right B', new pc.Vec3(3.35, 0.78, -17.2), new pc.Vec3(1.25, 1.55, 0.72), coverMat);
for (let i = 0; i < 6; i++) {
  box('Crate', new pc.Vec3(i % 2 ? 3.25 : -3.25, 0.65, -2 - i * 2.8), new pc.Vec3(1.1, 1.3, 1.1), concrete);
}

type Target = {
  entity: pc.Entity; alive: boolean; elite: boolean; civilian: boolean;
  head: pc.Entity; torso: pc.Entity; headJoint: pc.Entity;
  joints: pc.Entity[]; deathTime: number; headshot: boolean; group: number; spawnTime: number;
  spawnFrom: pc.Vec3; spawnTo: pc.Vec3; spawnWait: number; spawnElapsed: number; spawning: boolean;
};
const targets: Target[] = [];
function makeLimb(parent: pc.Entity, name: string, y: number, length: number, mat: pc.StandardMaterial, width = 0.16) {
  const part = new pc.Entity(name);
  part.addComponent('render', { type: 'capsule', material: mat });
  part.setLocalScale(width, length * 0.5, width);
  part.setLocalPosition(0, y, 0); parent.addChild(part); return part;
}
function makeTarget(x: number, y: number, z: number, elite = false, civilian = false) {
  const root = new pc.Entity(civilian ? 'Civilian' : elite ? 'Elite hostile' : 'Hostile');
  root.setPosition(x, y, z); app.root.addChild(root);
  const uniform = civilian ? green : elite ? gold : red;
  const torso = new pc.Entity('Torso');
  torso.addComponent('render', { type: 'capsule', material: uniform });
  torso.setLocalScale(elite ? 0.46 : 0.4, 0.48, 0.28); torso.setLocalPosition(0, 1.05, 0); root.addChild(torso);
  const neck = new pc.Entity('Neck'); neck.setLocalPosition(0, 1.48, 0); root.addChild(neck);
  const head = new pc.Entity('Head'); head.addComponent('render', { type: 'sphere', material: headMat });
  head.setLocalScale(0.27, 0.29, 0.27); head.setLocalPosition(0, 0.22, 0); neck.addChild(head);
  const joints: pc.Entity[] = [];
  for (const side of [-1, 1]) {
    const shoulder = new pc.Entity('Shoulder joint'); shoulder.setLocalPosition(side * 0.27, 1.38, 0); root.addChild(shoulder); joints.push(shoulder);
    makeLimb(shoulder, 'Upper arm', -0.22, 0.48, limbMat, 0.13);
    const elbow = new pc.Entity('Elbow joint'); elbow.setLocalPosition(0, -0.43, 0); shoulder.addChild(elbow); joints.push(elbow);
    makeLimb(elbow, 'Forearm', -0.2, 0.43, limbMat, 0.105);
    const hip = new pc.Entity('Hip joint'); hip.setLocalPosition(side * 0.15, 0.78, 0); root.addChild(hip); joints.push(hip);
    makeLimb(hip, 'Thigh', -0.25, 0.56, limbMat, 0.16);
    const knee = new pc.Entity('Knee joint'); knee.setLocalPosition(0, -0.5, 0); hip.addChild(knee); joints.push(knee);
    makeLimb(knee, 'Shin', -0.23, 0.52, limbMat, 0.12);
  }
  const group = z > -9 ? 0 : 1;
  root.enabled = group === 0;
  targets.push({ entity: root, alive: true, elite, civilian, head, torso, headJoint: neck, joints, deathTime: 0, headshot: false, group, spawnTime: 0, spawnFrom: new pc.Vec3(x, y, z), spawnTo: new pc.Vec3(x, y, z), spawnWait: 0, spawnElapsed: 0, spawning: false });
}
makeTarget(-2.1, 0, -3.8);
makeTarget(1.8, 0, -5.2);
makeTarget(0.2, 0, -8.2, true);
makeTarget(-2.6, 0, -10.2);
makeTarget(2.5, 0, -12.2);
makeTarget(-0.2, 0, -14.2, false, true);
makeTarget(2.8, 0, -16.4);
makeTarget(-2.4, 0, -18.2);

// Physical 3D route targets: green with one bar = short; amber with three = long.
const routePlaques: { route: 'short' | 'long'; entity: pc.Entity; position: pc.Vec3 }[] = [];
function makeRoutePlaque(route: 'short' | 'long', x: number, mat: pc.StandardMaterial, bars: number) {
  const root = new pc.Entity(route === 'short' ? 'SHORT ROUTE PLAQUE' : 'LONG ROUTE PLAQUE');
  root.setPosition(x, 1.55, -1.65);
  root.enabled = false;
  app.root.addChild(root);
  const backing = new pc.Entity('Plaque backing');
  backing.addComponent('render', { type: 'box', material: coverMat });
  backing.setLocalScale(1.35, 1.05, 0.18);
  root.addChild(backing);
  const face = new pc.Entity('Colored route plate');
  face.addComponent('render', { type: 'box', material: mat });
  face.setLocalScale(1.16, 0.86, 0.08);
  face.setLocalPosition(0, 0, 0.12);
  root.addChild(face);
  for (let i = 0; i < bars; i++) {
    const stripe = new pc.Entity('Route marker');
    stripe.addComponent('render', { type: 'box', material: headMat });
    stripe.setLocalScale(0.12, 0.5, 0.04);
    stripe.setLocalPosition((i - (bars - 1) / 2) * 0.25, 0, 0.19);
    root.addChild(stripe);
  }
  routePlaques.push({ route, entity: root, position: root.getPosition().clone() });
}
makeRoutePlaque('short', -1.55, green, 1);
makeRoutePlaque('long', 1.55, gold, 3);

let lives = 3, ammo = 12, eliminated = 0, score = 0, inCover = false, active = false;
let reloading = false;
let currentGroup = 0, railMoving = false, railProgress = 0, railDuration = 4.2, railFromZ = 5.8, railToZ = -6.6;
let waitingForRoute = false, railCurveX = 0;
let selectedRoute: 'short' | 'long' = 'short';
let longRouteRewardPending = false;
let reloadMode: 'manual' | 'auto' = (localStorage.getItem('deadzoneReloadMode') as 'manual' | 'auto') || 'manual';
reloadModeInput.value = reloadMode;
reloadModeInput.addEventListener('change', () => {
  reloadMode = reloadModeInput.value === 'auto' ? 'auto' : 'manual';
  localStorage.setItem('deadzoneReloadMode', reloadMode);
});
let sensitivity = Number(localStorage.getItem('deadzoneSensitivity') || '0.12');
sensitivityInput.value = String(sensitivity);
sensitivityValue.textContent = sensitivity.toFixed(2).replace('.', ',');
sensitivityInput.addEventListener('input', () => {
  sensitivity = Number(sensitivityInput.value);
  sensitivityValue.textContent = sensitivity.toFixed(2).replace('.', ',');
  localStorage.setItem('deadzoneSensitivity', String(sensitivity));
});
// Mouse-look: pointer lock keeps the reticle centered while the camera follows mouse motion.
let yaw = 0;
let pitch = 0.8;
const maxPitch = 32;
function updateHud() {
  stats.innerHTML = `VIDAS: ${lives}<br>ALVOS: ${eliminated} / 7<br>PONTUAÇÃO: ${score}<br>MUNIÇÃO: ${ammo} / ∞`;
  coverButton.textContent = inCover ? 'SAIR DO COVER [ESPAÇO]' : 'ENTRAR EM COVER [ESPAÇO]';
}
function toggleCover() {
  if (!active) return;
  inCover = !inCover;
  camera.setPosition(0, inCover ? 0.95 : 1.65, camera.getPosition().z);
  if (inCover && reloadMode === 'auto' && ammo < 12) reload();
  message.textContent = inCover ? 'EM COBERTURA' : 'ELIMINE AS AMEAÇAS';
  updateHud();
}
function reload() {
  if (!active || reloading || ammo === 12) return;
  reloading = true; message.textContent = 'RECARREGANDO...';
  window.setTimeout(() => { ammo = 12; reloading = false; message.textContent = 'ELIMINE AS AMEAÇAS'; updateHud(); }, 900);
}
function chooseRoute(route: 'short' | 'long') {
  if (!active || !waitingForRoute || railMoving) return;
  waitingForRoute = false;
  selectedRoute = route;
  routePlaques.forEach(p => { p.entity.enabled = false; });
  railMoving = true;
  railProgress = 0;
  railFromZ = camera.getPosition().z;
  if (route === 'long') {
    railToZ = -6.6;
    railDuration = 7.0;
    railCurveX = 2.0;
    longRouteRewardPending = true;
    message.textContent = 'ROTA LONGA — EXPLORAÇÃO E RECOMPENSA EXTRA';
  } else {
    railToZ = -6.6;
    railDuration = 3.8;
    railCurveX = 0;
    longRouteRewardPending = false;
    message.textContent = 'ROTA CURTA — AVANÇO RÁPIDO';
  }
}
function shoot() {
  if (!active || (inCover && !waitingForRoute) || reloading) return;
  if (ammo <= 0) { message.textContent = 'SEM MUNIÇÃO — PRESSIONE R'; return; }
  ammo--; updateHud();
  const from = camera.camera!.screenToWorld(canvas.clientWidth / 2, canvas.clientHeight / 2, camera.camera!.nearClip);
  const to = camera.camera!.screenToWorld(canvas.clientWidth / 2, canvas.clientHeight / 2, camera.camera!.farClip);
  const direction = to.sub(from).normalize();
  if (waitingForRoute) {
    let selected: 'short' | 'long' | null = null;
    let plaqueError = Infinity;
    for (const plaque of routePlaques) {
      if (!plaque.entity.enabled) continue;
      const toPlate = plaque.position.clone().sub(camera.getPosition());
      const alignment = toPlate.normalize().dot(direction);
      const error = 1 - alignment;
      if (alignment > 0.992 && error < plaqueError) {
        selected = plaque.route;
        plaqueError = error;
      }
    }
    if (selected) {
      chooseRoute(selected);
      return;
    }
    message.textContent = 'ATIRE NA PLACA VERDE (ROTA CURTA) OU DOURADA (ROTA LONGA)';
    return;
  }
  let best: Target | null = null, bestZone: 'head' | 'body' | null = null, bestError = Infinity;
  for (const target of targets) {
    if (!target.alive || !target.entity.enabled || target.civilian) continue;
    const headPos = target.head.getPosition();
    const torsoPos = target.torso.getPosition();
    for (const zone of [{ name: 'head' as const, pos: headPos, threshold: 0.982 }, { name: 'body' as const, pos: torsoPos, threshold: 0.965 }]) {
      const v = zone.pos.clone().sub(camera.getPosition());
      const distance = v.length();
      const alignment = v.normalize().dot(direction);
      if (alignment > zone.threshold && (1 - alignment) < bestError) {
        best = target; bestZone = zone.name; bestError = 1 - alignment;
      }
    }
  }
  if (best && bestZone) {
    best.alive = false; best.deathTime = 0; best.headshot = bestZone === 'head';
    const base = best.elite ? 200 : 100;
    const elapsed = Math.max(0, performance.now() / 1000 - best.spawnTime);
    const reflexBonus = Math.round(200 * Math.max(0, 1 - elapsed / 5));
    const precisionBonus = Math.round(150 * Math.max(0, 1 - bestError / 0.035));
    const killValue = best.headshot ? base * 2.5 : base;
    const reward = killValue + reflexBonus + precisionBonus;
    score += reward; eliminated++;
    best.entity.enabled = true;
    if (best.headshot) {
      best.headJoint.setLocalEulerAngles(-65, 0, 18);
      message.textContent = `HEADSHOT! REFLEXO +${reflexBonus} · PRECISÃO +${precisionBonus} · TOTAL +${reward}`;
    } else {
      message.textContent = `NEUTRALIZADO · REFLEXO +${reflexBonus} · PRECISÃO +${precisionBonus} · TOTAL +${reward}`;
    }
        updateHud();
  } else {
    message.textContent = 'DISPARO';
  }
}
canvas.addEventListener('mousedown', (event) => {
  if (event.button !== 0) return;
  if (active && document.pointerLockElement !== canvas) { canvas.requestPointerLock?.(); return; }
  shoot();
});
document.addEventListener('mousemove', (event) => {
  if (!active || document.pointerLockElement !== canvas) return;
  yaw -= event.movementX * sensitivity;
  pitch = pc.math.clamp(pitch - event.movementY * sensitivity, -maxPitch, maxPitch);
  camera.setEulerAngles(pitch, yaw, 0);
});
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') { event.preventDefault(); toggleCover(); }
  if (event.code === 'KeyR') reload();
});
coverButton.addEventListener('click', toggleCover);
reloadButton.addEventListener('click', reload);
vrButton.addEventListener('click', () => { vrNotice.textContent = 'VR selecionado: suporte WebXR e controles ainda estão em desenvolvimento. Por enquanto, inicie pelo modo Mouse / Teclado.'; });
startButton.addEventListener('click', () => { active = true; const now = performance.now() / 1000; targets.filter(t => t.group === 0 && !t.civilian).forEach(t => t.spawnTime = now); intro.style.display = 'none'; canvas.focus(); canvas.requestPointerLock?.(); });
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== canvas) return; });
window.addEventListener('resize', () => app.resizeCanvas());

// Articulated death animation: connected limbs swing and settle in a stylized ragdoll fall.
app.on('update', (dt: number) => {
  if (active && railMoving) {
    railProgress = Math.min(1, railProgress + dt / railDuration);
    const eased = railProgress * railProgress * (3 - 2 * railProgress);
    camera.setPosition(Math.sin(eased * Math.PI) * railCurveX, inCover ? 0.95 : 1.65, railFromZ + (railToZ - railFromZ) * eased);
    if (railProgress >= 1) {
      railMoving = false;
      railCurveX = 0;
      camera.setPosition(0, inCover ? 0.95 : 1.65, railToZ);
      currentGroup = 1;
      if (longRouteRewardPending) { score += 500; longRouteRewardPending = false; message.textContent = 'ROTA LONGA CONCLUÍDA — BÔNUS DE EXPLORAÇÃO +500'; }
      const reinforcements = targets.filter(t => t.group === 1);
      reinforcements.forEach((t, i) => {
        const finalPosition = t.entity.getPosition().clone();
        const side = finalPosition.x >= 0 ? 1 : -1;
        const emergenceX = pc.math.clamp(finalPosition.x + side * 1.35, -4.0, 4.0);
        t.spawnTo = finalPosition;
        t.spawnFrom = new pc.Vec3(emergenceX, finalPosition.y, finalPosition.z);
        t.entity.setPosition(t.spawnFrom);
        t.entity.enabled = false;
        t.spawnWait = i * 1.15;
        t.spawnElapsed = 0;
        t.spawning = true;
      });
      message.textContent = 'NOVO PONTO DE COMBATE — ELIMINE AS AMEAÇAS';
      updateHud();
    }
  }
  if (active && !railMoving && !waitingForRoute && currentGroup === 0 && targets.filter(t => t.group === 0 && !t.civilian).every(t => !t.alive)) {
    waitingForRoute = true;
    routePlaques.forEach(p => { p.entity.enabled = true; });
    message.textContent = 'ATIRE NA PLACA VERDE: ROTA CURTA | DOURADA: ROTA LONGA';
  }
  if (active && !railMoving && currentGroup === 1 && targets.filter(t => t.group === 1 && !t.civilian).every(t => !t.alive)) {
    active = false;
    message.textContent = 'OPERAÇÃO CONCLUÍDA — PONTUAÇÃO: ' + score;
    document.exitPointerLock?.();
  }
  for (const target of targets) {
    if (target.spawning && target.alive && currentGroup === 1 && !railMoving) {
      if (!target.entity.enabled) {
        target.spawnWait -= dt;
        if (target.spawnWait <= 0) {
          target.entity.enabled = true;
          target.spawnTime = performance.now() / 1000;
          target.spawnElapsed = 0;
          message.textContent = target.civilian ? 'CIVIL NA ÁREA — CUIDADO COM O DISPARO' : 'REFORÇOS INIMIGOS AVANÇANDO!';
        }
      } else {
        target.spawnElapsed += dt;
        const progress = pc.math.clamp(target.spawnElapsed / 0.85, 0, 1);
        const easedSpawn = progress * progress * (3 - 2 * progress);
        target.entity.setPosition(new pc.Vec3().lerp(target.spawnFrom, target.spawnTo, easedSpawn));
        if (progress >= 1) target.spawning = false;
      }
    }
    if (target.alive || !target.entity.enabled) continue;
    target.deathTime += dt;
    const t = Math.min(target.deathTime, 1.15);
    const fall = target.headshot ? 1 : 0.72;
    const pos = target.entity.getLocalPosition();
    target.entity.setLocalPosition(pos.x, Math.max(-0.15, -0.42 * t * t), pos.z);
    target.entity.setLocalEulerAngles(fall * 78 * Math.min(t * 1.8, 1), 0, Math.sin(t * 8) * 7 * (1 - Math.min(t, 1)));
    target.joints.forEach((joint, i) => {
      const side = i % 2 === 0 ? 1 : -1;
      const swing = Math.min(t * 2.8, 1);
      joint.setLocalEulerAngles((i % 3 === 0 ? 65 : -35) * swing, 0, side * (i % 2 === 0 ? 48 : -55) * swing);
    });
  }
});
updateHud();
