import * as pc from 'playcanvas';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const stats = document.querySelector<HTMLDivElement>('#stats')!;
const message = document.querySelector<HTMLDivElement>('#message')!;
const intro = document.querySelector<HTMLDivElement>('#intro')!;
const startButton = document.querySelector<HTMLButtonElement>('#start')!;
const vrButton = document.querySelector<HTMLButtonElement>('#vr')!;
const vrNotice = document.querySelector<HTMLParagraphElement>('#vrNotice')!;
const coverButton = document.querySelector<HTMLButtonElement>('#cover')!;
const reloadButton = document.querySelector<HTMLButtonElement>('#reload')!;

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
for (let i = 0; i < 6; i++) {
  box('Crate', new pc.Vec3(i % 2 ? 3.25 : -3.25, 0.65, -2 - i * 2.8), new pc.Vec3(1.1, 1.3, 1.1), concrete);
}

type Target = { entity: pc.Entity; alive: boolean; elite: boolean; civilian: boolean };
const targets: Target[] = [];
function makeTarget(x: number, y: number, z: number, elite = false, civilian = false) {
  const root = new pc.Entity(civilian ? 'Civilian' : elite ? 'Elite hostile' : 'Hostile');
  root.setPosition(x, y, z); app.root.addChild(root);
  const body = new pc.Entity('Body');
  body.addComponent('render', { type: 'capsule', material: civilian ? green : elite ? gold : red });
  body.setLocalScale(elite ? 0.85 : 0.65, elite ? 1.3 : 1.1, elite ? 0.85 : 0.65);
  root.addChild(body);
  const head = new pc.Entity('Head');
  head.addComponent('render', { type: 'sphere', material: concrete });
  head.setPosition(0, 0.85, 0); head.setLocalScale(0.55, 0.55, 0.55); root.addChild(head);
  targets.push({ entity: root, alive: true, elite, civilian });
}
makeTarget(-2.1, 0.65, -3.8);
makeTarget(1.8, 0.65, -5.2);
makeTarget(0.2, 0.65, -8.2, true);
makeTarget(-2.6, 0.65, -10.2);
makeTarget(2.5, 0.65, -12.2);
makeTarget(-0.2, 0.65, -14.2, false, true);
makeTarget(2.8, 0.65, -16.4);
makeTarget(-2.4, 0.65, -18.2);

let lives = 3, ammo = 12, eliminated = 0, inCover = false, active = false;
let reloading = false;
// Mouse-look: pointer lock keeps the reticle centered while the camera follows mouse motion.
let yaw = 0;
let pitch = 0.8;
const mouseSensitivity = 0.12;
const maxPitch = 32;
function updateHud() {
  stats.innerHTML = `VIDAS: ${lives}<br>ALVOS: ${eliminated} / 7<br>MUNIÇÃO: ${ammo} / ∞`;
  coverButton.textContent = inCover ? 'SAIR DO COVER [ESPAÇO]' : 'ENTRAR EM COVER [ESPAÇO]';
}
function toggleCover() {
  if (!active) return;
  inCover = !inCover;
  camera.setPosition(0, inCover ? 0.95 : 1.65, inCover ? 6.25 : 5.8);
  message.textContent = inCover ? 'EM COBERTURA' : 'ELIMINE AS AMEAÇAS';
  updateHud();
}
function reload() {
  if (!active || reloading || ammo === 12) return;
  reloading = true; message.textContent = 'RECARREGANDO...';
  window.setTimeout(() => { ammo = 12; reloading = false; message.textContent = 'ELIMINE AS AMEAÇAS'; updateHud(); }, 900);
}
function shoot() {
  if (!active || inCover || reloading) return;
  if (ammo <= 0) { message.textContent = 'SEM MUNIÇÃO — PRESSIONE R'; return; }
  ammo--; updateHud();
  const from = camera.camera!.screenToWorld(canvas.clientWidth / 2, canvas.clientHeight / 2, camera.camera!.nearClip);
  const to = camera.camera!.screenToWorld(canvas.clientWidth / 2, canvas.clientHeight / 2, camera.camera!.farClip);
  const direction = to.sub(from).normalize();
  let best: Target | null = null, bestDistance = Infinity;
  for (const target of targets) {
    if (!target.alive || target.civilian) continue;
    const p = target.entity.getPosition();
    const v = p.clone().sub(camera.getPosition());
    const distance = v.length();
    if (distance < bestDistance && v.normalize().dot(direction) > 0.992) { best = target; bestDistance = distance; }
  }
  if (best) {
    best.alive = false; best.entity.enabled = false; eliminated++;
    message.textContent = best.elite ? 'ELITE NEUTRALIZADO' : 'ALVO NEUTRALIZADO';
    if (eliminated === 7) message.textContent = 'ÁREA LIMPA — OPERAÇÃO CONCLUÍDA';
    updateHud();
  } else {
    // Civilian hit check is deliberately forgiving in this prototype.
    message.textContent = 'DISPARO';
  }
}
canvas.addEventListener('mousedown', (event) => {
  if (event.button !== 0) return;
  if (active && document.pointerLockElement !== canvas) {
    canvas.requestPointerLock?.();
    return;
  }
  shoot();
});
document.addEventListener('mousemove', (event) => {
  if (!active || document.pointerLockElement !== canvas) return;
  yaw -= event.movementX * mouseSensitivity;
  pitch = pc.math.clamp(pitch - event.movementY * mouseSensitivity, -maxPitch, maxPitch);
  camera.setEulerAngles(pitch, yaw, 0);
});
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') { event.preventDefault(); toggleCover(); }
  if (event.code === 'KeyR') reload();
});
coverButton.addEventListener('click', toggleCover);
reloadButton.addEventListener('click', reload);
vrButton.addEventListener('click', () => { vrNotice.textContent = 'VR selecionado: suporte WebXR e controles ainda estão em desenvolvimento. Por enquanto, inicie pelo modo Mouse / Teclado.'; });
startButton.addEventListener('click', () => { active = true; intro.style.display = 'none'; canvas.focus(); canvas.requestPointerLock?.(); });
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== canvas) return; });
window.addEventListener('resize', () => app.resizeCanvas());
updateHud();
