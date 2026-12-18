import * as pc from 'playcanvas';
import { cloudConfigured, createAccount, signIn, signOut, getCloudSession, onCloudAuthChange, loadCloudProgress, saveCloudProgress, submitCloudScore, loadCloudLeaderboard } from './cloud';
import { clampFrameDelta, countRemainingThreats, calculateRunGold, nextStageNumber, applyBossDamage, isThreatStalled, normalizeBossProgress, bossForStage, normalizeAchievements, elementalDamageMultiplier, ammoRewardForBoss, calculateKillScore, type BossId, type ElementAmmo } from './gameRules';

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
const coverModeInput = document.querySelector<HTMLSelectElement>('#coverMode')!;
const ammoRack = document.querySelector<HTMLDivElement>('#ammoRack')!;
const muzzleFlashOverlay = document.querySelector<HTMLDivElement>('#muzzleFlashOverlay')!;
const appElement = document.querySelector<HTMLDivElement>('#app')!;
const musicToggle = document.querySelector<HTMLButtonElement>('#musicToggle')!;
const musicVolume = document.querySelector<HTMLInputElement>('#musicVolume')!;
const bossBriefing = document.querySelector<HTMLDivElement>('#bossBriefing')!;
const acceptBossBriefing = document.querySelector<HTMLButtonElement>('#acceptBossBriefing')!;
const bossWarningOverlay = document.querySelector<HTMLDivElement>('#bossWarningOverlay')!;
const bossHud = document.querySelector<HTMLDivElement>('#bossHud')!;
const bossHealthFill = document.querySelector<HTMLDivElement>('#bossHealthFill')!;
const bossHealthText = document.querySelector<HTMLSpanElement>('#bossHealthText')!;
const bossArmorStatus = document.querySelector<HTMLDivElement>('#bossArmorStatus')!;
const bossPhaseLabel = document.querySelector<HTMLDivElement>('#bossPhaseLabel')!;
const bossHudName = document.querySelector<HTMLDivElement>('#bossHudName')!;
const bossBlueprintTitle = document.querySelector<HTMLDivElement>('#bossBriefingTitle')!;
const bossBlueprintArt = bossBriefing.querySelector<SVGElement>('.boss-blueprint-art')!;
const bossBriefingNote = bossBriefing.querySelector<HTMLDivElement>('.boss-dossier-note')!;
const bossWarningWord = bossWarningOverlay.querySelector<HTMLSpanElement>('.warning-word')!;
const titanBlueprintMarkup = bossBlueprintArt.innerHTML;
const playerPortrait = document.querySelector<HTMLDivElement>('#playerPortrait')!;
const pistolSkinArt = document.querySelector<HTMLDivElement>('#pistolSkinArt')!;
const currencyHud = document.querySelector<HTMLDivElement>('#currencyHud')!;
const shopPanel = document.querySelector<HTMLDivElement>('#shopPanel')!;
const shopContent = document.querySelector<HTMLDivElement>('#shopContent')!;
const closeShop = document.querySelector<HTMLButtonElement>('#closeShop')!;
const shopButton = document.querySelector<HTMLButtonElement>('#shopButton')!;
const buffPanel = document.querySelector<HTMLDivElement>('#buffPanel')!;
const buffChoices = document.querySelector<HTMLDivElement>('#buffChoices')!;
const runEndPanel=document.querySelector<HTMLDivElement>('#runEndPanel')!;
const runEndTitle=document.querySelector<HTMLHeadingElement>('#runEndTitle')!;
const runEndSummary=document.querySelector<HTMLParagraphElement>('#runEndSummary')!;
const runMenuButton=document.querySelector<HTMLButtonElement>('#runMenuButton')!;
const runAgainButton=document.querySelector<HTMLButtonElement>('#runAgainButton')!;
const runShopButton=document.querySelector<HTMLButtonElement>('#runShopButton')!;
const stagePanel=document.querySelector<HTMLDivElement>('#stagePanel')!;
const nextStageButton=document.querySelector<HTMLButtonElement>('#nextStageButton')!;
const stageMenuButton=document.querySelector<HTMLButtonElement>('#stageMenuButton')!;
const bossFirstChoice=document.querySelector<HTMLSelectElement>('#bossFirstChoice')!;
const confirmBossChoice=document.querySelector<HTMLButtonElement>('#confirmBossChoice')!;
const achievementButton=document.querySelector<HTMLButtonElement>('#achievementButton')!;
const achievementPanel=document.querySelector<HTMLDivElement>('#achievementPanel')!;
const achievementList=document.querySelector<HTMLDivElement>('#achievementList')!;
const closeAchievements=document.querySelector<HTMLButtonElement>('#closeAchievements')!;
const bossRelicStatus=document.querySelector<HTMLDivElement>('#bossRelicStatus')!;
const stageClearSummary=document.querySelector<HTMLParagraphElement>('#stageClearSummary')!;
const stageClearReward=document.querySelector<HTMLParagraphElement>('#stageClearReward')!;
const accountStatus=document.querySelector<HTMLDivElement>('#accountStatus')!;
const accountNickname=document.querySelector<HTMLInputElement>('#accountNickname')!;
const accountEmail=document.querySelector<HTMLInputElement>('#accountEmail')!;
const accountPassword=document.querySelector<HTMLInputElement>('#accountPassword')!;
const accountSignIn=document.querySelector<HTMLButtonElement>('#accountSignIn')!;
const accountSignUp=document.querySelector<HTMLButtonElement>('#accountSignUp')!;
const accountSignOut=document.querySelector<HTMLButtonElement>('#accountSignOut')!;
const leaderboardButton=document.querySelector<HTMLButtonElement>('#leaderboardButton')!;
const leaderboardPanel=document.querySelector<HTMLDivElement>('#leaderboardPanel')!;
const leaderboardList=document.querySelector<HTMLDivElement>('#leaderboardList')!;
const closeLeaderboard=document.querySelector<HTMLButtonElement>('#closeLeaderboard')!;


const app = new pc.Application(canvas, {
  mouse: new pc.Mouse(canvas),
  keyboard: new pc.Keyboard(window),
  graphicsDeviceOptions: { antialias: true, powerPreference: 'high-performance' }
});
app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
app.setCanvasResolution(pc.RESOLUTION_AUTO);
app.scene.ambientLight = new pc.Color(0.84, 0.86, 0.88);
app.scene.exposure = 1.42;
app.start();

// Three-point lighting: neutral key, cool fill and a broad forward wash.
// This replaces the old ambient-only look that crushed shadows and flattened forms.
function addSceneLight(name:string,type:'directional'|'point',color:pc.Color,intensity:number,position:pc.Vec3,angles:pc.Vec3,range=30,shadows=false){
 const e=new pc.Entity(name);e.addComponent('light',{type,color,intensity,range,castShadows:shadows,shadowResolution:1024});
 e.setPosition(position);e.setEulerAngles(angles.x,angles.y,angles.z);app.root.addChild(e);return e;
}
const keyLight=addSceneLight('Warm cinematic key light','directional',new pc.Color(1,.91,.78),2.15,new pc.Vec3(0,8,4),new pc.Vec3(38,-24,0),30,true);
const fillLight=addSceneLight('Cool soft fill light','directional',new pc.Color(.72,.84,1),1.05,new pc.Vec3(0,5,0),new pc.Vec3(18,145,0));
const stageWash=addSceneLight('Forward stage wash','point',new pc.Color(.72,.84,1),1.65,new pc.Vec3(0,3.8,-10),new pc.Vec3(0,0,0),26,false);

const camera = new pc.Entity('Camera');
camera.addComponent('camera', { clearColor: new pc.Color(0.035, 0.055, 0.07), fov: 68 });
camera.setPosition(0, 1.65, 5.8);
camera.lookAt(0, 1.5, -5);
app.root.addChild(camera);

// First-person arms and weapon rig. Kept separate from world geometry so it can
// later be re-parented to WebXR controller/head transforms.
const firstPersonRig=new pc.Entity('First person arms and weapon rig');
camera.addChild(firstPersonRig);
const sleeveMat=material(new pc.Color(0.12,0.25,0.43),0.12,0.42);
const gloveMat=material(new pc.Color(0.12,0.15,0.18),0.18,0.38);
const skinMat=material(new pc.Color(0.58,0.38,0.27),0.02,0.28);
const weaponMetal=material(new pc.Color(0.22,0.27,0.31),0.88,0.82);
const weaponEdge=material(new pc.Color(0.62,0.7,0.76),0.92,0.9);
// Translucent sleeves and gloves keep the first-person silhouette out of the aiming area.
function setRigTranslucency(mat:pc.StandardMaterial,opacity:number){mat.blendType=pc.BLEND_NORMAL;mat.opacity=opacity;mat.depthWrite=false;mat.update();}
setRigTranslucency(sleeveMat,.42);setRigTranslucency(gloveMat,.58);setRigTranslucency(skinMat,.68);
const weaponGrip=material(new pc.Color(0.055,0.07,0.085),0.12,0.3);
function rigBox(parent:pc.Entity,name:string,pos:pc.Vec3,scale:pc.Vec3,mat:pc.StandardMaterial){
 const e=new pc.Entity(name);e.addComponent('render',{type:'box',material:mat});e.setLocalPosition(pos);e.setLocalScale(scale);parent.addChild(e);return e;
}
function rigCapsule(parent:pc.Entity,name:string,pos:pc.Vec3,scale:pc.Vec3,mat:pc.StandardMaterial){
 const e=new pc.Entity(name);e.addComponent('render',{type:'capsule',material:mat});e.setLocalPosition(pos);e.setLocalScale(scale);parent.addChild(e);return e;
}
function rigSphere(parent:pc.Entity,name:string,pos:pc.Vec3,scale:pc.Vec3,mat:pc.StandardMaterial){
 const e=new pc.Entity(name);e.addComponent('render',{type:'sphere',material:mat});e.setLocalPosition(pos);e.setLocalScale(scale);parent.addChild(e);return e;
}
const leftArm=new pc.Entity('Left forearm and hand');leftArm.setLocalPosition(-0.37,-0.39,-0.57);leftArm.setLocalEulerAngles(-8,8,12);leftArm.setLocalScale(.7,.7,.7);firstPersonRig.addChild(leftArm);
rigCapsule(leftArm,'Left rounded uniform sleeve',new pc.Vec3(0,-0.035,0.15),new pc.Vec3(.2,.48,.2),sleeveMat);
rigBox(leftArm,'Left cuff',new pc.Vec3(0,-.02,-.075),new pc.Vec3(.195,.205,.075),weaponEdge);
rigCapsule(leftArm,'Left padded glove palm',new pc.Vec3(0,.015,-.13),new pc.Vec3(.17,.15,.17),gloveMat);
for(let f=0;f<4;f++)rigCapsule(leftArm,'Left rounded gloved finger '+f,new pc.Vec3(-.06+f*.04,-.015,-.22),new pc.Vec3(.034,.13,.034),gloveMat);
const rightArm=new pc.Entity('Right forearm and firing hand');rightArm.setLocalPosition(.41,-.39,-.59);rightArm.setLocalEulerAngles(-4,-5,-8);rightArm.setLocalScale(.76,.76,.76);firstPersonRig.addChild(rightArm);
rigCapsule(rightArm,'Right rounded uniform sleeve',new pc.Vec3(0,-.035,.16),new pc.Vec3(.21,.5,.21),sleeveMat);
rigBox(rightArm,'Right cuff',new pc.Vec3(0,-.015,-.075),new pc.Vec3(.205,.21,.075),weaponEdge);
rigCapsule(rightArm,'Right padded firing glove',new pc.Vec3(0,.015,-.16),new pc.Vec3(.17,.16,.2),gloveMat);
for(let f=0;f<4;f++)rigCapsule(rightArm,'Right rounded gripping finger '+f,new pc.Vec3(-.06+f*.04,-.025,-.25),new pc.Vec3(.035,.13,.035),gloveMat);
const firstPersonGun=new pc.Entity('Equipped metallic pistol');firstPersonGun.setLocalPosition(.055,.095,-.29);firstPersonGun.setLocalEulerAngles(0,0,0);rightArm.addChild(firstPersonGun);
rigBox(firstPersonGun,'Pistol slide',new pc.Vec3(0,.075,-.15),new pc.Vec3(.115,.105,.43),weaponMetal);
rigBox(firstPersonGun,'Pistol upper chrome rail',new pc.Vec3(0,.132,-.15),new pc.Vec3(.105,.018,.37),weaponEdge);
rigBox(firstPersonGun,'Pistol barrel',new pc.Vec3(0,.065,-.39),new pc.Vec3(.052,.052,.16),weaponEdge);
rigBox(firstPersonGun,'Pistol muzzle',new pc.Vec3(0,.065,-.475),new pc.Vec3(.065,.06,.018),weaponGrip);
const gunGrip=rigBox(firstPersonGun,'Pistol textured grip',new pc.Vec3(0,-.055,-.015),new pc.Vec3(.095,.22,.13),weaponGrip);gunGrip.setLocalEulerAngles(-12,0,0);
rigBox(firstPersonGun,'Grip metal medallion',new pc.Vec3(0,-.055,-.015),new pc.Vec3(.098,.035,.105),weaponEdge);
rigBox(firstPersonGun,'Rear sight',new pc.Vec3(0,.145,.005),new pc.Vec3(.09,.035,.035),weaponGrip);
rigBox(firstPersonGun,'Front sight',new pc.Vec3(0,.145,-.34),new pc.Vec3(.035,.03,.035),weaponGrip);
const weaponMuzzleFlash=new pc.Entity('First person muzzle flash');weaponMuzzleFlash.addComponent('render',{type:'sphere',material:weaponEdge});weaponMuzzleFlash.setLocalPosition(0,.07,-.52);weaponMuzzleFlash.setLocalScale(.025,.025,.025);weaponMuzzleFlash.enabled=false;firstPersonGun.addChild(weaponMuzzleFlash);
function rigCylinder(parent:pc.Entity,name:string,pos:pc.Vec3,scale:pc.Vec3,mat:pc.StandardMaterial){const e=new pc.Entity(name);e.addComponent('render',{type:'cylinder',material:mat});e.setLocalPosition(pos);e.setLocalScale(scale);e.setLocalEulerAngles(90,0,0);parent.addChild(e);return e;}
const sniperModel=new pc.Entity('Precision rifle prototype');sniperModel.setLocalPosition(.015,.105,-.3);rightArm.addChild(sniperModel);
rigBox(sniperModel,'Sniper receiver',new pc.Vec3(0,.055,-.16),new pc.Vec3(.14,.14,.42),weaponMetal);rigBox(sniperModel,'Sniper stock',new pc.Vec3(0,.015,.17),new pc.Vec3(.13,.16,.36),weaponGrip);
rigCylinder(sniperModel,'Sniper barrel',new pc.Vec3(0,.07,-.55),new pc.Vec3(.045,.045,.76),weaponEdge);rigCylinder(sniperModel,'Sniper scope',new pc.Vec3(0,.205,-.16),new pc.Vec3(.055,.055,.31),weaponGrip);rigCylinder(sniperModel,'Scope lens',new pc.Vec3(0,.205,-.325),new pc.Vec3(.061,.061,.018),weaponEdge);sniperModel.enabled=false;
const shotgunModel=new pc.Entity('Tactical shotgun prototype');shotgunModel.setLocalPosition(.015,.105,-.3);rightArm.addChild(shotgunModel);
rigBox(shotgunModel,'Shotgun receiver',new pc.Vec3(0,.045,-.12),new pc.Vec3(.16,.15,.34),weaponMetal);rigBox(shotgunModel,'Shotgun stock',new pc.Vec3(0,.015,.17),new pc.Vec3(.13,.17,.36),weaponGrip);
rigCylinder(shotgunModel,'Shotgun barrel left',new pc.Vec3(-.045,.07,-.52),new pc.Vec3(.045,.045,.55),weaponEdge);rigCylinder(shotgunModel,'Shotgun barrel right',new pc.Vec3(.045,.07,-.52),new pc.Vec3(.045,.045,.55),weaponEdge);rigCylinder(shotgunModel,'Shotgun magazine tube',new pc.Vec3(0,-.015,-.48),new pc.Vec3(.052,.052,.48),weaponMetal);rigBox(shotgunModel,'Shotgun pump',new pc.Vec3(0,.025,-.34),new pc.Vec3(.19,.13,.2),weaponGrip);shotgunModel.enabled=false;
let fpAnimClock=0,fpShotKick=0,fpReloadBlend=0;
let equippedRunWeapon:'pistol'|'sniper'|'shotgun'='pistol',sniperAmmo=0,shotgunAmmo=0;
function setRunWeapon(w:'pistol'|'sniper'|'shotgun'){equippedRunWeapon=w;firstPersonGun.enabled=w==='pistol';sniperModel.enabled=w==='sniper';shotgunModel.enabled=w==='shotgun';updateHud();}
function animateFirstPersonRig(dt:number){
 fpAnimClock+=dt;fpShotKick=Math.max(0,fpShotKick-dt*5.5);fpReloadBlend=Math.max(0,fpReloadBlend-dt*2.8);
 const bob=Math.sin(fpAnimClock*7.2)*.006,breath=Math.sin(fpAnimClock*2.1)*.004;
 firstPersonRig.setLocalPosition(0,bob+breath-fpShotKick*.022,fpShotKick*.035);
 firstPersonRig.setLocalEulerAngles(Math.sin(fpAnimClock*3.6)*.55,Math.sin(fpAnimClock*2.4)*.65,Math.sin(fpAnimClock*4.1)*.35);
 firstPersonGun.setLocalEulerAngles(-fpReloadBlend*18-fpShotKick*8,0,fpReloadBlend*12);
 leftArm.setLocalEulerAngles(-8+fpReloadBlend*14,8,-12+Math.sin(fpAnimClock*2)*.4);
 sniperModel.setLocalEulerAngles(-fpReloadBlend*8-fpShotKick*5,0,Math.sin(fpAnimClock*2)*.25);shotgunModel.setLocalEulerAngles(-fpReloadBlend*14-fpShotKick*7,0,Math.sin(fpAnimClock*2.3)*.3);
 weaponMuzzleFlash.enabled=fpShotKick>.72;
}

function material(color: pc.Color, metalness = 0, gloss = 0.35) {
  const m = new pc.StandardMaterial();
  m.diffuse = color; m.metalness = Math.min(metalness, 0.32); m.shininess = Math.max(gloss * 100, 38);
  m.useMetalness = true;
  // Small ambient lift keeps dark surfaces readable without making them glow.
  m.emissive = new pc.Color(color.r*.055,color.g*.055,color.b*.055);
  m.update();
  return m;
}
const concrete = material(new pc.Color(0.43, 0.47, 0.49),0.04,0.42);
const wallMat = material(new pc.Color(0.31, 0.36, 0.4),0.06,0.48);

function createFabricTexture(){
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;
 const ctx=canvas.getContext('2d')!;ctx.fillStyle='#e4e4e4';ctx.fillRect(0,0,128,128);
 for(let i=0;i<128;i+=4){ctx.strokeStyle=i%8?'rgba(80,80,80,.07)':'rgba(255,255,255,.18)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,128);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(128,i);ctx.stroke();}
 for(let i=0;i<90;i++){ctx.fillStyle=i%2?'rgba(40,40,40,.06)':'rgba(255,255,255,.12)';ctx.fillRect(Math.random()*128,Math.random()*128,2,2);}
 const texture=new pc.Texture(app.graphicsDevice,{width:128,height:128,format:pc.PIXELFORMAT_R8_G8_B8_A8});
 texture.setSource(canvas);return texture;
}

const red = material(new pc.Color(0.72, 0.12, 0.1), 0.15);
const gold = material(new pc.Color(0.9, 0.52, 0.12), 0.25);
const green = material(new pc.Color(0.12, 0.48, 0.25));
const headMat = material(new pc.Color(0.82, 0.68, 0.54));
const limbMat = material(new pc.Color(0.28, 0.32, 0.35));
const coverMat = material(new pc.Color(0.25, 0.29, 0.3), 0.35);
const civilianCloth = material(new pc.Color(0.12, 0.42, 0.24), 0.05, 0.4);
const civilianPants = material(new pc.Color(0.12, 0.19, 0.25), 0.05, 0.4);
const medicWhite = material(new pc.Color(0.88, 0.92, 0.88), 0.05, 0.5);
const medicRed = material(new pc.Color(0.82, 0.08, 0.07), 0.05, 0.5);
const propWood = material(new pc.Color(0.34, 0.25, 0.16), 0.05, 0.25);
const propMetal = material(new pc.Color(0.25, 0.34, 0.37), 0.55, 0.65);
const propAccent = material(new pc.Color(0.82, 0.55, 0.16), 0.25, 0.5);
const fabricMap=createFabricTexture();
for(const cloth of [red,green,civilianCloth,civilianPants,medicWhite]){cloth.diffuseMap=fabricMap;cloth.diffuseMapTiling.set(2,2);cloth.update();}
function createSurfaceTexture(){
 const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d')!;
 g.fillStyle='#b7b7b7';g.fillRect(0,0,128,128);
 for(let i=0;i<1500;i++){const v=90+Math.random()*110;g.fillStyle='rgba('+v+','+v+','+v+',.2)';g.fillRect(Math.random()*128,Math.random()*128,1+Math.random()*3,1+Math.random()*2);}
 for(let y=0;y<128;y+=16){g.strokeStyle='rgba(30,35,38,.12)';g.lineWidth=1;g.beginPath();g.moveTo(0,y);g.lineTo(128,y);g.stroke();}
 const t=new pc.Texture(app.graphicsDevice,{width:128,height:128,format:pc.PIXELFORMAT_R8_G8_B8_A8});t.setSource(c);return t;
}
const surfaceMap=createSurfaceTexture();
for(const m of [concrete,wallMat,coverMat,propWood,propMetal]){m.diffuseMap=surfaceMap;m.diffuseMapTiling.set(4,4);m.update();}

type DestructibleProp = { entity: pc.Entity; health: number; position: pc.Vec3; };
const destructibleProps: DestructibleProp[] = [];
type HiddenJewel={entity:pc.Entity;glow:pc.Entity;position:pc.Vec3;collected:boolean;phase:number};
const hiddenJewels:HiddenJewel[]=[];
const jewelMat=material(new pc.Color(.12,.9,1),.8,1),jewelGlowMat=material(new pc.Color(.05,.45,.8),.25,1);
for(const [x,z] of [[-3.7,-2.2],[3.65,-7.9],[-3.7,-13.4],[3.7,-18.5]] as [number,number][]){
 const jewel=new pc.Entity('Hidden diamond');jewel.addComponent('render',{type:'box',material:jewelMat});jewel.setPosition(x,1.55,z);jewel.setLocalScale(.22,.3,.22);app.root.addChild(jewel);
 const glow=new pc.Entity('Diamond glint');glow.addComponent('render',{type:'sphere',material:jewelGlowMat});glow.setPosition(x,1.55,z);glow.setLocalScale(.48,.48,.48);app.root.addChild(glow);
 hiddenJewels.push({entity:jewel,glow,position:new pc.Vec3(x,1.55,z),collected:false,phase:Math.random()*Math.PI*2});
}
function makeDestructibleProp(x: number, z: number, locker = false) {
  const root = new pc.Entity(locker ? 'Destructible supply locker' : 'Destructible supply crate');
  root.setPosition(x, 0, z);
  app.root.addChild(root);
  const body = new pc.Entity('Supply container body');
  body.addComponent('render', { type: 'box', material: locker ? propMetal : propWood });
  body.setLocalScale(locker ? 0.82 : 0.92, locker ? 1.25 : 0.92, locker ? 0.62 : 0.82);
  body.setLocalPosition(0, locker ? 0.68 : 0.5, 0);
  root.addChild(body);
  const stripe = new pc.Entity('Container identification stripe');
  stripe.addComponent('render', { type: 'box', material: propAccent });
  stripe.setLocalScale(locker ? 0.84 : 0.94, 0.09, 0.035);
  stripe.setLocalPosition(0, locker ? 0.72 : 0.53, locker ? 0.325 : 0.425);
  root.addChild(stripe);
  const latch = new pc.Entity('Container latch');
  latch.addComponent('render', { type: 'box', material: coverMat });
  latch.setLocalScale(0.12, 0.18, 0.055);
  latch.setLocalPosition(0, locker ? 0.7 : 0.5, locker ? 0.36 : 0.46);
  root.addChild(latch);
  destructibleProps.push({ entity: root, health: locker ? 2 : 1, position: new pc.Vec3(x, locker ? 0.68 : 0.5, z) });
}
const factorySet:pc.Entity[]=[];let mainArenaFloor:pc.Entity|null=null;
function box(name: string, position: pc.Vec3, scale: pc.Vec3, mat: pc.StandardMaterial) {
  const e = new pc.Entity(name);
  e.addComponent('render', { type: 'box', material: mat });
  e.setPosition(position); e.setLocalScale(scale); app.root.addChild(e);
  if(name==='Main arena floor')mainArenaFloor=e;
  if(/industrial|gantry|loading platform|on-rails .* ramp|perimeter wall/i.test(name))factorySet.push(e);
  return e;
}
const biomeNames=['FÁBRICA','MANSÃO','NAVE ESPACIAL','DESERTO','CENTRO URBANO','SHOPPING','BALADA'];
let biomeRoot:pc.Entity|null=null;
const branchWorlds:{side:number;entities:pc.Entity[]}[]=[];
function applyRandomEnvironment(){
 if(biomeRoot)biomeRoot.destroy();biomeRoot=new pc.Entity('Procedural environment dressing');app.root.addChild(biomeRoot);
 const idx=Math.floor(Math.random()*biomeNames.length),name=biomeNames[idx];
 const palette=[
  [wallMat,propMetal,gold],
  [material(new pc.Color(.28,.22,.18)),material(new pc.Color(.56,.42,.27)),gold],
  [material(new pc.Color(.08,.18,.24),.6),material(new pc.Color(.12,.65,.78),.35),material(new pc.Color(.08,.85,1),.7)],
  [material(new pc.Color(.58,.36,.18)),material(new pc.Color(.78,.55,.28)),material(new pc.Color(.95,.52,.12))],
  [material(new pc.Color(.18,.22,.26)),material(new pc.Color(.34,.38,.4)),material(new pc.Color(.95,.72,.25))],
  [material(new pc.Color(.28,.3,.34)),material(new pc.Color(.55,.58,.62)),material(new pc.Color(.2,.72,.85))],
  [material(new pc.Color(.08,.07,.18)),material(new pc.Color(.26,.08,.32)),material(new pc.Color(.1,.9,.95),.4,.9)]
 ][idx];
 const [base,detail,glow]=palette;
 factorySet.forEach(e=>e.enabled=idx===0);if(mainArenaFloor?.render)mainArenaFloor.render.material=idx===3?material(new pc.Color(.62,.42,.24)):idx===1?material(new pc.Color(.45,.43,.39),.1,.7):idx===2?material(new pc.Color(.12,.19,.23),.45,.7):idx===6?material(new pc.Color(.08,.065,.12),.2,.5):idx===5?material(new pc.Color(.38,.4,.43),.1,.6):base;
 const add=(label:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,mat:pc.StandardMaterial,type:'box'|'cylinder'|'sphere'='box')=>{
  const e=new pc.Entity(label);e.addComponent('render',{type,material:mat});e.setPosition(x,y,z);e.setLocalScale(sx,sy,sz);biomeRoot!.addChild(e);return e;
 };
 // Rounded architectural silhouettes and practical light fixtures break up the blockout.
 if(idx!==3&&idx!==1){
  for(const side of [-1,1])for(const z of [-6,-13,-20]){
   add('Rounded biome support column',side*5.05,1.55,z,.3,3.1,.3,detail,'cylinder');
   add('Column sculpted foot',side*5.05,.16,z,.48,.28,.48,base,'cylinder');
   add('Column sculpted capital',side*5.05,3.12,z,.5,.22,.5,detail,'cylinder');
   add('Recessed vertical light',side*4.84,2.1,z,.045,1.45,.045,glow);
  }
 }
 for(const side of [-1,1])for(const z of [-7,-15]){
  add('Rounded ceiling lamp housing',side*3.9,3.48,z,.42,.16,.42,detail,'sphere');
  add('Ceiling lamp diffuser',side*3.9,3.39,z,.28,.055,.28,glow,'sphere');
 }
 if(idx===0){for(const z of [-5,-10,-15,-20]){add('Factory tank',4.8,1.4,z,.8,1.4,.9,base,'cylinder');add('Factory pipe',-4.9,2.7,z,.18,.18,4,detail,'cylinder');add('Hazard beacon',0,3.15,z,.65,.08,.08,glow);}}
 if(idx===1){for(const x of [-4.8,4.8])for(const z of [-5,-11,-17]){add('Mansion marble column',x,1.6,z,.48,3.2,.48,detail,'cylinder');add('Mansion capital',x,3.25,z,.78,.22,.78,glow);}add('Mansion grand doorway',0,1.8,-20,3.8,3.6,.38,base);add('Chandelier',0,3.35,-9,1.2,.25,1.2,glow,'sphere');}
 if(idx===2){for(const z of [-4,-9,-14,-19]){add('Spaceship bulkhead rib',-5.25,1.8,z,.22,3.6,.5,detail);add('Spaceship bulkhead rib',5.25,1.8,z,.22,3.6,.5,detail);add('Cyan reactor strip',0,3.35,z,4.8,.06,.07,glow);}add('Holographic console',-3.8,1.1,-12,1.1,1.8,.5,base);add('Reactor core',3.8,2,-17,.9,2,.9,glow,'cylinder');}
 if(idx===3){for(let i=0;i<10;i++){const x=(Math.random()-.5)*10,z=-3-Math.random()*18;add('Desert sandstone boulder',x,.35,z,.6+Math.random(),.6+Math.random(),.6+Math.random(),i%2?detail:base,'sphere');}add('Desert sun disc',0,3.7,-22,2.6,2.6,.3,glow,'sphere');}
 if(idx===4){for(const x of [-5,5])for(const z of [-5,-11,-17]){add('Urban building facade',x,2,z,1.8,4,3.2,base);add('Urban lit windows',x+(x<0?1:-1),2.4,z+.12,.08,1.7,2.3,glow);}add('Street light pole',-3.9,2,-8,.12,4,.12,detail);add('Parked vehicle',3.5,.55,-14,2.2,.9,3.4,detail);}
 if(idx===5){for(const x of [-5,5])for(const z of [-6,-12,-18]){add('Mall storefront',x,1.5,z,1.2,2.8,3.4,base);add('Store illuminated sign',x,2.8,z+1.75,1.35,.24,.08,glow);}add('Mall kiosk',0,.75,-12,1.5,1.5,1.1,detail);add('Escalator side rail',-2.8,.65,-17,1.2,.18,4,glow);}

 // Additional modular dressing: layered trims, structural ribs, signage and small props
 // create denser silhouettes without placing blockers in the central shooting lane.
 for(const z of [-4,-8,-12,-16,-20]){
  if(idx===0){
   add('Factory vertical pipe',-5.35,1.55,z,.13,3.1,.13,detail,'cylinder');
   add('Factory pipe elbow',-4.85,2.9,z,.42,.16,.16,glow);
   add('Factory hazard stripe panel',4.95,1.15,z,.06,.8,1.25,gold);
   add('Factory overhead truss',0,3.65,z,9.8,.12,.16,detail);
  }else if(idx===1){
   for(const x of [-4.85,4.85]){
    add('Mansion wall panel',x,1.65,z,.12,2.2,2.1,base);
    add('Mansion gilded molding',x+(x<0?.08:-.08),2.75,z,.08,.09,2.25,glow);
    add('Mansion sconce',x<0?-4.55:4.55,2.35,z,.24,.42,.22,glow,'sphere');
   }
  }else if(idx===2){
   add('Spaceship floor light',0,.035,z,8.5,.035,.12,glow);
   add('Spaceship ceiling conduit',0,3.45,z,8.8,.08,.12,detail,'cylinder');
   for(const x of [-4.9,4.9])add('Spaceship status screen',x,1.85,z,.08,.9,.68,glow);
  }else if(idx===3){
   add('Desert rock spire',-5.2,.9,z,.9,1.8,.8,detail,'sphere');
   add('Desert weathered marker',4.9,1.25,z,.2,2.5,.2,base);
   add('Desert hanging fabric',4.65,2.3,z,.08,.9,1.25,glow);
  }else if(idx===4){
   for(const x of [-5.1,5.1]){
    add('Urban window grid',x,2.05,z,.07,1.8,2.35,glow);
    add('Urban facade ledge',x<0?-4.9:4.9,1.05,z,.22,.12,2.7,detail);
    add('Urban neon sign',x<0?-4.65:4.65,2.95,z,.12,.42,1.35,glow);
   }
  }else if(idx===5){
   for(const x of [-5,5]){
    add('Mall glass storefront frame',x,1.5,z,.12,2.8,2.8,glow);
    add('Mall upper balcony fascia',x,3.15,z,.3,.12,3.1,detail);
    add('Mall hanging wayfinding sign',x<0?-4.4:4.4,2.8,z,.08,.48,1.2,base);
   }
  }else{
   add('Club laser emitter',-4.65,3.2,z,.28,.22,.28,glow,'sphere');
   add('Club wall acoustic panel',4.9,1.8,z,.18,2.4,1.9,base);
   add('Club LED floor tile',0,.025,z,8.5,.035,.18,detail);
  }
 }
 for(let i=0;i<18;i++){
  const z=-3.5-Math.random()*18;
  const side=Math.random()<.5?-1:1;
  const x=side*(3.7+Math.random()*1.35);
  add('Biome small environmental prop',x,.35+Math.random()*.35,z,.22+Math.random()*.25,.5+Math.random()*.7,.2+Math.random()*.25,i%3===0?glow:detail,i%4===0?'cylinder':'box');
 }
 if(idx===6){add('Club DJ stage',0,.45,-19,4.5,.9,1.2,base);add('Club subwoofer left',-4,1.2,-18,1.2,2.4,.8,detail);add('Club subwoofer right',4,1.2,-18,1.2,2.4,.8,detail);for(const z of [-5,-9,-13,-17]){add('Neon magenta beam',-4.8,3,z,.08,.08,3,glow);add('Neon cyan beam',4.8,3,z,.08,.08,3,detail);}add('Disco sphere',0,3.4,-8,.8,.8,.8,glow,'sphere');}
 // Keep every biome legible while preserving its own color identity.
 app.scene.ambientLight=idx===3?new pc.Color(.82,.72,.59):idx===6?new pc.Color(.66,.6,.74):idx===2?new pc.Color(.74,.82,.9):idx===1?new pc.Color(.8,.76,.69):new pc.Color(.82,.85,.88);
 stageWash.light!.color=idx===3?new pc.Color(1,.68,.38):idx===6?new pc.Color(.58,.36,1):idx===2?new pc.Color(.25,.8,1):idx===1?new pc.Color(1,.78,.5):new pc.Color(.68,.82,1);
 stageWash.light!.intensity=idx===6?2.6:2.35;
 camera.camera!.clearColor=idx===3?new pc.Color(.48,.36,.24):idx===6?new pc.Color(.14,.1,.2):idx===2?new pc.Color(.1,.19,.25):new pc.Color(.16,.18,.2);
 // Emissive trim makes signage, lamps and environmental accents read at a glance.
 glow.emissive=new pc.Color(glow.diffuse.r*.9,glow.diffuse.g*.9,glow.diffuse.b*.9);glow.update();
 detail.emissive=new pc.Color(detail.diffuse.r*.08,detail.diffuse.g*.08,detail.diffuse.b*.08);detail.update();
 message.textContent='NOVA OPERAÇÃO: '+name;
}
function setBranchWorld(route:'short'|'long'){
 for(const b of branchWorlds)for(const e of b.entities)e.enabled=(route==='short'?-1:1)===b.side;
}


// Open industrial combat space with broken perimeter walls, machinery and a single distant gantry.
box('Main arena floor', new pc.Vec3(0, -0.18, -5), new pc.Vec3(12, 0.35, 27), concrete);
for (const z of [1.2, -6.8, -15.8]) {
  box('Left broken perimeter wall', new pc.Vec3(-6.1, 1.55, z), new pc.Vec3(0.35, 3.1, 5.2), wallMat);
  box('Right broken perimeter wall', new pc.Vec3(6.1, 1.35, z - 1.1), new pc.Vec3(0.35, 2.7, 4.2), wallMat);
}
box('Left industrial machinery block', new pc.Vec3(-4.65, 1.1, -4.8), new pc.Vec3(1.5, 2.2, 3.4), wallMat);
box('Right loading platform', new pc.Vec3(4.7, 0.48, -10.8), new pc.Vec3(1.9, 0.95, 4.2), coverMat);
box('Far gantry left', new pc.Vec3(-2.7, 3.8, -8.9), new pc.Vec3(0.35, 0.3, 3.8), concrete);
box('Far gantry right', new pc.Vec3(2.7, 3.8, -8.9), new pc.Vec3(0.35, 0.3, 3.8), concrete);
box('Far gantry crossbeam', new pc.Vec3(0, 3.8, -8.9), new pc.Vec3(5.7, 0.3, 0.35), concrete);
for (const z of [2.5, -5.2, -12.5, -18.2]) box('Industrial warning light', new pc.Vec3(0, 3.35, z), new pc.Vec3(0.8, 0.08, 0.08), gold);
const ascentRamp = box('On-rails ascent ramp',new pc.Vec3(-0.15,0.02,-2.8),new pc.Vec3(7.5,0.2,4.4),concrete); ascentRamp.setEulerAngles(-5,0,-4);
const descentRamp = box('On-rails descent ramp',new pc.Vec3(0.35,0.02,-7.4),new pc.Vec3(7.5,0.2,4.4),concrete); descentRamp.setEulerAngles(6,0,5);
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
// Lateral cover pockets: the player shifts into the chosen flank when taking cover.
for (const [x,z,angle] of [[-1.95,1.55,-18],[1.95,-5.9,18],[-1.95,-11.8,-18],[1.95,-18.1,18]] as [number,number,number][]) { const side = box('Angled lateral cover',new pc.Vec3(x,0.88,z),new pc.Vec3(0.28,1.75,1.35),coverMat); side.setEulerAngles(0,angle,0); }
makeDestructibleProp(-3.15, -3.0);
makeDestructibleProp(3.15, -6.1, true);
makeDestructibleProp(-3.15, -8.8, true);
makeDestructibleProp(3.15, -14.6);
makeDestructibleProp(-3.15, -17.2, true);
makeDestructibleProp(3.15, -19.5);
// Distinct left/right route geometry; each path has its own lane and structures.
for(const side of [-1,1]){
 const floor=box(side<0?'Left branch path':'Right branch path',new pc.Vec3(side*3.15,-.1,-13),new pc.Vec3(4.1,.22,18),side<0?coverMat:propMetal);
 const entities=[floor];
 for(const z of [-6,-11,-16,-21]){
  entities.push(box('Branch route support',new pc.Vec3(side*5.25,1.65,z),new pc.Vec3(.35,3.3,.55),wallMat));
  entities.push(box('Branch route light strip',new pc.Vec3(side*3.15,2.8,z),new pc.Vec3(3.4,.07,.07),side<0?green:gold));
 }
 entities.forEach(e=>e.enabled=false);branchWorlds.push({side,entities});
}


type Target = {
  entity: pc.Entity; alive: boolean; elite: boolean; civilian: boolean; archetype: 'soldier'|'brute'|'scout'|'swarm'; hp:number; lastHitTime:number; routeAffinity:'both'|'short'|'long';
  head: pc.Entity; torso: pc.Entity; headJoint: pc.Entity;
  joints: pc.Entity[]; deathTime: number; headshot: boolean; group: number; spawnTime: number; animationClock:number; locomotionBlend:number;
  spawnFrom: pc.Vec3; spawnTo: pc.Vec3; spawnWait: number; spawnElapsed: number; spawning: boolean;
  weapon: pc.Entity; rightShoulder: pc.Entity; rightElbow: pc.Entity;
  deathVelocity: pc.Vec3; deathAngularVelocity: pc.Vec3; jointPose: number[]; jointVelocity: number[]; civilianRunElapsed:number; civilianExited:boolean;
};
const targets: Target[] = [];
const threatWatchdog = new Map<Target, { position: pc.Vec3; stationarySeconds: number }>();
const rescuedCivilians = new Set<Target>();
function makeLimb(parent: pc.Entity, name: string, y: number, length: number, mat: pc.StandardMaterial, width = 0.16) {
  const part = new pc.Entity(name);
  part.addComponent('render', { type: 'capsule', material: mat });
  part.setLocalScale(width, length * 0.5, width);
  part.setLocalPosition(0, y, 0); parent.addChild(part); return part;
}
function makeTarget(x: number, y: number, z: number, elite = false, civilian = false, archetype: 'soldier'|'brute'|'scout'|'swarm' = elite?'brute':'soldier', routeAffinity:'both'|'short'|'long'='both') {
  const root = new pc.Entity(civilian ? 'Civilian' : elite ? 'Elite hostile' : 'Hostile');
  root.setPosition(x, y, z); app.root.addChild(root);
  const uniform = civilian ? medicWhite : archetype==='swarm' ? green : archetype==='scout' ? material(new pc.Color(.12,.48,.62),.2,.6) : elite ? gold : red;
   if(!civilian){uniform.emissive=archetype==='swarm'?new pc.Color(.08,.22,.04):archetype==='scout'?new pc.Color(.015,.12,.18):elite?new pc.Color(.16,.095,.015):new pc.Color(.12,.018,.018);uniform.update();}
  if(archetype==='swarm')root.setLocalScale(.48,.48,.48);else if(archetype==='scout')root.setLocalScale(.88,1.04,.88);else if(archetype==='brute')root.setLocalScale(1.18,1.12,1.12);
  const torso = new pc.Entity('Torso');
  torso.addComponent('render', { type: 'capsule', material: uniform });
  torso.setLocalScale(elite ? 0.46 : 0.4, 0.48, 0.28); torso.setLocalPosition(0, 1.05, 0); root.addChild(torso);
  const neck = new pc.Entity('Neck'); neck.setLocalPosition(0, 1.48, 0); root.addChild(neck);
  const head = new pc.Entity(archetype==='swarm'?'Parasite head':'Head'); head.addComponent('render', { type: 'sphere', material: archetype==='swarm'?green:headMat });
  head.setLocalScale(0.27, 0.29, 0.27); head.setLocalPosition(0, 0.22, 0); neck.addChild(head);
  if (civilian) {
    const medicCap = new pc.Entity('Medic field cap'); medicCap.addComponent('render',{type:'box',material:civilianCloth}); medicCap.setLocalScale(0.3,0.09,0.3); medicCap.setLocalPosition(0,1.72,0); root.addChild(medicCap);
    const chestCrossV = new pc.Entity('Medic chest cross vertical'); chestCrossV.addComponent('render',{type:'box',material:medicRed}); chestCrossV.setLocalScale(0.06,0.2,0.035); chestCrossV.setLocalPosition(0,1.08,0.16); root.addChild(chestCrossV);
    const chestCrossH = new pc.Entity('Medic chest cross horizontal'); chestCrossH.addComponent('render',{type:'box',material:medicRed}); chestCrossH.setLocalScale(0.18,0.06,0.035); chestCrossH.setLocalPosition(0,1.08,0.16); root.addChild(chestCrossH);
    const medicPocket=new pc.Entity('Medic chest pocket');medicPocket.addComponent('render',{type:'box',material:medicWhite});medicPocket.setLocalScale(.22,.2,.05);medicPocket.setLocalPosition(.2,1.2,.17);root.addChild(medicPocket);
    const satchel = new pc.Entity('Medic first-aid satchel');
    satchel.addComponent('render', { type: 'box', material: propMetal });
    satchel.setLocalScale(0.28, 0.34, 0.16);
    satchel.setLocalPosition(-0.3, 1.02, 0.13);
    root.addChild(satchel);
    const crossV = new pc.Entity('Medic cross vertical');
    crossV.addComponent('render', { type: 'box', material: medicWhite });
    crossV.setLocalScale(0.055, 0.2, 0.025);
    crossV.setLocalPosition(-0.3, 1.04, 0.22);
    root.addChild(crossV);
    const crossH = new pc.Entity('Medic cross horizontal');
    crossH.addComponent('render', { type: 'box', material: medicWhite });
    crossH.setLocalScale(0.17, 0.055, 0.025);
    crossH.setLocalPosition(-0.3, 1.04, 0.22);
    root.addChild(crossH);
    const medicBadge=new pc.Entity('Medic shoulder badge');medicBadge.addComponent('render',{type:'box',material:medicRed});medicBadge.setLocalScale(.11,.11,.045);medicBadge.setLocalPosition(-.28,1.36,.16);root.addChild(medicBadge);
    const armband = new pc.Entity('Medic armband');
    armband.addComponent('render', { type: 'box', material: medicWhite });
    armband.setLocalScale(0.08, 0.13, 0.16);
    armband.setLocalPosition(0.31, 1.23, 0.015);
    root.addChild(armband);
  }
  const joints: pc.Entity[] = [];
  let rightShoulder!: pc.Entity, rightElbow!: pc.Entity;
  for (const side of [-1, 1]) {
    const shoulder = new pc.Entity('Shoulder joint'); shoulder.setLocalPosition(side * 0.27, 1.38, 0); root.addChild(shoulder); joints.push(shoulder);
    if (side === 1) rightShoulder = shoulder;
    makeLimb(shoulder, 'Upper arm', -0.22, 0.48, civilian ? civilianCloth : limbMat, 0.13);
    const elbow = new pc.Entity('Elbow joint'); elbow.setLocalPosition(0, -0.43, 0); shoulder.addChild(elbow); joints.push(elbow);
    if (side === 1) rightElbow = elbow;
    makeLimb(elbow, 'Forearm', -0.2, 0.43, civilian ? civilianCloth : limbMat, 0.105);
    const hand=new pc.Entity('Articulated glove');hand.addComponent('render',{type:'sphere',material:civilian?headMat:coverMat});hand.setLocalScale(.13,.12,.14);hand.setLocalPosition(0,-.43,.025);elbow.addChild(hand);
    const hip = new pc.Entity('Hip joint'); hip.setLocalPosition(side * 0.15, 0.78, 0); root.addChild(hip); joints.push(hip);
    makeLimb(hip, 'Thigh', -0.25, 0.56, civilian ? civilianPants : limbMat, 0.16);
    const knee = new pc.Entity('Knee joint'); knee.setLocalPosition(0, -0.5, 0); hip.addChild(knee); joints.push(knee);
    makeLimb(knee, 'Shin', -0.23, 0.52, civilian ? civilianPants : limbMat, 0.12);
    const boot=new pc.Entity('Armored combat boot');boot.addComponent('render',{type:'box',material:civilian?civilianPants:propMetal});boot.setLocalScale(.2,.14,.3);boot.setLocalPosition(0,-.46,.075);knee.addChild(boot);
  }
  let weapon: pc.Entity;
  if (!civilian) {
    weapon = new pc.Entity('Rifle');
    const gunMat = material(new pc.Color(0.055, 0.065, 0.07), 0.72, 0.8);
    const receiver = new pc.Entity('Rifle receiver');
    receiver.addComponent('render', { type: 'box', material: gunMat });
    receiver.setLocalScale(0.16, 0.17, 0.58); receiver.setLocalPosition(0, -0.22, 0.23); weapon.addChild(receiver);
    const barrel = new pc.Entity('Rifle barrel');
    barrel.addComponent('render', { type: 'cylinder', material: gunMat });
    barrel.setLocalScale(0.045, 0.32, 0.045); barrel.setLocalEulerAngles(90, 0, 0); barrel.setLocalPosition(0, -0.2, 0.66); weapon.addChild(barrel);
    const stock = new pc.Entity('Rifle stock');
    stock.addComponent('render', { type: 'box', material: gunMat });
    stock.setLocalScale(0.13, 0.14, 0.24); stock.setLocalPosition(0, -0.21, -0.15); weapon.addChild(stock);
    weapon.setLocalPosition(0, -0.03, 0.06); rightElbow.addChild(weapon);
  } else {
    weapon = new pc.Entity('No weapon');
    root.addChild(weapon);
  }

  if(!civilian&&archetype!=='swarm'){
    const armorMat=archetype==='brute'?propMetal:archetype==='scout'?green:coverMat;
    const pad=new pc.Entity('Distinctive rounded shoulder armor');pad.addComponent('render',{type:'capsule',material:armorMat});pad.setLocalScale(archetype==='brute'?.4:.31,.25,.36);pad.setLocalPosition(-.3,1.38,.02);root.addChild(pad);
    const helmet=new pc.Entity('Distinctive combat helmet');helmet.addComponent('render',{type:'sphere',material:armorMat});helmet.setLocalScale(archetype==='brute'?.34:.29,.16,.31);helmet.setLocalPosition(0,1.72,0);root.addChild(helmet);
    if(archetype==='brute'){const plate=new pc.Entity('Heavy sculpted chest plate');plate.addComponent('render',{type:'capsule',material:propMetal});plate.setLocalScale(.49,.48,.16);plate.setLocalPosition(0,1.08,.18);root.addChild(plate);}
    const belt=new pc.Entity('Utility belt');belt.addComponent('render',{type:'box',material:propMetal});belt.setLocalScale(.44,.09,.3);belt.setLocalPosition(0,.79,.02);root.addChild(belt);
    for(const side of [-1,1]){const pouch=new pc.Entity('Ammo pouch');pouch.addComponent('render',{type:'box',material:archetype==='scout'?gold:coverMat});pouch.setLocalScale(.13,.18,.12);pouch.setLocalPosition(side*.23,.84,.16);root.addChild(pouch);const knee=new pc.Entity('Knee guard');knee.addComponent('render',{type:'box',material:armorMat});knee.setLocalScale(.19,.16,.08);knee.setLocalPosition(side*.16,.42,.14);root.addChild(knee);}
    const visor=new pc.Entity('Enemy visor');visor.addComponent('render',{type:'box',material:archetype==='scout'?medicRed:propAccent});visor.setLocalScale(.3,.055,.06);visor.setLocalPosition(0,1.73,.23);root.addChild(visor);
  }
  if(archetype==='swarm'){
    for(let i=0;i<4;i++){const seg=new pc.Entity('Parasite segmented body');seg.addComponent('render',{type:'sphere',material:i%2?green:red});seg.setLocalScale(.24-i*.025,.19-i*.018,.27);seg.setLocalPosition(0,.92,-.28-i*.22);root.addChild(seg);}
    for(const side of [-1,1]){const eye=new pc.Entity('Bioluminescent eye');eye.addComponent('render',{type:'sphere',material:medicRed});eye.setLocalScale(.07,.07,.045);eye.setLocalPosition(side*.11,1.23,.2);root.addChild(eye);}
  }
  const group = z > -9 ? 0 : 1;
  root.enabled = group === 0;
  targets.push({ entity: root, alive: true, elite, civilian, archetype, hp:archetype==='swarm'?3:archetype==='brute'?2:1, lastHitTime:0, routeAffinity, head, torso, headJoint: neck, joints, deathTime: 0, headshot: false, group, spawnTime: 0, spawnFrom: new pc.Vec3(x, y, z), spawnTo: new pc.Vec3(x, y, z), spawnWait: 0, spawnElapsed: 0, spawning: false, weapon, rightShoulder, rightElbow,
    deathVelocity: new pc.Vec3(), deathAngularVelocity: new pc.Vec3(), jointPose: [], jointVelocity: [], civilianRunElapsed:0, civilianExited:false, animationClock:Math.random()*Math.PI*2, locomotionBlend:0 });
}
makeTarget(-2.1, 0, -3.8);
makeTarget(1.8, 0, -5.2);
makeTarget(0.2, 0, -8.2, true);
makeTarget(-2.6, 0, -10.2);
makeTarget(2.5, 0, -12.2);
makeTarget(-5.7, 0, -9.25, false, true);
makeTarget(2.8, 0, -16.4, false, false, 'scout');
makeTarget(-2.4, 0, -18.2);
makeTarget(-3.0,0,-11.3,false,false,'swarm','short');
makeTarget(-2.4,0,-13.0,false,false,'swarm','short');
makeTarget(3.0,0,-11.8,true,false,'brute','long');
makeTarget(2.5,0,-15.0,false,false,'scout','long');
makeTarget(3.1,0,-17.0,false,false,'swarm','long');
makeTarget(-3.1,0,-15.2,false,false,'swarm','short');
makeTarget(3.25,0,-19.0,false,false,'swarm','long');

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


// Combat AI state: enemies alternate between leaving cover, telegraphing, firing,
// retreating and shifting to a new lane. The player remains on rails.
type AIState = { phase: 'advance' | 'aim' | 'lock' | 'suppression' | 'throw' | 'fire' | 'retreat' | 'reposition'; timer: number; origin: pc.Vec3; destination: pc.Vec3; attackCooldown: number; };
const aiStates = new Map<Target, AIState>();
const lockWarnings = new Map<Target, HTMLDivElement>();
function showLockWarning(target: Target) {
  const marker = document.createElement('div');
  marker.className = 'lock-warning';
  appElement.appendChild(marker);
  lockWarnings.set(target, marker);
}
function updateLockWarning(target: Target) {
  const marker = lockWarnings.get(target);
  if (!marker) return;
  const screen = camera.camera!.worldToScreen(target.head.getPosition());
  const edge=30;
  marker.style.left = `${Math.max(edge,Math.min(canvas.clientWidth-edge,screen.x))}px`;
  marker.style.top = `${Math.max(edge,Math.min(canvas.clientHeight-edge,screen.y))}px`;
}
function clearLockWarning(target: Target) {
  const marker = lockWarnings.get(target);
  if (marker) marker.remove();
  lockWarnings.delete(target);
}
function playPlayerShotFeedback() {
  // No camera pitch, roll or height movement: only a tiny horizontal screen impulse.

  fpShotKick=1; appElement.classList.remove('recoil');
  muzzleFlashOverlay.classList.remove('flash');
  void appElement.offsetWidth;
  appElement.classList.add('recoil');
  muzzleFlashOverlay.classList.add('flash');
  window.setTimeout(() => appElement.classList.remove('recoil'), 100);
  window.setTimeout(() => muzzleFlashOverlay.classList.remove('flash'), 105);
}
for (const target of targets) {
  if (target.civilian) continue;
  aiStates.set(target, { phase: 'advance', timer: 0, origin: target.entity.getPosition().clone(),
    destination: target.entity.getPosition().clone(), attackCooldown: 1.8 + Math.random() * 1.5 });
}

// Short-lived visible bullet tracers and muzzle flashes.
type CombatEffect = { entity: pc.Entity; life: number; };
const combatEffects: CombatEffect[] = [];
const playerTracerMat = material(new pc.Color(1, 0.78, 0.28), 0.1, 0.9);
const enemyTracerMat = material(new pc.Color(1, 0.16, 0.055), 0.05, 0.9);
const muzzleMat = material(new pc.Color(1, 0.72, 0.25), 0.1, 0.8);
function spawnTracer(start: pc.Vec3, end: pc.Vec3, mat: pc.StandardMaterial, width = 0.025, life = 0.11) {
  const delta = end.clone().sub(start);
  const length = delta.length();
  if (length < 0.01) return;
  const beam = new pc.Entity('Visible bullet tracer');
  beam.addComponent('render', { type: 'box', material: mat });
  beam.setPosition(start.clone().add(end).mulScalar(0.5));
  beam.lookAt(end);
  beam.setLocalScale(width, width, length);
  app.root.addChild(beam);
  combatEffects.push({ entity: beam, life });
}
function spawnEnemyTracer(start: pc.Vec3, end: pc.Vec3, width: number) {
  // Short, transient bullet streak close to the muzzle, not a continuous laser beam.
  const delta = end.clone().sub(start);
  const distance = delta.length();
  if (distance < 0.01) return;
  const shortEnd = start.clone().add(delta.normalize().mulScalar(Math.min(distance, 1.65)));
  spawnTracer(start, shortEnd, enemyTracerMat, width, 0.065);
}
type ThrownProjectile = { entity: pc.Entity; start: pc.Vec3; end: pc.Vec3; progress: number; duration: number; kind: 'knife' | 'missile'; };
const thrownProjectiles: ThrownProjectile[] = [];
const knifeMat = material(new pc.Color(0.68,0.76,0.8),0.78,0.95), missileMat = material(new pc.Color(0.82,0.22,0.08),0.55,0.8);
function spawnThrownProjectile(target: Target, kind: 'knife' | 'missile') {
  const root = new pc.Entity(kind === 'knife' ? 'Incoming thrown knife' : 'Incoming guided missile');
  const body = new pc.Entity(kind === 'knife' ? 'Knife blade' : 'Missile body');
  body.addComponent('render',{type:kind === 'knife' ? 'box' : 'cylinder',material:kind === 'knife' ? knifeMat : missileMat});
  body.setLocalScale(kind === 'knife' ? new pc.Vec3(0.075,0.055,0.72) : new pc.Vec3(0.17,0.52,0.17));
  if (kind === 'missile') body.setLocalEulerAngles(90,0,0); root.addChild(body);
  if (kind === 'knife') { const grip=new pc.Entity('Knife grip'); grip.addComponent('render',{type:'box',material:propWood}); grip.setLocalScale(0.09,0.075,0.2); grip.setLocalPosition(0,0,-0.42); root.addChild(grip); }
  else { const fin=new pc.Entity('Missile fin'); fin.addComponent('render',{type:'box',material:gold}); fin.setLocalScale(0.32,0.05,0.2); root.addChild(fin); }
  const start=target.torso.getPosition().clone().add(new pc.Vec3(0,0.2,0.28));
  const end=camera.getPosition().clone().add(new pc.Vec3((Math.random()-0.5)*0.7,(Math.random()-0.5)*0.48,0.25));
  root.setPosition(start); root.lookAt(end); app.root.addChild(root);
  thrownProjectiles.push({entity:root,start,end,progress:0,duration:kind==='knife'?1.35:1.85,kind});
  message.textContent=kind==='knife'?'FACA ARREMESSADA! ATIRE NELA PARA DEFLETIR!':'MÍSSIL INCOMING! ATIRE PARA DESTRUIR!';
}
function deflectThrownProjectile(direction: pc.Vec3, origin: pc.Vec3) {
  let chosen: ThrownProjectile | null=null, distance=Infinity;
  for (const p of thrownProjectiles) { const v=p.entity.getPosition().clone().sub(origin); const d=v.length(); if(v.normalize().dot(direction)>0.94 && d<distance){chosen=p;distance=d;} }
  if(!chosen)return false; chosen.entity.destroy(); thrownProjectiles.splice(thrownProjectiles.indexOf(chosen),1);
  score += chosen.kind==='missile'?250:150; message.textContent=chosen.kind==='missile'?'MÍSSIL DESTRUÍDO NO AR! +250':'FACA DEFLETIDA! +150'; updateHud(); return true;
}
function spawnMuzzleFlash(position: pc.Vec3) {
  const flash = new pc.Entity('Muzzle flash');
  flash.addComponent('render', { type: 'sphere', material: muzzleMat });
  flash.setPosition(position);
  flash.setLocalScale(0.12, 0.12, 0.2);
  app.root.addChild(flash);
  combatEffects.push({ entity: flash, life: 0.07 });
}
let bossActive = false, bossBriefingOpen = false, bossBriefingShown = false, bossMusicMode = false;
let bossHP = 14, bossClock = 0, bossAttackClock = 2.5, bossAttackPhase = 0;
let bossPhase: 'idle' | 'windup' | 'charge' | 'recovery' | 'vulnerable' = 'idle';
let bossPhaseTime = 0, bossChargeFrom = new pc.Vec3(0, 0, -16), bossChargeTo = new pc.Vec3(2.3, 0, -13.7);
let currentBossKind: BossId = 'cerberus';
let cerberusForm: 1|2 = 1, cerberusTransforming = false, cerberusTransformTime = 0, cerberusAttackHead = 0, cerberusAttackCount = 0, cerberusEntering = false, cerberusEnterTime = 0;
let bossAttackMarker:HTMLDivElement|null=null;
const cerberusHeadGroups: {root:pc.Entity;mouth:pc.Entity;hp:number;maxHp:number;index:number}[] = [];
const hydraHeadGroups: {root:pc.Entity;mouth:pc.Entity;hp:number;maxHp:number;index:number}[] = [];
const elementalAmmo:Record<ElementAmmo,number>={emp:0,fire:0,ice:0};
let selectedElementAmmo:ElementAmmo|null=null;
function elementalAmmoName(element:ElementAmmo):string{return element==='emp'?'EMP':element==='fire'?'INCENDIÁRIA':'CRIOGÊNICA';}
function elementalAmmoColor(element:ElementAmmo):string{return element==='emp'?'#72dfff':element==='fire'?'#ff8a35':'#9cecff';}
function cycleElementalAmmo(){
 const available=(bossProgress.ammoUnlocked as ElementAmmo[]).filter(element=>elementalAmmo[element]>0);
 if(!available.length){selectedElementAmmo=null;message.textContent='NENHUMA MUNIÇÃO ELEMENTAL DISPONÍVEL';updateHud();return;}
 const current=selectedElementAmmo?available.indexOf(selectedElementAmmo):-1;
 selectedElementAmmo=available[(current+1)%available.length];
 message.textContent='MUNIÇÃO SELECIONADA: '+elementalAmmoName(selectedElementAmmo)+' ('+elementalAmmo[selectedElementAmmo]+')';
 updateHud();
}
function consumeElementalBonus(bossId:BossId,baseDamage:number):number{
 if(!selectedElementAmmo||elementalAmmo[selectedElementAmmo]<=0)return baseDamage;
 const multiplier=elementalDamageMultiplier(bossId,selectedElementAmmo);
 if(multiplier<=1)return baseDamage;
 elementalAmmo[selectedElementAmmo]--;
 const bonus=baseDamage*multiplier;
 message.textContent='FRAQUEZA ELEMENTAL EXPLORADA! '+elementalAmmoName(selectedElementAmmo)+' ×'+multiplier.toFixed(2)+' · '+elementalAmmo[selectedElementAmmo]+' RESTANTES';
 if(elementalAmmo[selectedElementAmmo]<=0){selectedElementAmmo=null;}
 return bonus;
}
function refillElementalAmmo(){
 for(const element of ['emp','fire','ice'] as ElementAmmo[])elementalAmmo[element]=bossProgress.ammoUnlocked.includes(element)?4:0;
 selectedElementAmmo=(['emp','fire','ice'] as ElementAmmo[]).find(element=>elementalAmmo[element]>0)??null;
}

let cerberusBody!:pc.Entity;
const bossArms: pc.Entity[] = [];
const bossLegs: pc.Entity[] = [];
let bossCoreShield!: pc.Entity;
const bossArmorDamaged = material(new pc.Color(0.34,0.22,0.16),0.82,0.48);
const bossArmorPlates: {entity:pc.Entity;hp:number;maxHp:number;label:string;radius:number}[] = [];
const boss = new pc.Entity('TITAN-01');
boss.enabled = false;
app.root.addChild(boss);
const bossArmor = material(new pc.Color(0.48, 0.58, 0.66), 0.92, 0.22);
bossArmor.emissive = new pc.Color(0.12,0.2,0.28);
bossArmor.emissiveIntensity = 0.75;
const bossDark = material(new pc.Color(0.018, 0.025, 0.035), 0.72, 0.25);
bossDark.emissive = new pc.Color(0.025,0.055,0.075);
const bossRed = material(new pc.Color(1, 0.025, 0.015), 0.15, 1); bossRed.emissive=new pc.Color(1,0.015,0.005); bossRed.emissiveIntensity=3.2;
const bossRim = material(new pc.Color(0.05,0.72,0.95),0.25,1);bossRim.emissive=new pc.Color(0.02,0.42,0.9);bossRim.emissiveIntensity=1.8;
const bossCoreGlow = new pc.Entity('TITAN-01 exposed red weak point');
bossCoreGlow.addComponent('render', { type: 'sphere', material: bossRed });
bossCoreGlow.setLocalScale(0.42, 0.42, 0.22);
bossCoreGlow.setLocalPosition(0, 1.95, 0.61);
bossCoreGlow.enabled = false;
boss.addChild(bossCoreGlow);
const bossHalo=new pc.Entity('TITAN-01 cyan silhouette halo');
bossHalo.addComponent('render',{type:'torus',material:bossRim});
bossHalo.setLocalScale(2.5,2.5,0.12);bossHalo.setLocalPosition(0,1.65,-0.48);boss.addChild(bossHalo);
bossCoreShield = new pc.Entity('TITAN chest armor shutter');
bossCoreShield.addComponent('render', { type: 'box', material: bossArmor });
bossCoreShield.setLocalScale(0.72, 0.66, 0.18);
bossCoreShield.setLocalPosition(0, 1.95, 0.78);
boss.addChild(bossCoreShield);
function addBossArmorPlate(label:string,position:pc.Vec3,scale:pc.Vec3,radius:number){
 const plate=new pc.Entity('TITAN armor plate — '+label);
 plate.addComponent('render',{type:'box',material:bossArmor});
 plate.setLocalPosition(position);plate.setLocalScale(scale);boss.addChild(plate);
 bossArmorPlates.push({entity:plate,hp:2,maxHp:2,label,radius});
}
addBossArmorPlate('peitoral superior',new pc.Vec3(0,2.38,.51),new pc.Vec3(1.22,.48,.18),.56);
addBossArmorPlate('abdômen',new pc.Vec3(0,1.63,.51),new pc.Vec3(1.08,.42,.18),.5);
addBossArmorPlate('ombro esquerdo',new pc.Vec3(-1.08,2.43,.42),new pc.Vec3(.76,.68,.5),.5);
addBossArmorPlate('ombro direito',new pc.Vec3(1.08,2.43,.42),new pc.Vec3(.76,.68,.5),.5);
function resetBossArmor(){
 for(const plate of bossArmorPlates){plate.hp=plate.maxHp;plate.entity.enabled=true;if(plate.entity.render)plate.entity.render.material=bossArmor;}
 updateBossArmorStatus();
}
function updateBossArmorStatus(){
 const remaining=bossArmorPlates.filter(p=>p.hp>0).length;
 bossArmorStatus.textContent=remaining?('ARMADURA EXTERNA: '+remaining+' / '+bossArmorPlates.length+' PLACAS'):'ARMADURA ROMPIDA — NÚCLEO EXPOSTO NAS JANELAS DE ATAQUE';
 bossArmorStatus.style.color=remaining?'#ffd27a':'#ff6262';
}
const bossBody = new pc.Entity('TITAN-01 armored torso');
bossBody.addComponent('render', { type: 'box', material: bossArmor });
bossBody.setLocalScale(1.65, 2.05, 0.9);
bossBody.setLocalPosition(0, 1.8, 0);
boss.addChild(bossBody);
const bossHead = new pc.Entity('TITAN-01 head');
bossHead.addComponent('render', { type: 'box', material: bossDark });
bossHead.setLocalScale(0.75, 0.62, 0.7);
bossHead.setLocalPosition(0, 3.12, 0);
boss.addChild(bossHead);
for (const side of [-1, 1]) {
  const shoulder = new pc.Entity('TITAN shoulder');
  shoulder.addComponent('render', { type: 'box', material: bossArmor });
  shoulder.setLocalScale(0.72, 0.78, 0.82);
  shoulder.setLocalPosition(side * 1.05, 2.35, 0);
  boss.addChild(shoulder);
  bossArms.push(shoulder);
  const arm = new pc.Entity('TITAN arm');
  arm.addComponent('render', { type: 'capsule', material: bossDark });
  arm.setLocalScale(0.42, 1.25, 0.42);
  arm.setLocalPosition(side * 1.2, 1.45, 0.05);
  boss.addChild(arm);
  const leg = new pc.Entity('TITAN leg');
  leg.addComponent('render', { type: 'capsule', material: bossDark });
  leg.setLocalScale(0.55, 1.15, 0.58);
  leg.setLocalPosition(side * 0.48, 0.45, 0);
  boss.addChild(leg);
  bossLegs.push(leg);
}
const cerberusModel=new pc.Entity('CERBERUS three-headed hellhound');boss.addChild(cerberusModel);
const cerberusHide=material(new pc.Color(.055,.025,.035),.82,.3),cerberusHide2=material(new pc.Color(.16,.045,.035),.72,.38);
const cerberusEye=material(new pc.Color(1,.035,.005),.18,1);cerberusEye.emissive=new pc.Color(1,.015,.002);cerberusEye.emissiveIntensity=3;
const cerberusMouth=material(new pc.Color(1,.12,.015),.2,.9);cerberusMouth.emissive=new pc.Color(1,.035,.005);cerberusMouth.emissiveIntensity=2.2;
const cerberusBreathMats=[material(new pc.Color(1,.12,.015),.1,1),material(new pc.Color(.1,.65,1),.1,1),material(new pc.Color(.2,1,.12),.1,1)];cerberusBreathMats[0].emissive=new pc.Color(1,.04,.005);cerberusBreathMats[1].emissive=new pc.Color(.02,.3,1);cerberusBreathMats[2].emissive=new pc.Color(.08,1,.01);cerberusBreathMats.forEach(m=>m.emissiveIntensity=2.4);
cerberusBody=new pc.Entity('CERBERUS muscular torso');cerberusBody.addComponent('render',{type:'capsule',material:cerberusHide});cerberusBody.setLocalScale(1.12,1.55,.92);cerberusBody.setLocalEulerAngles(90,0,0);cerberusBody.setLocalPosition(0,1.12,-.12);cerberusModel.addChild(cerberusBody);
for(const x of [-.62,.62])for(const z of [-.48,.48]){const leg=new pc.Entity('CERBERUS leg');leg.addComponent('render',{type:'capsule',material:cerberusHide2});leg.setLocalScale(.34,.9,.34);leg.setLocalPosition(x,.52,z);cerberusModel.addChild(leg);const paw=new pc.Entity('CERBERUS clawed paw');paw.addComponent('render',{type:'box',material:cerberusHide});paw.setLocalScale(.48,.2,.42);paw.setLocalPosition(x,.12,z+.08);cerberusModel.addChild(paw);}
const cerberusTail=new pc.Entity('CERBERUS tail');cerberusTail.addComponent('render',{type:'capsule',material:cerberusHide2});cerberusTail.setLocalScale(.16,.78,.16);cerberusTail.setLocalPosition(0,1.45,-.98);cerberusTail.setLocalEulerAngles(-42,0,0);cerberusModel.addChild(cerberusTail);
for(let i=0;i<3;i++){const x=(i-1)*.72;const neck=new pc.Entity('CERBERUS neck '+(i+1));neck.addComponent('render',{type:'capsule',material:cerberusHide2});neck.setLocalScale(.3,.92,.3);neck.setLocalPosition(x*.78,1.68,.28);neck.setLocalEulerAngles(-24,0,(1-i)*-10);cerberusModel.addChild(neck);const root=new pc.Entity('CERBERUS head '+(i+1));root.setLocalPosition(x,2.28,.62);cerberusModel.addChild(root);const skull=new pc.Entity('CERBERUS skull');skull.addComponent('render',{type:'sphere',material:cerberusHide});skull.setLocalScale(.62,.55,.58);root.addChild(skull);const muzzle=new pc.Entity('CERBERUS muzzle');muzzle.addComponent('render',{type:'box',material:cerberusHide2});muzzle.setLocalScale(.42,.24,.48);muzzle.setLocalPosition(0,-.12,.38);root.addChild(muzzle);const mouth=new pc.Entity('CERBERUS glowing maw');mouth.addComponent('render',{type:'box',material:cerberusMouth});mouth.setLocalScale(.28,.075,.08);mouth.setLocalPosition(0,-.24,.57);root.addChild(mouth);for(const side of [-1,1]){const eye=new pc.Entity('CERBERUS burning eye');eye.addComponent('render',{type:'sphere',material:cerberusEye});eye.setLocalScale(.09,.09,.055);eye.setLocalPosition(side*.19,.07,.48);root.addChild(eye);const ear=new pc.Entity('CERBERUS pointed ear');ear.addComponent('render',{type:'cone',material:cerberusHide});ear.setLocalScale(.16,.32,.14);ear.setLocalPosition(side*.23,.38,-.02);root.addChild(ear);}cerberusHeadGroups.push({root,mouth,hp:3,maxHp:3,index:i});}
cerberusModel.enabled=false;
const hydraModel=new pc.Entity('HYDRA five-headed root warden');boss.addChild(hydraModel);
const hydraBark=material(new pc.Color(.12,.19,.075),.72,.42),hydraBarkLight=material(new pc.Color(.27,.34,.1),.66,.38);
const hydraEye=material(new pc.Color(.45,1,.18),.14,1);hydraEye.emissive=new pc.Color(.2,1,.025);hydraEye.emissiveIntensity=2.8;
const hydraMouth=material(new pc.Color(.18,.85,.22),.12,1);hydraMouth.emissive=new pc.Color(.08,.8,.12);hydraMouth.emissiveIntensity=2.2;
const hydraBreathMat=material(new pc.Color(.22,1,.12),.1,1);hydraBreathMat.emissive=new pc.Color(.08,1,.025);hydraBreathMat.emissiveIntensity=2.5;
const hydraBody=new pc.Entity('HYDRA ancient root trunk');hydraBody.addComponent('render',{type:'capsule',material:hydraBark});hydraBody.setLocalScale(1.35,1.7,1.05);hydraBody.setLocalEulerAngles(90,0,0);hydraBody.setLocalPosition(0,1.1,-.12);hydraModel.addChild(hydraBody);
for(const side of [-1,1]){const rootLeg=new pc.Entity('HYDRA root limb');rootLeg.addComponent('render',{type:'capsule',material:hydraBarkLight});rootLeg.setLocalScale(.36,1.15,.38);rootLeg.setLocalPosition(side*.62,.52,-.12);rootLeg.setLocalEulerAngles(0,0,side*12);hydraModel.addChild(rootLeg);}
for(let i=0;i<5;i++){
 const offset=i-2,x=offset*.48;
 const neck=new pc.Entity('HYDRA vine neck '+(i+1));neck.addComponent('render',{type:'capsule',material:hydraBarkLight});neck.setLocalScale(.22,.98,.24);neck.setLocalPosition(x*.82,1.8,.22);neck.setLocalEulerAngles(-18,0,-offset*5);hydraModel.addChild(neck);
 const root=new pc.Entity('HYDRA head '+(i+1));root.setLocalPosition(x,2.55,.56);hydraModel.addChild(root);
 const skull=new pc.Entity('HYDRA thorn skull');skull.addComponent('render',{type:'sphere',material:hydraBark});skull.setLocalScale(.42,.46,.48);root.addChild(skull);
 const snout=new pc.Entity('HYDRA wooden snout');snout.addComponent('render',{type:'box',material:hydraBarkLight});snout.setLocalScale(.32,.2,.42);snout.setLocalPosition(0,-.1,.32);root.addChild(snout);
 const mouth=new pc.Entity('HYDRA glowing throat');mouth.addComponent('render',{type:'box',material:hydraMouth});mouth.setLocalScale(.22,.07,.08);mouth.setLocalPosition(0,-.2,.49);root.addChild(mouth);
 for(const side of [-1,1]){const eye=new pc.Entity('HYDRA acid eye');eye.addComponent('render',{type:'sphere',material:hydraEye});eye.setLocalScale(.065,.065,.05);eye.setLocalPosition(side*.13,.07,.37);root.addChild(eye);const thorn=new pc.Entity('HYDRA thorn');thorn.addComponent('render',{type:'cone',material:hydraBarkLight});thorn.setLocalScale(.12,.26,.12);thorn.setLocalPosition(side*.17,.31,-.04);root.addChild(thorn);}
 hydraHeadGroups.push({root,mouth,hp:2,maxHp:2,index:i});
}
hydraModel.enabled=false;
async function showBossBriefing() {
  if (bossBriefingShown || bossActive) return;
  bossBriefingShown = true;
  bossBriefingOpen = true;
  stageClearReward.textContent='';
  const stage=Number(localStorage.getItem('deadzoneStage')||'1');
  currentBossKind=developerBossOverride??bossForStage(stage,firstBossChoice,bossProgress.defeated.length?bossProgress.defeated:['cerberus'],firstBossStage);
  bossMusicTheme=currentBossKind; 
  bossHudName.textContent=currentBossKind==='cerberus'?'CERBERUS // CÃO INFERNAL':currentBossKind==='hydra'?'HYDRA // RAIZ PRIMORDIAL':'TITAN-01';
  bossBlueprintTitle.textContent=currentBossKind==='cerberus'?'CERBERUS — TRÊS CABEÇAS':currentBossKind==='hydra'?'HYDRA — CINCO CABEÇAS':'TITAN-01';
  bossWarningWord.textContent=currentBossKind==='cerberus'?'CERBERUS WARNING':currentBossKind==='hydra'?'HYDRA WARNING':'WARNING';
  bossBriefingNote.textContent=currentBossKind==='cerberus'?'PONTOS FRACOS: AS TRÊS MANDÍBULAS. ATAQUE DURANTE A ABERTURA DAS BOCAS. FRAQUEZA ELEMENTAL: CRIOGÊNICA. AO PERDER UMA CABEÇA, AS DUAS RESTANTES ENTRAM EM FÚRIA.':currentBossKind==='hydra'?'CINCO GARGANTAS INDEPENDENTES. ATAQUE QUANDO CADA CABEÇA EXPÕE O NÚCLEO VERDE. FRAQUEZA ELEMENTAL: FOGO.':'PONTO VULNERÁVEL: NÚCLEO VERMELHO NO TÓRAX — EXPOSTO SOMENTE APÓS A INVESTIDA. FRAQUEZA ELEMENTAL: EMP.';
  if(currentBossKind==='cerberus'){
    bossBlueprintArt.setAttribute('aria-label','Blueprint do Cerberus com três cabeças e mandíbulas vulneráveis');
    bossBlueprintArt.innerHTML='<defs><pattern id="cbpGrid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#73c9dc" stroke-opacity=".18"/></pattern></defs><rect width="900" height="570" fill="url(#cbpGrid)" stroke="#80d9e8"/><g fill="none" stroke="#a8e8f0" stroke-width="4"><path d="M250 290L310 205 590 205 650 290 590 365H310Z M340 205L280 130 340 90 390 195 M450 205V92L450 45 510 82 510 195 M510 195L560 90 620 130 570 220 M330 365L300 460 350 500 400 380 M570 365L600 460 550 500 500 380"/></g><g fill="#ff3b37" stroke="#ff6969" stroke-width="3"><circle cx="340" cy="170" r="42"/><circle cx="450" cy="120" r="45"/><circle cx="560" cy="170" r="42"/></g><g fill="none" stroke="#ff5555" stroke-width="3"><path d="M380 180L700 90H825M490 130L700 250H825M600 180L700 410H825"/></g><g fill="#ff8b85" font-family="Arial" font-weight="900" font-size="20" letter-spacing="3"><text x="710" y="78">HEAD 01</text><text x="710" y="238">HEAD 02</text><text x="710" y="398">HEAD 03</text></g><g fill="#9edee8" font-family="Arial" font-size="15" letter-spacing="2"><text x="42" y="48">CERBERUS / FRONT ELEVATION</text><text x="42" y="535">TRIPLE THREAT / OMEGA CLASS</text><text x="710" y="520">WEAK POINT: MAWS</text></g>';
  }else if(currentBossKind==='hydra'){
    bossBlueprintArt.setAttribute('aria-label','Blueprint da Hydra com cinco cabeças e gargantas vulneráveis');
    bossBlueprintArt.innerHTML='<defs><pattern id="hbpGrid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#73c9dc" stroke-opacity=".18"/></pattern></defs><rect width="900" height="570" fill="url(#hbpGrid)" stroke="#80d9e8"/><g fill="none" stroke="#9ccf91" stroke-width="9" stroke-linecap="round"><path d="M450 410L450 290M450 310L230 120M450 310L340 75M450 310L450 48M450 310L560 75M450 310L670 120"/></g><g fill="#73e65b" stroke="#d0ff8d" stroke-width="4"><circle cx="230" cy="115" r="34"/><circle cx="340" cy="72" r="34"/><circle cx="450" cy="45" r="36"/><circle cx="560" cy="72" r="34"/><circle cx="670" cy="115" r="34"/></g><g fill="none" stroke="#ff9b44" stroke-width="3"><path d="M230 150L160 260H60M340 110L300 330H60M450 85V390H60M560 110L600 330H840M670 150L740 260H840"/></g><g fill="#b8edaa" font-family="Arial" font-weight="900" font-size="18"><text x="55" y="245">HEAD 01</text><text x="55" y="315">HEAD 02</text><text x="55" y="380">HEAD 03</text><text x="750" y="245">HEAD 04</text><text x="750" y="315">HEAD 05</text></g><g fill="#9edee8" font-family="Arial" font-size="15" letter-spacing="2"><text x="42" y="48">HYDRA / FIVE-HEAD ROOT WARDEN</text><text x="42" y="535">WEAK POINT: EXPOSED THROATS / FIRE</text></g>';
  }else{
    bossBlueprintArt.setAttribute('aria-label','Blueprint do TITAN-01');
    bossBlueprintArt.innerHTML=titanBlueprintMarkup;
  }
  document.exitPointerLock?.();
  message.textContent = 'ALERTA CRÍTICO — AMEAÇA CLASSE ÔMEGA';
  bossMusicMode = true;
  await startProceduralMusic();
  playBossWarningAlarm();
  bossWarningOverlay.style.display = 'grid';
  bossWarningOverlay.classList.remove('warning-active');
  void bossWarningOverlay.offsetWidth;
  bossWarningOverlay.classList.add('warning-active');
  await new Promise<void>(resolve => window.setTimeout(resolve, 2180));
  bossWarningOverlay.classList.remove('warning-active');
  bossWarningOverlay.style.display = 'none';
  bossBriefing.style.display = 'grid';
  message.textContent = currentBossKind==='cerberus'?'BRIEFING TÁTICO — CERBERUS':currentBossKind==='hydra'?'BRIEFING TÁTICO — HYDRA':'BRIEFING TÁTICO — TITAN-01';
}

function applyBossShot(origin:pc.Vec3,direction:pc.Vec3,baseDamage=1):boolean{
 if(!bossActive||!boss.enabled||bossPhase!=='vulnerable')return false;
 if(currentBossKind!=='titan'){
  const activeHeads=currentBossKind==='hydra'?hydraHeadGroups:cerberusHeadGroups;
  let chosen:typeof cerberusHeadGroups[number]|null=null,nearest=Infinity;
  for(const head of activeHeads){if(!head.root.enabled)continue;const d=raySphereEntry(origin,direction,head.mouth.getPosition(),.18);if(d!==null&&d<nearest){nearest=d;chosen=head;}}
  if(!chosen)return false;
  const shotDamage=consumeElementalBonus(currentBossKind,baseDamage)*bossDamage;
  chosen.hp=Math.max(0,chosen.hp-shotDamage);bossHP=Math.max(0,bossHP-shotDamage);
  if(chosen.hp===0){chosen.root.enabled=false;spawnMuzzleFlash(chosen.root.getPosition());message.textContent='CABEÇA '+(chosen.index+1)+' DO '+(currentBossKind==='hydra'?'HYDRA':'CERBERUS')+' DESTRUÍDA!';}
  if(currentBossKind==='cerberus'&&cerberusForm===1&&chosen.hp===0){beginCerberusEnrage();return true;}
  if(bossHP<=0){bossActive=false;boss.enabled=false;active=false;bossHud.style.display='none';bossMusicMode=false;score+=2500;registerBossDefeat(currentBossKind);awardRunGold();message.textContent=(currentBossKind==='hydra'?'HYDRA':'CERBERUS')+' DERROTADO — PRÓXIMO ESTÁGIO LIBERADO · BÔNUS +2500 · PONTUAÇÃO: '+score;showStageClear();return true;}
  const headMax=currentBossKind==='hydra'?10:(cerberusForm===1?3:12);
  bossHealthFill.style.width=(bossHP/headMax*100)+'%';
  bossHealthText.textContent=bossHP+' / '+headMax;
  bossArmorStatus.textContent='CABEÇAS ATIVAS: '+activeHeads.filter(h=>h.root.enabled).length+' / '+activeHeads.length;
  score+=180*scoreMultiplier;updateHud();return true;
 }
 const remaining=bossArmorPlates.filter(p=>p.hp>0);
 if(remaining.length){
  let chosen:typeof bossArmorPlates[number]|null=null,nearest=Infinity;
  for(const plate of remaining){const distance=raySphereEntry(origin,direction,plate.entity.getPosition(),plate.radius);if(distance!==null&&distance<nearest){nearest=distance;chosen=plate;}}
  if(!chosen)return false;
  const shotDamage=consumeElementalBonus(currentBossKind,baseDamage)*bossDamage;
  chosen.hp=Math.max(0,chosen.hp-shotDamage);
  if(chosen.hp===0){chosen.entity.enabled=false;spawnMuzzleFlash(chosen.entity.getPosition());message.textContent='BLINDAGEM DESTRUÍDA: '+chosen.label.toUpperCase()+' — PLACA DESTACADA!';}
  else{if(chosen.entity.render)chosen.entity.render.material=bossArmorDamaged;message.textContent='BLINDAGEM TRINCADA: '+chosen.label.toUpperCase()+' — '+chosen.hp+'/'+chosen.maxHp;}
  updateBossArmorStatus();updateHud();return true;
 }
 if(!bossCoreGlow.enabled)return false;
 const coreDistance=raySphereEntry(origin,direction,bossCoreGlow.getPosition(),.31);
 if(coreDistance===null)return false;
 const shotDamage=consumeElementalBonus(currentBossKind,baseDamage)*bossDamage;
 bossHP=applyBossDamage(bossHP,shotDamage,bossPhase);
 bossHealthFill.style.width=(Math.max(0,bossHP/14)*100)+'%';
 bossHealthText.textContent=bossHP+' / 14';
 const hitScore=350*scoreMultiplier;score+=hitScore;
 bossCoreGlow.setLocalScale(.58,.58,.3);
 message.textContent='NÚCLEO EXPOSTO ATINGIDO! TITAN-01: '+bossHP+'/14 · +'+hitScore;
 updateHud();
 if(bossHP<=0){bossActive=false;boss.enabled=false;active=false;bossHud.style.display='none';registerBossDefeat('titan');score+=2500;awardRunGold();message.textContent='TITAN-01 DESTRUÍDO — PRÓXIMO ESTÁGIO LIBERADO · BÔNUS +2500 · PONTUAÇÃO: '+score;showStageClear();}
 return true;
}

function showCerberusAttackMarker(head:pc.Entity){if(!bossAttackMarker){bossAttackMarker=document.createElement('div');bossAttackMarker.className='lock-warning melee-warning';appElement.appendChild(bossAttackMarker);}const screen=camera.camera!.worldToScreen(head.getPosition());bossAttackMarker.style.left=pc.math.clamp(screen.x,30,canvas.clientWidth-30)+'px';bossAttackMarker.style.top=pc.math.clamp(screen.y,30,canvas.clientHeight-30)+'px';}
function clearBossAttackMarker(){bossAttackMarker?.remove();bossAttackMarker=null;}
function beginCerberusEnrage(){
 cerberusForm=2;cerberusTransforming=true;cerberusTransformTime=0;bossHP=12;bossPhase='idle';bossPhaseTime=0;bossMusicTheme='cerberusEnraged';bossMusicMode=true;
 for(const head of cerberusHeadGroups)if(head.root.enabled){head.hp=6;head.maxHp=6;}
 bossPhaseLabel.textContent='FASE 02 // FÚRIA DAS DUAS CABEÇAS';bossHealthFill.style.width='100%';bossHealthText.textContent='12 / 12';
 bossArmorStatus.textContent='TRANSFORMAÇÃO — DUAS CABEÇAS RESTANTES EM FÚRIA';bossArmorStatus.style.color='#ff7777';
 message.textContent='CERBERUS ENTRA EM FÚRIA! DUAS CABEÇAS RESTANTES — NOVA FASE!';
}
function startBoss() {
  if (bossActive) return;
  bossMusicMode = true;bossMusicTheme=currentBossKind==='cerberus'?'cerberus':currentBossKind==='hydra'?'hydra':'titan';bossActive = true; boss.enabled = true;
  if(currentBossKind==='cerberus'){
    for(const child of boss.children)child.enabled=false;
    cerberusModel.enabled=true;cerberusForm=1;cerberusTransforming=false;cerberusTransformTime=0;cerberusAttackHead=0;cerberusAttackCount=0;cerberusEntering=true;cerberusEnterTime=0;clearBossAttackMarker();bossHP=3;
    cerberusHeadGroups.forEach(h=>{h.root.enabled=true;h.hp=3;h.maxHp=3;h.root.setLocalEulerAngles(0,0,0);h.root.setLocalPosition((h.index-1)*.72,2.28,.62);});
    bossHudName.textContent='CERBERUS // CÃO INFERNAL';bossPhaseLabel.textContent='FASE 01 // TRÊS CABEÇAS ATIVAS';
    bossArmorStatus.textContent='PONTOS FRACOS: MANDÍBULAS DURANTE A ABERTURA';bossArmorStatus.style.color='#ffd27a';
    bossHealthFill.style.width='100%';bossHealthText.textContent='3 / 3';bossHud.style.display='block';
    boss.setPosition(0,-1.35,-16);boss.setLocalScale(1,1,1);bossPhase='idle';bossPhaseTime=0;bossClock=0;
    return;
  }
  if(currentBossKind==='hydra'){
    for(const child of boss.children)child.enabled=false;
    hydraModel.enabled=true;hydraHeadGroups.forEach(h=>{h.root.enabled=true;h.hp=2;h.maxHp=2;h.root.setLocalEulerAngles(0,0,0);h.root.setLocalPosition((h.index-2)*.48,2.55,.56);});
    bossHP=10;cerberusAttackHead=0;cerberusAttackCount=0;cerberusEntering=true;cerberusEnterTime=0;cerberusTransforming=false;clearBossAttackMarker();
    bossHudName.textContent='HYDRA // RAIZ PRIMORDIAL';bossPhaseLabel.textContent='FASE 01 // CINCO CABEÇAS ATIVAS';
    bossArmorStatus.textContent='GARGANTAS EXPOSTAS DURANTE A RECUPERAÇÃO — FRAQUEZA: FOGO';bossArmorStatus.style.color='#8fe87c';
    bossHealthFill.style.width='100%';bossHealthText.textContent='10 / 10';bossHud.style.display='block';
    boss.setPosition(0,-1.35,-16);boss.setLocalScale(1,1,1);bossPhase='idle';bossPhaseTime=0;bossClock=0;
    return;
  }
  for(const child of boss.children)child.enabled=true;
  cerberusModel.enabled=false;hydraModel.enabled=false;
  bossHudName.textContent='TITAN-01';bossPhaseLabel.textContent='FASE 01 // BLINDAGEM ATIVA';
  bossHud.style.display='block'; bossHealthFill.style.width='100%'; bossHealthText.textContent='14 / 14';
  boss.setPosition(0, 0, -16);
  bossPhase = 'idle'; bossPhaseTime = 0; bossAttackClock = 1.6;
  bossClock = 0; bossAttackPhase = 0;
  bossCoreGlow.enabled = false; bossCoreShield.enabled = true; resetBossArmor();
  boss.setPosition(0, 0, -16);
  bossArms.forEach(a => a.setLocalEulerAngles(0, 0, 0));
  bossLegs.forEach(l => l.setLocalEulerAngles(0, 0, 0));
  message.textContent = 'ALERTA — TITAN-01 DETECTADO! ACERTE O NÚCLEO VERMELHO!';
}


/* Original procedural industrial-techno / dubstep score.
   All sounds are synthesized at runtime; no recordings, samples or borrowed melodies. */
type AudioContextWithWebkit = Window & { webkitAudioContext?: typeof AudioContext };
let musicContext: AudioContext | null = null;
let musicMaster: GainNode | null = null;
let sfxMaster: GainNode | null = null;
let musicCompressor: DynamicsCompressorNode | null = null;
let musicNoise: AudioBuffer | null = null;
let musicEnabled = localStorage.getItem('deadzoneMusicEnabled') !== 'false';
let musicLevel = Number(localStorage.getItem('deadzoneMusicVolume') || '0.42');
let musicStep = 0;
let bossMusicTheme:'titan'|'cerberus'|'cerberusEnraged'|'hydra'='titan';
let nextMusicStepAt = 0;
let musicBpm = 112;
musicVolume.value = String(musicLevel);
function syncMusicButton() {
  musicToggle.textContent = musicEnabled ? 'MÚSICA: ON' : 'MÚSICA: OFF';
  musicToggle.setAttribute('aria-pressed', String(musicEnabled));
}
function initProceduralMusic() {
  if (musicContext) return;
  const AudioCtor = window.AudioContext || (window as AudioContextWithWebkit).webkitAudioContext;
  if (!AudioCtor) { musicToggle.textContent = 'ÁUDIO INDISPONÍVEL'; musicToggle.disabled = true; return; }
  musicContext = new AudioCtor();
  musicMaster = musicContext.createGain();
  sfxMaster = musicContext.createGain();
  sfxMaster.gain.value = 0.62;
  sfxMaster.connect(musicContext.destination);
  musicCompressor = musicContext.createDynamicsCompressor();
  musicCompressor.threshold.value = -18;
  musicCompressor.knee.value = 18;
  musicCompressor.ratio.value = 5;
  musicCompressor.attack.value = 0.004;
  musicCompressor.release.value = 0.18;
  musicMaster.gain.value = musicEnabled ? musicLevel : 0;
  musicMaster.connect(musicCompressor);
  musicCompressor.connect(musicContext.destination);
  musicNoise = musicContext.createBuffer(1, musicContext.sampleRate * 1.2, musicContext.sampleRate);
  const data = musicNoise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  nextMusicStepAt = musicContext.currentTime + 0.08;
}
function setMusicLevel() {
  if (!musicContext || !musicMaster) return;
  musicMaster.gain.setTargetAtTime(musicEnabled ? musicLevel : 0, musicContext.currentTime, 0.08);
}
function musicTone(time: number, frequency: number, duration: number, type: OscillatorType, volume: number, cutoff = 12000) {
  if (!musicContext || !musicMaster) return;
  const osc = musicContext.createOscillator();
  const filter = musicContext.createBiquadFilter();
  const gain = musicContext.createGain();
  osc.type = type; osc.frequency.setValueAtTime(frequency, time);
  filter.type = 'lowpass'; filter.frequency.setValueAtTime(cutoff, time);
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), time + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  osc.connect(filter); filter.connect(gain); gain.connect(musicMaster);
  osc.start(time); osc.stop(time + duration + 0.025);
}
function musicKick(time: number, power: number) {
  if (!musicContext || !musicMaster) return;
  const osc = musicContext.createOscillator(), gain = musicContext.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(145, time);
  osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(0.8 * power, time + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.23);
  osc.connect(gain); gain.connect(musicMaster); osc.start(time); osc.stop(time + 0.25);
}
function musicNoiseHit(time: number, duration: number, volume: number, highpass: number, resonance = 0.7) {
  if (!musicContext || !musicMaster || !musicNoise) return;
  const source = musicContext.createBufferSource();
  const filter = musicContext.createBiquadFilter(), gain = musicContext.createGain();
  source.buffer = musicNoise; filter.type = 'highpass'; filter.frequency.value = highpass; filter.Q.value = resonance;
  gain.gain.setValueAtTime(volume, time);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  source.connect(filter); filter.connect(gain); gain.connect(musicMaster);
  source.start(time); source.stop(time + duration);
}
function musicBass(time: number, frequency: number, duration: number, intensity: number, wobble: boolean) {
  if (!musicContext || !musicMaster) return;
  const osc = musicContext.createOscillator(), sub = musicContext.createOscillator();
  const filter = musicContext.createBiquadFilter(), gain = musicContext.createGain();
  const lfo = musicContext.createOscillator(), lfoGain = musicContext.createGain();
  osc.type = 'sawtooth'; osc.frequency.setValueAtTime(frequency, time);
  sub.type = 'sine'; sub.frequency.setValueAtTime(frequency / 2, time);
  filter.type = 'lowpass'; filter.Q.value = 5;
  filter.frequency.setValueAtTime(wobble ? 240 : 680, time);
  if (wobble) {
    lfo.type = 'sine'; lfo.frequency.value = 5.2 + intensity * 2.2;
    lfoGain.gain.value = 520 + intensity * 260;
    lfo.connect(lfoGain); lfoGain.connect(filter.frequency); lfo.start(time); lfo.stop(time + duration);
  }
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(0.23 * intensity, time + 0.018);
  gain.gain.setTargetAtTime(0.075 * intensity, time + 0.035, 0.07);
  gain.gain.setValueAtTime(0.0001, time + duration);
  osc.connect(filter); sub.connect(filter); filter.connect(gain); gain.connect(musicMaster);
  osc.start(time); sub.start(time); osc.stop(time + duration + 0.02); sub.stop(time + duration + 0.02);
}
function musicImpact(time: number, frequency: number, intensity: number) {
  musicTone(time, frequency, 0.16, 'square', 0.035 * intensity, 1800);
  musicTone(time + 0.012, frequency * 1.5, 0.11, 'triangle', 0.018 * intensity, 2600);
}
function playEnemyWeaponSound(target: Target) {
  if (!musicContext || !sfxMaster || !musicNoise || musicContext.state !== 'running') return;
  const now = musicContext.currentTime;
  const elite = target.elite;
  const variant = elite ? 2 : Math.floor(Math.random() * 3);
  const duration = variant === 2 ? 0.24 : 0.13 + Math.random() * 0.045;
  const source = musicContext.createBufferSource();
  const filter = musicContext.createBiquadFilter();
  const noiseGain = musicContext.createGain();
  source.buffer = musicNoise;
  filter.type = variant === 2 ? 'lowpass' : 'bandpass';
  filter.frequency.setValueAtTime(variant === 2 ? 1900 : 3600 + variant * 850, now);
  filter.frequency.exponentialRampToValueAtTime(variant === 2 ? 420 : 900, now + duration);
  filter.Q.value = variant === 2 ? 0.8 : 1.1;
  noiseGain.gain.setValueAtTime(0.0001, now);
  noiseGain.gain.exponentialRampToValueAtTime(variant === 2 ? 0.48 : 0.27, now + 0.004);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  source.connect(filter); filter.connect(noiseGain); noiseGain.connect(sfxMaster);
  source.start(now); source.stop(now + duration);
  const body = musicContext.createOscillator();
  const bodyGain = musicContext.createGain();
  body.type = variant === 2 ? 'sawtooth' : 'triangle';
  const base = variant === 2 ? 78 : variant === 1 ? 112 : 94;
  body.frequency.setValueAtTime(base * (0.94 + Math.random() * 0.12), now);
  body.frequency.exponentialRampToValueAtTime(base * 0.48, now + duration * 0.72);
  bodyGain.gain.setValueAtTime(0.0001, now);
  bodyGain.gain.exponentialRampToValueAtTime(variant === 2 ? 0.18 : 0.10, now + 0.006);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  body.connect(bodyGain); bodyGain.connect(sfxMaster);
  body.start(now); body.stop(now + duration + 0.01);
}
function speakActionCallout() {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const call = new SpeechSynthesisUtterance('Action!');
  call.lang = 'en-US';
  call.rate = 1.08;
  call.pitch = 0.72;
  call.volume = 0.95;
  window.speechSynthesis.speak(call);
}
function scheduleMusicStep(time: number, step: number, bpm: number, intensity: number, bossMode: boolean) {
  const beat = step % 16;
  if (bossMode) {
    if(bossMusicTheme==='hydra'){
      const root=46.25,pattern=[0,3,7,10,5,3,12,10,0,5,7,14,10,7,3,1],sixteenth=60/bpm/4;
      if(beat%4===0)musicKick(time,1.05);if(beat===6||beat===14)musicNoiseHit(time,.26,.2,620,1.5);
      if(beat%2===1)musicNoiseHit(time,.055,.075,2800,.85);
      if(beat%4===2){const f=root*Math.pow(2,pattern[beat]/12);musicBass(time,f,sixteenth*3.5,1.2,true);musicTone(time,f*1.5,sixteenth*2.4,'triangle',.045,750);}
      if(beat===0||beat===8){musicTone(time,92.5,.58,'sawtooth',.07,380);musicTone(time+0.04,138.6,.4,'square',.03,900);}
      if(beat===4||beat===12)musicTone(time,55,.34,'sine',.12,180);
      return;
    }
    if(bossMusicTheme!=='titan'){
      const enraged=bossMusicTheme==='cerberusEnraged',root=enraged?65.41:55,pattern=[0,0,7,3,10,7,5,1,0,0,12,10,7,5,3,1],sixteenth=60/bpm/4;
      if(beat%4===0)musicKick(time,1.12);if(enraged&&beat%2===0)musicKick(time,.52);
      if(beat===4||beat===12)musicNoiseHit(time,.32,.23,430,1.7);
      if(beat%2===1)musicNoiseHit(time,.045,.07,3900,.9);
      if(beat%4===2){const f=root*Math.pow(2,pattern[beat]/12);musicBass(time,f,sixteenth*3.2,1.25,true);musicTone(time,f*2.01,sixteenth*2.5,'sawtooth',.05,900);}
      if(beat===0||beat===8){musicTone(time,110,.62,'sawtooth',.08,420);musicTone(time+0.03,164.8,.48,'square',.035,1100);}
      if(beat===6||beat===14){musicNoiseHit(time,.24,.19,850,2.1);musicTone(time,38.9,.3,'sine',.15,140);}
      return;
    }
    // TITAN-01 has its own sinister motif: chromatic minor-second/tritone movement,
    // distorted low ostinato and metallic dissonant stabs, not merely a faster combat loop.
    const root = 38.89; // D#1
    const darkPattern = [0, 0, 1, 0, 6, 0, 7, 6, 0, 1, 0, 8, 7, 6, 1, 0];
    const semitones = [0, 1, 6, 7, 8, 13, 6, 1, 0, 8, 7, 13, 6, 1, 0, 7];
    const note = darkPattern[beat];
    const sixteenth = 60 / bpm / 4;
    if (beat % 4 === 0) musicKick(time, 1.08);
    if (beat === 4 || beat === 12) musicNoiseHit(time, 0.28, 0.25, 520, 1.4);
    if (beat % 2 === 1) musicNoiseHit(time, 0.055, 0.065, 4800, 0.8);
    if (beat % 2 === 0 || beat === 7 || beat === 15) {
      const freq = root * Math.pow(2, semitones[(note + Math.floor(step / 16)) % 16] / 12);
      musicBass(time, freq, sixteenth * (beat % 4 === 0 ? 3.5 : 2.0), 1.18, true);
      musicTone(time, freq * 2.015, sixteenth * 2.6, 'sawtooth', 0.045, 720);
    }
    if (beat === 0 || beat === 8) {
      musicTone(time, root * 8, 0.42, 'sawtooth', 0.038, 1250);
      musicTone(time + 0.018, root * 8.49, 0.36, 'square', 0.022, 1800);
      musicTone(time, root * 3, 0.5, 'triangle', 0.075, 320);
    }
    if (beat === 6 || beat === 14) {
      musicNoiseHit(time, 0.34, 0.16, 1250, 2.2);
      musicTone(time, 29.14, 0.32, 'sine', 0.18, 130);
    }
    return;
  }
  const bar = Math.floor(step / 16);
  const rootNotes = [55, 55, 65.41, 73.42, 55, 82.41, 73.42, 65.41];
  const root = rootNotes[(bar + (bossMode ? 2 : 0)) % rootNotes.length];
  const sixteenth = 60 / bpm / 4;
  const aggressive = intensity > 0.65;
  if (beat % 4 === 0) musicKick(time, 0.78 + intensity * 0.22);
  if (beat === 4 || beat === 12) musicNoiseHit(time, 0.19, 0.18 + intensity * 0.07, 900, 0.8);
  if (beat % 2 === 1) musicNoiseHit(time, 0.035, 0.045 + intensity * 0.035, 7200, 0.5);
  if (beat === 2 || beat === 10 || (aggressive && (beat === 7 || beat === 15))) {
    musicTone(time, 880 + (beat % 4) * 110, 0.045, 'square', 0.025 + intensity * 0.018, 9500);
  }
  const bassPattern = [0, 0, 3, 0, 5, 0, 3, 7, 0, 0, 5, 3, 7, 5, 3, 2];
  const note = bassPattern[beat];
  if (beat % 2 === 0 || (aggressive && beat % 4 === 3)) {
    const semitones = [0, 3, 5, 7, 10, 12, 10, 7, 5, 3, 0, -2, 0, 5, 7, 10];
    const freq = root * Math.pow(2, semitones[(note + (bar % 2) * 2) % 16] / 12);
    musicBass(time, freq, sixteenth * (beat % 4 === 0 ? 2.7 : 1.55), intensity, aggressive && (beat % 4 === 0 || beat % 4 === 2));
  }
  if (beat === 0 || (bossMode && beat === 8)) {
    const chordRoot = root * (bar % 4 === 3 ? 1.122 : 1);
    musicImpact(time, chordRoot * 4, intensity);
    musicTone(time, chordRoot * 3, sixteenth * 3.8, 'sawtooth', 0.018 * intensity, 1500);
  }
  if (bossMode && (beat === 6 || beat === 14)) {
    musicNoiseHit(time, 0.22, 0.075 * intensity, 1800, 1.8);
    musicTone(time, 42, 0.25, 'sine', 0.11, 180);
  }
}
function updateProceduralMusic(dt: number) {
  if ((!active && !buffSelectionOpen) || !musicContext || !musicEnabled || musicContext.state !== 'running') return;
  const progression = Math.min(1, eliminated / 7 + (currentGroup ? 0.18 : 0));
  const bossMode = bossMusicMode || (bossActive && boss.enabled);
  const targetBpm = bossMode ? (bossMusicTheme==='cerberusEnraged'?172:bossMusicTheme==='hydra'?164:156) : 112 + progression * 32;
  musicBpm += (targetBpm - musicBpm) * Math.min(1, dt * 0.45);
  const intensity = bossMode ? 1 : 0.36 + progression * 0.54;
  const stepDuration = 60 / musicBpm / 4;
  const now = musicContext.currentTime;
  while (nextMusicStepAt < now + 0.12) {
    scheduleMusicStep(nextMusicStepAt, musicStep, musicBpm, intensity, bossMode);
    musicStep++;
    nextMusicStepAt += stepDuration;
  }
}
async function startProceduralMusic() {
  initProceduralMusic();
  if (!musicContext) return;
  try {
    await musicContext.resume();
    nextMusicStepAt = musicContext.currentTime + 0.06;
    setMusicLevel();
  } catch { musicToggle.textContent = 'CLIQUE PARA ATIVAR ÁUDIO'; }
}

function playBossWarningAlarm() {
  if (!musicContext || !sfxMaster || musicContext.state !== 'running') return;
  const now = musicContext.currentTime;
  for (let i = 0; i < 3; i++) {
    const start = now + i * 0.58;
    const osc = musicContext.createOscillator();
    const gain = musicContext.createGain();
    const filter = musicContext.createBiquadFilter();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(920, start);
    osc.frequency.exponentialRampToValueAtTime(620, start + 0.24);
    filter.type = 'lowpass';
    filter.frequency.value = 2100;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.19, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.31);
    osc.connect(filter); filter.connect(gain); gain.connect(sfxMaster);
    osc.start(start); osc.stop(start + 0.33);
  }
}
musicToggle.addEventListener('click', async () => {
  musicEnabled = !musicEnabled;
  localStorage.setItem('deadzoneMusicEnabled', String(musicEnabled));
  syncMusicButton();
shopButton.addEventListener('click',openShop);document.querySelector<HTMLButtonElement>('#menuShopButton')!.addEventListener('click',openShop);closeShop.addEventListener('click',closeShopPanel);updateCosmeticHud();
  if (musicEnabled) await startProceduralMusic(); else setMusicLevel();
});
musicVolume.addEventListener('input', () => {
  musicLevel = Number(musicVolume.value);
  localStorage.setItem('deadzoneMusicVolume', String(musicLevel));
  setMusicLevel();
});
syncMusicButton();

let lives = 3, coins = 0, ammo = 12, eliminated = 0, score = 0, inCover = false, active = false;
let walletGold=Number(localStorage.getItem('deadzoneGold')||'0'),diamonds=Number(localStorage.getItem('deadzoneDiamonds')||'0');
function readSavedJson(key:string,fallback:unknown):unknown{try{const raw=localStorage.getItem(key);return raw?JSON.parse(raw):fallback;}catch{return fallback;}}
let bossProgress=normalizeBossProgress(readSavedJson('deadzoneBossProgress',{}));
let achievementProgress=normalizeAchievements(readSavedJson('deadzoneAchievements',{}));
let lifetimeKills=Math.max(0,Number(localStorage.getItem('deadzoneLifetimeKills')||'0')||0);
let lifetimeDiamonds=Math.max(0,Number(localStorage.getItem('deadzoneLifetimeDiamonds')||'0')||0);
let developerBossOverride:BossId|null=null;
let developerTestMode=false;
let firstBossChoice:BossId=(localStorage.getItem('deadzoneFirstBoss')==='titan'?'titan':localStorage.getItem('deadzoneFirstBoss')==='hydra'?'hydra':'cerberus');
let firstBossStage=Math.max(1,Math.floor(Number(localStorage.getItem('deadzoneFirstBossStage')||'1')||1));

type Cosmetic={id:string;name:string;price:number;color:string;accent:string};
const pistolSkins:Cosmetic[]=[
{id:'service',name:'SERVICE BLACK',price:0,color:'#343b42',accent:'#d2d9df'},
{id:'tactical',name:'TACTICAL BRONZE',price:180,color:'#80613c',accent:'#e4c28b'},
{id:'crimson',name:'CRIMSON TITANIUM',price:320,color:'#67252c',accent:'#d7a4a7'},
{id:'arctic',name:'ARCTIC CHROME',price:420,color:'#9eafb9',accent:'#f1f7fa'},
{id:'neon',name:'MIDNIGHT DAMASCUS',price:650,color:'#252b36',accent:'#8cbed0'}];
const outfitSkins:Cosmetic[]=[
{id:'police',name:'POLICIAL PADRÃO',price:0,color:'#244d83',accent:'#91c8ff'},
{id:'urban',name:'URBAN GHOST',price:8,color:'#424c58',accent:'#b9c5d0'},
{id:'hazmat',name:'HAZMAT RESPONSE',price:14,color:'#c49a24',accent:'#f2e5a5'},
{id:'stealth',name:'NIGHT OPERATIVE',price:22,color:'#171d25',accent:'#596b7a'},
{id:'redline',name:'REDLINE UNIT',price:30,color:'#6e2028',accent:'#f1a0a0'}];
let ownedPistols=new Set<string>(JSON.parse(localStorage.getItem('deadzoneOwnedPistols')||'["service"]'));
let ownedOutfits=new Set<string>(JSON.parse(localStorage.getItem('deadzoneOwnedOutfits')||'["police"]'));
let equippedPistol=localStorage.getItem('deadzoneEquippedPistol')||'service';
let equippedOutfit=localStorage.getItem('deadzoneEquippedOutfit')||'police';
shopButton.addEventListener('click',openShop);document.querySelector<HTMLButtonElement>('#menuShopButton')!.addEventListener('click',openShop);closeShop.addEventListener('click',closeShopPanel);
let runBuffs=new Set<string>(),runFinished=false,buffSelectionOpen=false;
let reloadSpeedMultiplier=1,scoreMultiplier=1,bossDamage=1,bonusRunGold=0;
let reloading = false;
let currentGroup = 0, railMoving = false, railProgress = 0, railDuration = 4.2, railFromZ = 5.8, railToZ = -6.6, railFromX=0,railToX=0;
let deploymentActive=false,deploymentTime=0;const deploymentDuration=1.15;const deploymentOverlay=document.querySelector<HTMLDivElement>('#deploymentOverlay')!;const deploymentProgress=document.querySelector<HTMLDivElement>('#deploymentProgress')!;
let waitingForRoute = false, railCurveX = 0, railCurveY = 0, railPitch = 0;
let coverLane: -1 | 1 = 1, medicRewardProcessed = false, reloadCalloutAt = 0;
let selectedRoute: 'short' | 'long' = 'short';
let longRouteRewardPending = false;
let reloadMode: 'manual' | 'auto' = (localStorage.getItem('deadzoneReloadMode') as 'manual' | 'auto') || 'manual';
let coverMode: 'toggle' | 'hold' = (localStorage.getItem('deadzoneCoverMode') as 'toggle' | 'hold') || 'toggle';
let coverHeld = false;
let coverHoldSource: 'keyboard' | 'pointer' | null = null;
coverModeInput.value = coverMode;
coverModeInput.addEventListener('change', () => {
  coverMode = coverModeInput.value === 'hold' ? 'hold' : 'toggle';
  localStorage.setItem('deadzoneCoverMode', coverMode);
});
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
function renderAmmoRack(eject = false) {
  ammoRack.innerHTML = '';
  for (let i = 0; i < ammo; i++) {
    const round = document.createElement('span');
    round.className = 'round';
    ammoRack.appendChild(round);
  }
  if (eject) {
    const spent = document.createElement('span');
    spent.className = 'round eject';
    spent.setAttribute('aria-hidden', 'true');
    ammoRack.appendChild(spent);
  }
}

const cloudProgressKeys=['deadzoneStage','deadzoneGold','deadzoneDiamonds','deadzoneLifetimeKills','deadzoneLifetimeDiamonds','deadzoneFirstBoss','deadzoneFirstBossStage','deadzoneOwnedPistols','deadzoneOwnedOutfits','deadzoneEquippedPistol','deadzoneEquippedOutfit','deadzoneReloadMode','deadzoneCoverMode','deadzoneSensitivity','deadzoneBossProgress','deadzoneAchievements'];
let cloudSignedIn=false,cloudSyncReady=false,cloudSaveTimer:number|undefined;
function localProgressSnapshot():Record<string,string>{const data:Record<string,string>={};for(const key of cloudProgressKeys){const value=localStorage.getItem(key);if(value!==null)data[key]=value;}return data;}
function mergeProgressSnapshots(local:Record<string,string>,remote:Record<string,string>):Record<string,string>{
 const merged={...remote,...local};
 for(const key of ['deadzoneStage','deadzoneGold','deadzoneDiamonds','deadzoneLifetimeKills','deadzoneLifetimeDiamonds']){
  const a=Number(local[key]||0),b=Number(remote[key]||0);if(Number.isFinite(a)||Number.isFinite(b))merged[key]=String(Math.max(Number.isFinite(a)?a:0,Number.isFinite(b)?b:0));
 }
 for(const key of ['deadzoneOwnedPistols','deadzoneOwnedOutfits']){
  try{const a=JSON.parse(local[key]||'[]'),b=JSON.parse(remote[key]||'[]');if(Array.isArray(a)&&Array.isArray(b))merged[key]=JSON.stringify([...new Set([...b,...a].filter(x=>typeof x==='string'))]);}catch{}
 }
 for(const [key,field] of [['deadzoneBossProgress','defeated'],['deadzoneBossProgress','abilities'],['deadzoneBossProgress','ammoUnlocked']] as const){
  try{const a=JSON.parse(local[key]||'{}'),b=JSON.parse(remote[key]||'{}');const values=[...(Array.isArray(b[field])?b[field]:[]),...(Array.isArray(a[field])?a[field]:[])];const combined={...b,...a,[field]:[...new Set(values)]};merged[key]=JSON.stringify(combined);}catch{}
 }
 try{const a=JSON.parse(local.deadzoneAchievements||'{}'),b=JSON.parse(remote.deadzoneAchievements||'{}');merged.deadzoneAchievements=JSON.stringify({unlocked:[...new Set([...(Array.isArray(b.unlocked)?b.unlocked:[]),...(Array.isArray(a.unlocked)?a.unlocked:[])])]});}catch{}
 const savedBoss=(()=>{try{return JSON.parse(merged.deadzoneBossProgress||'{}').defeated as string[];}catch{return [];}})();
 if(!savedBoss.includes(merged.deadzoneFirstBoss))merged.deadzoneFirstBoss=remote.deadzoneFirstBoss||local.deadzoneFirstBoss||'cerberus';
 return merged;
}
function scheduleCloudSave(){
 if(!cloudConfigured||!cloudSignedIn||!cloudSyncReady)return;
 if(cloudSaveTimer!==undefined)window.clearTimeout(cloudSaveTimer);
 cloudSaveTimer=window.setTimeout(()=>{void saveCloudProgress(localProgressSnapshot()).then(()=>{accountStatus.textContent='CONECTADO — progresso sincronizado com a nuvem.';}).catch(error=>{accountStatus.textContent='ERRO AO SALVAR NA NUVEM: '+(error instanceof Error?error.message:'falha desconhecida');});},900);
}
async function handleCloudSession(session:{user:{email?:string;user_metadata?:Record<string,unknown>} }|null){
 cloudSignedIn=Boolean(session);
 accountSignIn.hidden=cloudSignedIn;accountSignUp.hidden=cloudSignedIn;accountSignOut.hidden=!cloudSignedIn;
 accountEmail.disabled=cloudSignedIn;accountPassword.disabled=cloudSignedIn;accountNickname.disabled=cloudSignedIn;
 leaderboardButton.disabled=!cloudConfigured;
 if(!session){cloudSyncReady=false;accountStatus.textContent=cloudConfigured?'NÃO CONECTADO — entre ou crie uma conta.':'MODO LOCAL — configure Supabase para ativar contas e ranking.';return;}
 const nickname=String(session.user.user_metadata?.nickname??session.user.email?.split('@')[0]??'PLAYER');
 accountStatus.textContent='CONECTADO COMO '+nickname.toUpperCase()+' — sincronizando...';
 try{
  const cloudSave=await loadCloudProgress(),localSave=localProgressSnapshot();
  if(cloudSave&&Object.keys(cloudSave).length){
   const merged=mergeProgressSnapshots(localSave,cloudSave);let changed=false;
   for(const [key,value] of Object.entries(merged)){if(localStorage.getItem(key)!==value){localStorage.setItem(key,value);changed=true;}}
   await saveCloudProgress(merged);cloudSyncReady=true;
   if(changed){accountStatus.textContent='PROGRESSO LOCAL E DA NUVEM MESCLADOS.';window.location.reload();return;}
  }else{await saveCloudProgress(localSave);}
  cloudSyncReady=true;accountStatus.textContent='CONECTADO — progresso sincronizado com a nuvem.';
 }catch(error){cloudSyncReady=false;accountStatus.textContent='FALHA NA SINCRONIZAÇÃO: '+(error instanceof Error?error.message:'erro desconhecido');}
}
async function initializeCloudAccount(){
 accountSignIn.disabled=!cloudConfigured;accountSignUp.disabled=!cloudConfigured;leaderboardButton.disabled=true;
 if(!cloudConfigured){accountStatus.textContent='MODO LOCAL — configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY para ativar login e ranking.';return;}
 try{await handleCloudSession(await getCloudSession());}catch(error){accountStatus.textContent='ERRO DE AUTENTICAÇÃO: '+(error instanceof Error?error.message:'falha desconhecida');}
 onCloudAuthChange(session=>{void handleCloudSession(session);});
}
async function renderCloudLeaderboard(){
 leaderboardList.replaceChildren();
 try{
  const entries=await loadCloudLeaderboard();
  if(!entries.length){leaderboardList.textContent='AINDA NÃO HÁ PONTUAÇÕES PUBLICADAS.';}
  entries.forEach((entry,index)=>{
   const row=document.createElement('div');row.className='leaderboard-row';
   const rank=document.createElement('strong');rank.textContent=String(index+1).padStart(2,'0');
   const player=document.createElement('span');player.textContent=entry.nickname+' · ESTÁGIO '+entry.stage+' · '+entry.kills+' ELIMS';
   const points=document.createElement('strong');points.textContent=entry.score.toLocaleString('pt-BR');
   row.append(rank,player,points);leaderboardList.appendChild(row);
  });
 }catch(error){leaderboardList.textContent='NÃO FOI POSSÍVEL CARREGAR O RANKING: '+(error instanceof Error?error.message:'erro desconhecido');}
 leaderboardPanel.style.display='grid';
}
accountSignUp.addEventListener('click',async()=>{if(!accountNickname.value.trim()){accountStatus.textContent='INFORME UM NICKNAME PÚBLICO.';return;}if(accountPassword.value.length<8){accountStatus.textContent='A SENHA PRECISA TER AO MENOS 8 CARACTERES.';return;}try{await createAccount(accountEmail.value,accountPassword.value,accountNickname.value);accountStatus.textContent='CONTA CRIADA. Verifique seu e-mail para confirmar o cadastro, se solicitado.';}catch(error){accountStatus.textContent='CADASTRO NÃO CONCLUÍDO: '+(error instanceof Error?error.message:'erro desconhecido');}});
accountSignIn.addEventListener('click',async()=>{try{await signIn(accountEmail.value,accountPassword.value);accountStatus.textContent='LOGIN ACEITO — sincronizando progresso...';}catch(error){accountStatus.textContent='LOGIN NÃO CONCLUÍDO: '+(error instanceof Error?error.message:'erro desconhecido');}});
accountSignOut.addEventListener('click',async()=>{try{await signOut();cloudSyncReady=false;}catch(error){accountStatus.textContent='ERRO AO SAIR: '+(error instanceof Error?error.message:'erro desconhecido');}});
leaderboardButton.addEventListener('click',()=>void renderCloudLeaderboard());
closeLeaderboard.addEventListener('click',()=>{leaderboardPanel.style.display='none';});
leaderboardPanel.addEventListener('click',event=>{if(event.target===leaderboardPanel)leaderboardPanel.style.display='none';});
void initializeCloudAccount();

function persistWallet(){localStorage.setItem('deadzoneGold',String(walletGold));localStorage.setItem('deadzoneDiamonds',String(diamonds));scheduleCloudSave();}
function persistBossProgress(){localStorage.setItem('deadzoneBossProgress',JSON.stringify(bossProgress));scheduleCloudSave();}
const achievementCatalog:{id:string;title:string;description:string}[]=[
 {id:'first_blood',title:'PRIMEIRO SANGUE',description:'Elimine seu primeiro inimigo.'},
 {id:'headshot',title:'PRECISÃO CIRÚRGICA',description:'Consiga seu primeiro headshot.'},
 {id:'medic_rescue',title:'NINGUÉM FICA PARA TRÁS',description:'Resgate o médico com sucesso.'},
 {id:'hundred_kills',title:'LIMPEZA DE ZONA',description:'Elimine 100 inimigos ao longo das corridas.'},
 {id:'ten_diamonds',title:'CAÇADOR DE RELÍQUIAS',description:'Encontre 10 diamantes secretos.'},
 {id:'cerberus_slayer',title:'TRÊS VEZES MENOS PERIGOSO',description:'Derrote CERBERUS pela primeira vez.'},
 {id:'titan_slayer',title:'QUEDA DO COLOSSO',description:'Derrote TITAN-01 pela primeira vez.'},
 {id:'hydra_slayer',title:'CORTA-RAÍZES',description:'Derrote HYDRA pela primeira vez.'},
 {id:'boss_collector',title:'DOSSIÊ COMPLETO',description:'Derrote todos os chefes disponíveis.'},
 {id:'five_stages',title:'VETERANO DA ZONA',description:'Alcance o quinto estágio.'}
];
function persistAchievements(){localStorage.setItem('deadzoneAchievements',JSON.stringify(achievementProgress));scheduleCloudSave();}
function recordEnemyElimination(headshot:boolean){
 lifetimeKills++;localStorage.setItem('deadzoneLifetimeKills',String(lifetimeKills));scheduleCloudSave();
 if(lifetimeKills===1)awardAchievement('first_blood');
 if(headshot)awardAchievement('headshot');
 if(lifetimeKills>=100)awardAchievement('hundred_kills');
}
function awardAchievement(id:string){
 if(developerTestMode||achievementProgress.unlocked.includes(id))return;
 const item=achievementCatalog.find(a=>a.id===id);if(!item)return;
 achievementProgress.unlocked.push(id);persistAchievements();
 message.textContent='ACHIEVEMENT DESBLOQUEADO: '+item.title;
 renderAchievements();
}
function renderAchievements(){
 if(!achievementList)return;
 achievementList.innerHTML=achievementCatalog.map(a=>{const unlocked=achievementProgress.unlocked.includes(a.id);return '<article class="achievement-entry '+(unlocked?'unlocked':'locked')+'"><strong>'+(unlocked?'★':'◇')+' '+a.title+'</strong><span>'+a.description+'</span><small>'+(unlocked?'DESBLOQUEADO':'BLOQUEADO')+'</small></article>';}).join('');
 achievementButton.textContent='ACHIEVEMENTS '+achievementProgress.unlocked.length+'/'+achievementCatalog.length;
}
function updateBossChoiceUI(){
 const unlocked=bossProgress.defeated;
 let ammoMigrated=false;for(const id of unlocked){const ammo=ammoRewardForBoss(id);if(!bossProgress.ammoUnlocked.includes(ammo)){bossProgress.ammoUnlocked.push(ammo);ammoMigrated=true;}}if(ammoMigrated)persistBossProgress();
 bossFirstChoice.innerHTML='';
 if(!unlocked.length){const o=document.createElement('option');o.value='cerberus';o.textContent='DERROTE UM CHEFÃO PARA DESBLOQUEAR A ESCOLHA';bossFirstChoice.appendChild(o);bossFirstChoice.disabled=true;bossRelicStatus.textContent='RELÍQUIAS: NENHUMA';return;}
 for(const id of unlocked){const o=document.createElement('option');o.value=id;o.textContent=id==='cerberus'?'CERBERUS':id==='hydra'?'HYDRA':'TITAN-01';bossFirstChoice.appendChild(o);}
 bossFirstChoice.disabled=false;
 if(!unlocked.includes(firstBossChoice)){firstBossChoice=unlocked[0];firstBossStage=Math.max(1,Math.floor(Number(localStorage.getItem('deadzoneStage')||'1')||1));localStorage.setItem('deadzoneFirstBoss',firstBossChoice);localStorage.setItem('deadzoneFirstBossStage',String(firstBossStage));}
 bossFirstChoice.value=firstBossChoice;
 const legacyRelics=bossProgress.abilities.map(id=>id==='cerberus_hunt'?'NÚCLEO DE CAÇA (+1 DANO A CHEFES)':'REATOR DE EMERGÊNCIA (+1 VIDA INICIAL)');const ammoRelics=bossProgress.ammoUnlocked.map(element=>'MUNIÇÃO '+elementalAmmoName(element));bossRelicStatus.textContent='RECOMPENSAS: '+([...legacyRelics,...ammoRelics].join(' · ')||'NENHUMA');
}
function registerBossDefeat(id:BossId){
 if(developerTestMode)return;
 const firstClear=!bossProgress.defeated.includes(id);
 if(firstClear)bossProgress.defeated.push(id);
 const ammo=ammoRewardForBoss(id),newAmmo=!bossProgress.ammoUnlocked.includes(ammo);
 if(newAmmo)bossProgress.ammoUnlocked.push(ammo);
 if(firstClear)awardAchievement(id==='cerberus'?'cerberus_slayer':id==='hydra'?'hydra_slayer':'titan_slayer');
 if(newAmmo){
  stageClearReward.textContent='ITEM ESPECIAL: MUNIÇÃO '+elementalAmmoName(ammo).toUpperCase()+' — 4 DISPAROS POR CORRIDA. FRAQUEZA EXPLORADA: '+(ammo==='emp'?'TITAN-01 / METAL':ammo==='fire'?'HYDRA / MADEIRA':'CERBERUS / FOGO')+'.';
  message.textContent='NOVA MUNIÇÃO ELEMENTAL DESBLOQUEADA: '+elementalAmmoName(ammo);
 }
 if(firstClear||newAmmo)persistBossProgress();
 if(['cerberus','titan','hydra'].every(id=>bossProgress.defeated.includes(id as BossId)))awardAchievement('boss_collector');
 updateBossChoiceUI();
}
function setFirstBossChoice(id:string){
 if(id!=='cerberus'&&id!=='titan'&&id!=='hydra')return;
 if(!bossProgress.defeated.includes(id))return;
 firstBossChoice=id;firstBossStage=Math.max(1,Math.floor(Number(localStorage.getItem('deadzoneStage')||'1')||1));localStorage.setItem('deadzoneFirstBoss',id);localStorage.setItem('deadzoneFirstBossStage',String(firstBossStage));scheduleCloudSave();
}

function skin(list:Cosmetic[],id:string){return list.find(x=>x.id===id)||list[0];}
function updateCosmeticHud(){
 const o=skin(outfitSkins,equippedOutfit),g=skin(pistolSkins,equippedPistol);
 playerPortrait.style.setProperty('--uniform',o.color);playerPortrait.style.setProperty('--uniform-accent',o.accent);
const svg=playerPortrait.querySelector('svg')!;
svg.querySelector('#outfitDetails')?.remove();
const details:Record<string,string>={"police":"<path d=\"M40 104L54 93L70 112L86 93L101 104L94 132L46 132Z\" fill=\"#18365b\" stroke=\"#91c8ff\" stroke-width=\"2\"/><path d=\"M61 111H79V128H61Z\" fill=\"#17212b\"/><path d=\"M48 124H92\" stroke=\"#d7e8f4\" stroke-width=\"3\"/>","urban":"<path d=\"M36 96L52 86L70 108L88 86L105 98L113 130L96 143L88 118H52L44 143L27 130Z\" fill=\"#343f4c\" stroke=\"#c5d2dc\" stroke-width=\"3\"/><path d=\"M53 108L70 124L87 108\" fill=\"none\" stroke=\"#d9e2e8\" stroke-width=\"4\"/><path d=\"M45 135H95M53 94L47 119M87 94L93 119\" stroke=\"#111820\" stroke-width=\"4\"/>","hazmat":"<path d=\"M42 38Q70 -2 98 38L94 81L105 99L126 137L101 149L91 121H49L39 149L14 137L35 99L46 81Z\" fill=\"#c49a24\" stroke=\"#f5e8a4\" stroke-width=\"3\"/><path d=\"M50 43Q70 24 90 43L87 69Q70 84 53 69Z\" fill=\"#28343b\" stroke=\"#f2e5a5\" stroke-width=\"3\"/><path d=\"M57 59H83V70H57Z\" fill=\"#8de4eb\"/><path d=\"M55 109H85V132H55Z\" fill=\"#e7d58a\" stroke=\"#6d5720\" stroke-width=\"3\"/>","stealth":"<path d=\"M39 52Q37 7 70 6Q104 8 101 52L92 82L111 99L127 139L100 150L88 119H52L40 150L13 139L29 99L49 82Z\" fill=\"#151c25\" stroke=\"#617080\" stroke-width=\"3\"/><path d=\"M48 46Q70 31 92 46L88 63H52Z\" fill=\"#060b11\"/><path d=\"M54 105L70 120L86 105M70 120V151\" stroke=\"#778899\" stroke-width=\"4\"/>","redline":"<path d=\"M36 96L52 82L70 105L88 82L105 96L128 133L103 150L90 119H50L37 150L12 133Z\" fill=\"#76232d\" stroke=\"#f1a0a0\" stroke-width=\"3\"/><path d=\"M43 24L70 9L97 24L92 51H48Z\" fill=\"#252b34\" stroke=\"#ef9a9a\" stroke-width=\"3\"/><path d=\"M49 42H91\" stroke=\"#e5b4b4\" stroke-width=\"5\"/><path d=\"M58 111L70 125L82 111\" fill=\"none\" stroke=\"#f1a0a0\" stroke-width=\"4\"/>"};
const layer=document.createElementNS('http://www.w3.org/2000/svg','g');layer.setAttribute('id','outfitDetails');layer.innerHTML=details[equippedOutfit]||details.police;svg.appendChild(layer);
 pistolSkinArt.style.setProperty('--gun-color',g.color);pistolSkinArt.style.setProperty('--gun-accent',g.accent);pistolSkinArt.dataset.skin=equippedPistol;
 const gunSvg=pistolSkinArt.querySelector('svg')!;gunSvg.querySelector('#gunEngraving')?.remove();
 const engravings:Record<string,string>={service:'<path d="M62 49H190M62 56H175" stroke="#e4e9ec" stroke-width="2" opacity=".7"/><path d="M160 43L174 58L188 43" fill="none" stroke="#d8e0e5" stroke-width="2"/>',tactical:'<path d="M68 47L88 60L108 47L128 60L148 47L168 60L188 47" fill="none" stroke="#f0d4a2" stroke-width="3"/><path d="M112 92L132 112L145 102" fill="none" stroke="#e8c58e" stroke-width="3"/>',crimson:'<path d="M70 46L110 62L145 44L185 61" fill="none" stroke="#f2b2b6" stroke-width="3"/><path d="M151 46L164 58L177 46" fill="none" stroke="#fff" stroke-width="2"/>',arctic:'<path d="M65 48H195M75 54H185M95 42V60M165 42V60" stroke="#f5fbff" stroke-width="2"/><circle cx="200" cy="52" r="5" fill="#fff"/>',neon:'<path d="M67 47L90 60L113 47L136 60L159 47L182 60L205 47" fill="none" stroke="#9bd7e9" stroke-width="3"/><path d="M120 90L130 100L140 90" fill="none" stroke="#d7f7ff" stroke-width="3"/>'};
 const engraving=document.createElementNS('http://www.w3.org/2000/svg','g');engraving.id='gunEngraving';engraving.innerHTML=engravings[equippedPistol]||engravings.service;gunSvg.appendChild(engraving);
 playerPortrait.classList.toggle('in-cover',inCover);currencyHud.textContent=`GOLD ${walletGold}  ◆  DIAMANTES ${diamonds}`;
 playerPortrait.setAttribute('aria-label',`Protagonista ${o.name}, ${inCover?'em cover':'em pé'}`);
}
function renderShop(){
 const render=(title:string,items:Cosmetic[],owned:Set<string>,equipped:string,currency:'gold'|'diamonds')=>`<section class="shop-section"><h3>${title}</h3><div class="shop-grid">${items.map(x=>{const has=owned.has(x.id),eq=equipped===x.id;return `<article class="shop-item"><div class="swatch" style="--swatch:${x.color};--accent:${x.accent}"></div><b>${x.name}</b><small>${x.price===0?'PADRÃO':x.price+' '+(currency==='gold'?'GOLD':'DIAMANTES')}</small><button data-id="${x.id}" data-currency="${currency}" ${eq?'disabled':''}>${eq?'EQUIPADO':has?'EQUIPAR':'COMPRAR'}</button></article>`;}).join('')}</div></section>`;
 shopContent.innerHTML=render('SKINS DE PISTOLA',pistolSkins,ownedPistols,equippedPistol,'gold')+render('UNIFORMES',outfitSkins,ownedOutfits,equippedOutfit,'diamonds');
 shopContent.querySelectorAll<HTMLButtonElement>('button[data-id]').forEach(b=>b.addEventListener('click',()=>{
  const id=b.dataset.id!,c=b.dataset.currency!;
  if(c==='gold'){const x=skin(pistolSkins,id);if(!ownedPistols.has(id)){if(walletGold<x.price)return;walletGold-=x.price;ownedPistols.add(id);}equippedPistol=id;localStorage.setItem('deadzoneOwnedPistols',JSON.stringify([...ownedPistols]));localStorage.setItem('deadzoneEquippedPistol',id);}
  else{const x=skin(outfitSkins,id);if(!ownedOutfits.has(id)){if(diamonds<x.price)return;diamonds-=x.price;ownedOutfits.add(id);}equippedOutfit=id;localStorage.setItem('deadzoneOwnedOutfits',JSON.stringify([...ownedOutfits]));localStorage.setItem('deadzoneEquippedOutfit',id);}
  persistWallet();updateCosmeticHud();renderShop();updateHud();
 }));
}
function openShop(){renderShop();shopPanel.style.display='grid';if(active)document.exitPointerLock?.();}
function closeShopPanel(){shopPanel.style.display='none';if(active)canvas.requestPointerLock?.();else if(runFinished&&runEndPanel)runEndPanel.style.display='grid';}
function showRunEnd(){
 if(runEndPanel.style.display==='grid')return;
 awardRunGold();active=false;bossActive=false;boss.enabled=false;bossHud.style.display='none';
 document.exitPointerLock?.();runEndTitle.textContent='FIM DE CORRIDA';
 runEndSummary.textContent=`PONTUAÇÃO: ${score} · GOLD ACUMULADO NA CONTA`;
 runEndPanel.style.display='grid';
}
function showStageClear(){
 active=false;bossActive=false;boss.enabled=false;bossHud.style.display='none';
 document.exitPointerLock?.();awardRunGold();
 stageClearSummary.textContent=(currentBossKind==='cerberus'?'CERBERUS':currentBossKind==='hydra'?'HYDRA':'TITAN-01')+' NEUTRALIZADO. A PRÓXIMA OPERAÇÃO AGUARDA.';
 if(!stageClearReward.textContent)stageClearReward.textContent='CHEFÃO DERROTADO NOVAMENTE — NENHUMA NOVA RELÍQUIA.';
 runEndPanel.style.display='none';stagePanel.style.display='grid';
}
async function beginNextStage(){
 const stage=nextStageNumber(Number(localStorage.getItem('deadzoneStage')||'1'));
 if(stage>=5)awardAchievement('five_stages');
 localStorage.setItem('deadzoneStage',String(stage));
 firstBossStage=stage;localStorage.setItem('deadzoneFirstBossStage',String(stage));
 sessionStorage.setItem('deadzoneAutoNextStage','1');
 if(cloudSignedIn){try{await saveCloudProgress(localProgressSnapshot());}catch(error){accountStatus.textContent='ESTÁGIO SALVO LOCALMENTE; SINCRONIZAÇÃO PENDENTE.';}}
 window.location.reload();
}
function awardRunGold(){if(runFinished)return;runFinished=true;const earned=calculateRunGold(score,bonusRunGold);walletGold+=earned;persistWallet();updateCosmeticHud();updateHud();message.textContent+=` · +${earned} GOLD NA CONTA`;scheduleCloudSave();if(cloudSignedIn&&!developerTestMode){const stage=Math.max(1,Number(localStorage.getItem('deadzoneStage')||'1')||1);void submitCloudScore(score,stage,eliminated,crypto.randomUUID()).then(()=>{accountStatus.textContent='PONTUAÇÃO ENVIADA AO RANKING GLOBAL.';}).catch(error=>{accountStatus.textContent='PONTUAÇÃO NÃO ENVIADA: '+(error instanceof Error?error.message:'erro desconhecido');});}}
let buffFocusIndex=0;
function selectBuffFocus(index:number){
 const buttons=Array.from(buffChoices.querySelectorAll<HTMLButtonElement>('button'));
 if(!buttons.length)return;
 buffFocusIndex=(index+buttons.length)%buttons.length;
 buttons.forEach((b,i)=>{b.classList.toggle('keyboard-selected',i===buffFocusIndex);b.setAttribute('aria-pressed',String(i===buffFocusIndex));});
 buttons[buffFocusIndex].focus({preventScroll:true});
}
function confirmBuffSelection(){
 const buttons=Array.from(buffChoices.querySelectorAll<HTMLButtonElement>('button'));
 buttons[buffFocusIndex]?.click();
}
function showBuffSelection(segment:number,after:()=>void){
 if(buffSelectionOpen)return;buffSelectionOpen=true;active=false;
 document.exitPointerLock?.();
 const opts=[
 {id:'sniper',name:'RAIL SNIPER',desc:'4 tiros perfurantes que atravessam inimigos alinhados.',apply:()=>{sniperAmmo=4;shotgunAmmo=0;setRunWeapon('sniper');}},
 {id:'shotgun',name:'BREACH SHOTGUN',desc:'6 disparos de 9 pellets em cone para grupos frágeis.',apply:()=>{shotgunAmmo=6;sniperAmmo=0;setRunWeapon('shotgun');}},
 {id:'quick',name:'QUICKDRAW',desc:'Recarga 30% mais rápida.',apply:()=>reloadSpeedMultiplier*=.7},
 {id:'deadeye',name:'DEADEYE',desc:'Pontuação de combate +20%.',apply:()=>scoreMultiplier*=1.2},
 {id:'overdrive',name:'OVERDRIVE',desc:'Dano ao TITAN-01 +1 por disparo.',apply:()=>bossDamage++},
 {id:'scavenger',name:'SCAVENGER',desc:'+100 Gold ao fim da corrida.',apply:()=>bonusRunGold+=100},
 {id:'medic',name:'FIELD MEDIC',desc:'Recupere 1 vida (máximo 5).',apply:()=>lives=Math.min(5,lives+1)}];
 buffPanel.style.display='grid';buffChoices.innerHTML=opts.map(x=>`<button type="button" data-buff="${x.id}"><b>${x.name}</b><span>${x.desc}</span></button>`).join('');
 buffChoices.querySelectorAll<HTMLButtonElement>('button').forEach(b=>b.addEventListener('click',()=>{
  const chosen=opts.find(x=>x.id===b.dataset.buff);if(!chosen)return;
  chosen.apply();runBuffs.add(chosen.id);buffPanel.style.display='none';buffSelectionOpen=false;active=true;updateHud();after();
 }));
 buffFocusIndex=0;selectBuffFocus(0);
 message.textContent=`SEGMENTO ${segment+1} CONCLUÍDO — ESCOLHA UM BUFF (WASD / SETAS + ENTER)`;
}
function updateHud() {
  renderAmmoRack();
  const remaining=countRemainingThreats(targets,currentGroup,selectedRoute);
  const shownAmmo=equippedRunWeapon==='sniper'?sniperAmmo:equippedRunWeapon==='shotgun'?shotgunAmmo:ammo;const shownWeapon=equippedRunWeapon==='sniper'?'SNIPER':equippedRunWeapon==='shotgun'?'SHOTGUN':'PISTOLA';
   const elementHud=selectedElementAmmo&&elementalAmmo[selectedElementAmmo]>0?'<br>ELEMENTAL [Q]: '+elementalAmmoName(selectedElementAmmo)+' ×'+elementalAmmo[selectedElementAmmo]:'<br>ELEMENTAL [Q]: '+(bossProgress.ammoUnlocked.length?'TROQUE':'BLOQUEADA');
   stats.innerHTML = 'VIDAS: '+lives+'<br>AMEAÇAS: '+remaining+'<br>PONTUAÇÃO: '+score+'<br>SUPRIMENTOS: '+coins+'<br>'+shownWeapon+': '+shownAmmo+(equippedRunWeapon==='pistol'?' / ∞':'')+elementHud;
  updateCosmeticHud();
  bossHud.style.display = bossActive ? 'block' : 'none';
  const bossMaxHp=currentBossKind==='cerberus'?(cerberusForm===1?3:12):currentBossKind==='hydra'?10:14;
  bossHealthFill.style.width = `${Math.max(0, bossHP / bossMaxHp) * 100}%`;
  bossHealthText.textContent = `${bossHP} / ${bossMaxHp}`;
  coverButton.textContent = coverMode === 'hold'
    ? (inCover ? 'SEGURE PARA SAIR DO COVER' : 'SOLTE PARA ENTRAR NO COVER')
    : (inCover ? 'SAIR DO COVER [ESPAÇO]' : 'ENTRAR EM COVER [ESPAÇO]');
}
function setCoverState(covered: boolean) {
  if (!active || bossBriefingOpen || railMoving || inCover === covered) return;
  inCover = covered;
  if (covered) coverLane = yaw < 0 ? -1 : 1;
  camera.setPosition(inCover ? coverLane * 1.42 : 0, inCover ? 1.08 : 1.65, camera.getPosition().z);
  if (inCover && reloadMode === 'auto' && ammo < 12) reload();
  message.textContent = inCover ? 'EM COBERTURA' : 'ELIMINE AS AMEAÇAS'; updateCosmeticHud();
  updateHud();
}
function toggleCover() {
  if (!active || bossBriefingOpen || railMoving || coverMode === 'hold') return;
  setCoverState(!inCover);
}
function beginCoverHold(source: 'keyboard' | 'pointer') {
  if (!active || bossBriefingOpen || railMoving || coverMode !== 'hold' || coverHeld) return;
  coverHeld = true;
  coverHoldSource = source;
  setCoverState(false);
}
function endCoverHold(source?: 'keyboard' | 'pointer') {
  if (!coverHeld || (source && coverHoldSource !== source)) return;
  coverHeld = false;
  coverHoldSource = null;
  if (!railMoving && active && coverMode === 'hold') setCoverState(true);
}
function speakReloadCallout() {
  const now = performance.now(); if (now - reloadCalloutAt < 850 || !('speechSynthesis' in window)) return;
  reloadCalloutAt = now; window.speechSynthesis.cancel();
  const call = new SpeechSynthesisUtterance('Reload!'); call.lang = 'en-US'; call.rate = 1.02; call.pitch = 0.78; call.volume = 0.9;
  window.speechSynthesis.speak(call);
}
function reload() {
  if (!active || reloading || ammo === 12) return;
  reloading = true; fpReloadBlend=1; message.textContent = 'RECARREGANDO...';
  window.setTimeout(() => { ammo = 12; reloading = false; message.textContent = 'ELIMINE AS AMEAÇAS'; updateHud(); }, 900*reloadSpeedMultiplier);
}
function chooseRoute(route: 'short' | 'long') {
  if (!active || !waitingForRoute || railMoving) return;
  waitingForRoute = false;
  selectedRoute = route;
  routePlaques.forEach(p => { p.entity.enabled = false; });
  coverHeld = false;
  setCoverState(true);
  railMoving = true;
  railProgress = 0;
  railFromZ = camera.getPosition().z; railFromX=camera.getPosition().x; railToX=route==='long'?3.25:-3.25;setBranchWorld(route);
  for(const t of targets.filter(t=>t.group===1)){const p=t.entity.getPosition();const side=route==='long'?1:-1;t.entity.setPosition(side*(1.35+Math.abs(p.x)*.48),p.y,route==='long'?p.z-1.6:p.z+0.65);if(t.routeAffinity!=='both')t.entity.enabled=t.routeAffinity===route;}
  if (route === 'long') {
    railToZ = -6.6;
    railDuration = 4.8;
    railCurveX = 1.05; railCurveY = 1.05; railPitch = -8.0;
    longRouteRewardPending = true;
    message.textContent = 'ROTA LONGA — EXPLORAÇÃO E RECOMPENSA EXTRA';
  } else {
    railToZ = -6.6;
    railDuration = 3.4;
    railCurveX = -0.85; railCurveY = 0.72; railPitch = 7.0;
    longRouteRewardPending = false;
    message.textContent = 'ROTA CURTA — AVANÇO RÁPIDO';
  }
}
function raySphereEntry(origin:pc.Vec3,direction:pc.Vec3,center:pc.Vec3,radius:number):number|null{
 const toCenter=center.clone().sub(origin);
 const projection=toCenter.dot(direction);
 if(projection<=0)return null;
 const perpendicularSq=Math.max(0,toCenter.lengthSq()-projection*projection);
 const radiusSq=radius*radius;
 if(perpendicularSq>radiusSq)return null;
 return Math.max(0,projection-Math.sqrt(radiusSq-perpendicularSq));
}
function shoot() {
  if (bossBriefingOpen || !active || (inCover && !waitingForRoute) || reloading) return;
  if(equippedRunWeapon==='pistol'&&ammo<=0){message.textContent='RELOAD! — PENTE VAZIO';speakReloadCallout();return;}
  if(equippedRunWeapon==='sniper'&&sniperAmmo<=0)setRunWeapon('pistol');
  if(equippedRunWeapon==='shotgun'&&shotgunAmmo<=0)setRunWeapon('pistol');
  if(equippedRunWeapon==='pistol'){ammo--;renderAmmoRack(true);}else if(equippedRunWeapon==='sniper')sniperAmmo--;else shotgunAmmo--;
  updateHud();playPlayerShotFeedback();
  const from = camera.camera!.screenToWorld(canvas.clientWidth / 2, canvas.clientHeight / 2, camera.camera!.nearClip);
  const to = camera.camera!.screenToWorld(canvas.clientWidth / 2, canvas.clientHeight / 2, camera.camera!.farClip);
  const direction = to.sub(from).normalize();
  const playerShotStart = camera.getPosition().clone().add(direction.clone().mulScalar(0.42));
  if (deflectThrownProjectile(direction, playerShotStart)) { spawnTracer(playerShotStart,playerShotStart.clone().add(direction.clone().mulScalar(1.5)),playerTracerMat,0.025,0.08); return; }
  if(equippedRunWeapon!=='pistol'){
    const weapon=equippedRunWeapon;const hitMap=new Map<Target,{zone:'head'|'body';distance:number;error:number}>();
    const rays=weapon==='sniper'?1:9;
    for(let p=0;p<rays;p++){
      const spread=weapon==='shotgun'?0.052:0;const ray=direction.clone().add(new pc.Vec3((Math.random()-.5)*spread,(Math.random()-.5)*spread*.72,0)).normalize();
      const candidates:{t:Target;zone:'head'|'body';d:number;error:number}[]=[];
      for(const t of targets){if(!t.alive||!t.entity.enabled||t.civilian)continue;for(const z of [{zone:'head' as const,pos:t.head.getPosition(),r:.135},{zone:'body' as const,pos:t.torso.getPosition(),r:.19}]){
        const d=raySphereEntry(playerShotStart,ray,z.pos,z.r);if(d===null)continue;const v=z.pos.clone().sub(playerShotStart),along=v.dot(ray),err=v.sub(ray.clone().mulScalar(along)).length()/z.r;candidates.push({t,zone:z.zone,d,error:err});}}
      candidates.sort((a,b)=>a.d-b.d);if(weapon==='sniper'){for(const c of candidates)if(!hitMap.has(c.t))hitMap.set(c.t,{zone:c.zone,distance:c.d,error:c.error});}else if(candidates.length&&!hitMap.has(candidates[0].t)){const c=candidates[0];hitMap.set(c.t,{zone:c.zone,distance:c.d,error:c.error});}
    }
    const hits=Array.from(hitMap.entries()).sort((a,b)=>a[1].distance-b[1].distance);spawnTracer(playerShotStart,playerShotStart.clone().add(direction.clone().mulScalar(weapon==='sniper'?38:24)),playerTracerMat,weapon==='sniper'?0.012:0.028,0.12);
    for(const [t,h] of hits){if(!t.alive)continue;if(t.hp>1){t.hp--;continue;}t.alive=false;t.deathTime=0;t.headshot=h.zone==='head';t.deathVelocity=new pc.Vec3((Math.random()-.5)*1.25,1.35,-.45);t.deathAngularVelocity=new pc.Vec3(-25+Math.random()*50,(Math.random()-.5)*45,(Math.random()<.5?-1:1)*165);t.jointPose=t.joints.map((_,i)=>i%4===0?-42:i%4===1?-62:i%4===2?24:58);t.jointVelocity=t.joints.map(()=>0);const base=t.elite?200:100,reflex=Math.round(200*Math.max(0,1-(performance.now()/1000-t.spawnTime)/5)),precision=Math.round(150*Math.max(0,1-h.error/.035));score+=calculateKillScore(base,t.headshot,reflex,precision,scoreMultiplier);eliminated++;recordEnemyElimination(t.headshot);}
    const bossHit=bossActive&&boss.enabled?applyBossShot(playerShotStart,direction,weapon==='sniper'?4:2):false;
    if(!bossHit)message.textContent=weapon==='sniper'?'SNIPER: '+hits.length+' ALVO(S) PERFURADO(S)':'SHOTGUN: '+hits.length+' ALVO(S) ATINGIDO(S)';
    if((weapon==='sniper'&&sniperAmmo===0)||(weapon==='shotgun'&&shotgunAmmo===0)){setRunWeapon('pistol');message.textContent+=' — VOLTANDO À PISTOLA';}updateHud();return;
  }
  let playerShotEnd = playerShotStart.clone().add(direction.clone().mulScalar(38));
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
  let nearestShotDistance = playerShotEnd.clone().sub(playerShotStart).length();
  let bestProp: DestructibleProp | null = null;
  let bestPropDistance = Infinity;
  for (const prop of destructibleProps) {
    if (!prop.entity.enabled) continue;
    const candidate = prop.position.clone().sub(playerShotStart);
    const distance = candidate.length();
    if (candidate.normalize().dot(direction) > 0.986 && distance < bestPropDistance) {
      bestProp = prop;
      bestPropDistance = distance;
      if (distance < nearestShotDistance) {
        nearestShotDistance = distance;
        playerShotEnd = prop.position.clone();
      }
    }
  }
  let hitJewel:HiddenJewel|null=null,jewelDistance=Infinity;
  for(const jewel of hiddenJewels){if(jewel.collected||!jewel.entity.enabled)continue;const v=jewel.position.clone().sub(playerShotStart),d=v.length();if(v.normalize().dot(direction)>.984&&d<jewelDistance){hitJewel=jewel;jewelDistance=d;if(d<nearestShotDistance){nearestShotDistance=d;playerShotEnd=jewel.position.clone();}}}
  for (const target of targets) {
    if (!target.alive || !target.entity.enabled || target.civilian) continue;
    const torsoPoint=target.torso.getPosition();
    const hitDistance=raySphereEntry(playerShotStart,direction,torsoPoint,0.19);
    if(hitDistance!==null&&hitDistance<nearestShotDistance){
      nearestShotDistance=hitDistance;
      playerShotEnd=playerShotStart.clone().add(direction.clone().mulScalar(hitDistance));
    }
  }
  if (bossActive && boss.enabled && bossPhase === 'vulnerable' && currentBossKind==='cerberus') {
    let nearestHead:typeof cerberusHeadGroups[number]|null=null,nearestHeadDistance=Infinity;
    for(const head of cerberusHeadGroups){if(!head.root.enabled)continue;const v=head.mouth.getPosition().clone().sub(playerShotStart),d=v.length();if(v.normalize().dot(direction)>.95&&d<nearestHeadDistance){nearestHead=head;nearestHeadDistance=d;}}
    if(nearestHead){nearestShotDistance=nearestHeadDistance;playerShotEnd=nearestHead.root.getPosition().clone();}
  } else if (bossActive && boss.enabled && bossPhase === 'vulnerable' && bossCoreGlow.enabled) {
    const bossPoint = bossCoreGlow.getPosition().clone();
    const candidate = bossPoint.clone().sub(playerShotStart);
    const bossDistance = candidate.length();
    if (candidate.normalize().dot(direction) > 0.95 && bossDistance < nearestShotDistance) {
      nearestShotDistance = bossDistance;
      playerShotEnd = bossPoint;
    }
  }
  spawnTracer(playerShotStart, playerShotEnd, playerTracerMat, 0.018, 0.09);
  let best: Target | null = null, bestZone: 'head' | 'body' | null = null, bestError = Infinity, bestDistance = Infinity;
  for (const target of targets) {
    if (!target.alive || !target.entity.enabled || target.civilian) continue;
    const zones=[{name:'head' as const,pos:target.head.getPosition(),radius:.135},{name:'body' as const,pos:target.torso.getPosition(),radius:.19}];
    for(const zone of zones){
      const hitDistance=raySphereEntry(playerShotStart,direction,zone.pos,zone.radius);
      if(hitDistance!==null&&hitDistance<bestDistance){
        const toZone=zone.pos.clone().sub(playerShotStart),along=toZone.dot(direction);
        const lateral=toZone.sub(direction.clone().mulScalar(along)).length();
        best=target;bestZone=zone.name;bestError=lateral/zone.radius;bestDistance=hitDistance;
      }
    }
  }
  if(hitJewel&&jewelDistance<bestDistance&&jewelDistance<bestPropDistance){hitJewel.collected=true;hitJewel.entity.destroy();hitJewel.glow.destroy();diamonds++;lifetimeDiamonds++;localStorage.setItem('deadzoneLifetimeDiamonds',String(lifetimeDiamonds));if(lifetimeDiamonds>=10)awardAchievement('ten_diamonds');persistWallet();message.textContent='DIAMANTE COLETADO! +1 DIAMANTE — USE NA LOJA DE UNIFORMES';updateHud();return;}
  if (bestProp && bestPropDistance < bestDistance) { damageDestructibleProp(bestProp); return; }
  let medic: Target | null=null, medicDist=Infinity;
  for (const t of targets) { if(!t.civilian||!t.alive||!t.entity.enabled) continue; const d=raySphereEntry(playerShotStart,direction,t.torso.getPosition(),.19); if(d!==null&&d<medicDist){medic=t;medicDist=d;} }
  if(medic&&medicDist<bestDistance){ medic.alive=false; medic.deathTime=0; medic.deathVelocity=new pc.Vec3((Math.random()-.5)*.38,.22,-.08); medic.deathAngularVelocity=new pc.Vec3(0,0,0); medic.jointPose=medic.joints.map((_,i)=>i===0?-58:i===1?-82:i===2?24:i===3?18:i%2===0?48:-32); medic.jointVelocity=medic.joints.map(()=>0); lives=Math.max(0,lives-1); message.textContent='REFÉM ATINGIDO! KIT DE CURA PERDIDO · -1 VIDA'; if(lives<=0){message.textContent='VOCÊ FOI ELIMINADO — PONTUAÇÃO: '+score;showRunEnd();} updateHud(); return; }
  if (bossActive && boss.enabled) {
    if(applyBossShot(playerShotStart,direction,1))return;
    const bodyVec=bossBody.getPosition().clone().sub(camera.getPosition());
    const bodyAlign=bodyVec.normalize().dot(direction);
    if(bodyAlign>0.972){
      const armorRemaining=bossArmorPlates.some(p=>p.hp>0);
      message.textContent=bossPhase!=='vulnerable'?'BLINDAGEM FECHADA — AGUARDE A JANELA DE ATAQUE!':armorRemaining?'MIRE NAS PLACAS DE ARMADURA DESTACADAS!':'MIRE NO NÚCLEO VERMELHO!';
      return;
    }
  }
  if (best && bestZone) {
    if(best.hp>1){const now=performance.now()/1000;if(best.archetype==='swarm'&&now-best.lastHitTime>.78)best.hp=3;best.hp--;best.lastHitTime=now;message.textContent=best.archetype==='swarm'?`SWARM — ACERTE EM SEQUÊNCIA! ${best.hp} IMPACTOS RESTANTES`:`BLINDAGEM DANIFICADA — ${best.hp} IMPACTOS RESTANTES`;updateHud();return;}
    best.alive = false; best.deathTime = 0; best.headshot = bestZone === 'head';
    const fallSide = Math.random() < 0.5 ? -1 : 1;
    best.deathVelocity = new pc.Vec3((Math.random() - 0.5) * 1.25, 1.25 + Math.random() * 0.75, -0.35 - Math.random() * 0.45);
    best.deathAngularVelocity = new pc.Vec3(-28 + Math.random() * 56, (Math.random() - 0.5) * 55, fallSide * (best.headshot ? 245 : 185));
    best.jointPose = best.joints.map((_, i) => {
      const segment = i % 4;
      const side = i < 4 ? -1 : 1;
      const basePose = segment === 0 ? -42 : segment === 1 ? -62 : segment === 2 ? 24 : 58;
      return basePose + (Math.random() - 0.5) * 26 + (segment === 0 || segment === 2 ? side * 12 : 0);
    });
    best.jointVelocity = best.joints.map(() => (Math.random() - 0.5) * 35);
    const base = best.elite ? 200 : 100;
    const elapsed = Math.max(0, performance.now() / 1000 - best.spawnTime);
    const reflexBonus = Math.round(200 * Math.max(0, 1 - elapsed / 5));
    const precisionBonus = Math.round(150 * Math.max(0, 1 - bestError / 0.035));
    const reward = calculateKillScore(base,best.headshot,reflexBonus,precisionBonus,scoreMultiplier);
    score += reward; eliminated++;recordEnemyElimination(best.headshot);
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
function completeMedicRescue() {
  if (medicRewardProcessed) return; medicRewardProcessed = true;
  const medic = targets.find(t => t.civilian && t.group === 1);
  if (!medic || !medic.alive || !medic.civilianExited) { message.textContent='MÉDICO NÃO SOBREVIVEU — KIT DE CURA PERDIDO'; return; }
  rescuedCivilians.add(medic); const before=lives; lives=Math.min(5,lives+1); const gained=lives-before;
  awardAchievement('medic_rescue');
  if(!gained) score+=250;
  const pack=new pc.Entity('Medic delivered healthpack'); pack.addComponent('render',{type:'box',material:medicWhite});
  pack.setPosition(medic.entity.getPosition().clone().add(new pc.Vec3(0.25,0.75,0))); pack.setLocalScale(0.32,0.22,0.24); app.root.addChild(pack);
  const cross=new pc.Entity('Healthpack red cross'); cross.addComponent('render',{type:'box',material:medicRed}); cross.setLocalScale(0.06,0.2,0.26); pack.addChild(cross);
  const bar=new pc.Entity('Healthpack cross bar'); bar.addComponent('render',{type:'box',material:medicRed}); bar.setLocalScale(0.2,0.06,0.26); pack.addChild(bar);
  combatEffects.push({entity:pack,life:1.8});
  message.textContent=gained?'MÉDICO RESGATADO! HEALTHPACK RECEBIDO · +1 VIDA':'MÉDICO RESGATADO! VIDA CHEIA · +250 PONTOS'; updateHud();
}
function damageDestructibleProp(prop: DestructibleProp) {
  if (!prop.entity.enabled) return;
  prop.health--;
  if (prop.health > 0) {
    message.textContent = 'CONTÊINER DANIFICADO — MAIS UM DISPARO!';
    return;
  }
  const dropPosition = prop.position.clone();
  prop.entity.enabled = false;
  prop.entity.destroy();
  const points = 100 + Math.floor(Math.random() * 201);
  const foundCoins = 1 + Math.floor(Math.random() * 3);
  score += points;
  coins += foundCoins;
  const foundHealth = Math.random() < 0.24 && lives < 5;
  if (foundHealth) lives = Math.min(5, lives + 1);
  const token = new pc.Entity(foundHealth ? 'Hidden medical supply' : 'Hidden coin cache');
  token.addComponent('render', { type: foundHealth ? 'box' : 'cylinder', material: foundHealth ? medicWhite : propAccent });
  token.setPosition(dropPosition.x, dropPosition.y + 0.55, dropPosition.z);
  token.setLocalScale(foundHealth ? new pc.Vec3(0.24, 0.18, 0.16) : new pc.Vec3(0.16, 0.045, 0.16));
  app.root.addChild(token);
  if (foundHealth) {
    const cross = new pc.Entity('Medical cross on hidden supply');
    cross.addComponent('render', { type: 'box', material: medicRed });
    cross.setLocalScale(0.055, 0.16, 0.18);
    cross.setLocalPosition(0, 0, 0.1);
    token.addChild(cross);
    const crossBar = new pc.Entity('Medical cross bar');
    crossBar.addComponent('render', { type: 'box', material: medicRed });
    crossBar.setLocalScale(0.15, 0.055, 0.18);
    crossBar.setLocalPosition(0, 0, 0.1);
    token.addChild(crossBar);
  }
  combatEffects.push({ entity: token, life: 1.1 });
  message.textContent = foundHealth
    ? `EASTER EGG: CURA +1 VIDA · +${points} PONTOS · +${foundCoins} MOEDAS`
    : `SUPRIMENTOS OCULTOS: +${points} PONTOS · +${foundCoins} MOEDAS`;
  updateHud();
}
canvas.addEventListener('mousedown', (event) => {
  if (event.button !== 0) return;
  if (active && document.pointerLockElement !== canvas) canvas.requestPointerLock?.();
  // Do not consume the first click after leaving cover just to reacquire pointer lock.
  shoot();
});
document.addEventListener('mousemove', (event) => {
  if (!active || document.pointerLockElement !== canvas) return;
  yaw -= event.movementX * sensitivity;
  pitch = pc.math.clamp(pitch - event.movementY * sensitivity, -maxPitch, maxPitch);
  camera.setEulerAngles(pitch, yaw, 0);
  const aimX=pc.math.clamp(-yaw*1.35,-30,30),aimY=pc.math.clamp(pitch*1.05,-18,18);
  pistolSkinArt.style.setProperty('--aim-x',aimX+'px');pistolSkinArt.style.setProperty('--aim-y',aimY+'px');
});
window.addEventListener('keydown', (event) => {
  if(buffSelectionOpen){
    const moves:Record<string,number>={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1,ArrowUp:-2,KeyW:-2,ArrowDown:2,KeyS:2};
    if(event.code in moves){event.preventDefault();selectBuffFocus(buffFocusIndex+moves[event.code]);return;}
    if(event.code==='Enter'||event.code==='NumpadEnter'){event.preventDefault();confirmBuffSelection();return;}
    return;
  }
  if (event.code === 'Space') {
    event.preventDefault();
    if (coverMode === 'hold') beginCoverHold('keyboard'); else if (!event.repeat) toggleCover();
  }
  if (event.code === 'KeyR') reload();
  if(event.code==='KeyQ'&&!event.repeat&&active&&!bossBriefingOpen){event.preventDefault();cycleElementalAmmo();}
  
});
window.addEventListener('keyup', (event) => {
  if (event.code === 'Space' && coverMode === 'hold') { event.preventDefault(); endCoverHold('keyboard'); }
});
window.addEventListener('blur', () => endCoverHold());
coverButton.addEventListener('click', () => { if (coverMode === 'toggle') toggleCover(); });
coverButton.addEventListener('pointerdown', (event) => {
  if (coverMode !== 'hold') return;
  event.preventDefault();
  beginCoverHold('pointer');
});
window.addEventListener('pointerup', () => endCoverHold('pointer'));
window.addEventListener('pointercancel', () => endCoverHold('pointer'));
reloadButton.addEventListener('click', () => { if (!bossBriefingOpen) reload(); });
acceptBossBriefing.addEventListener('click', () => {
  if (!bossBriefingOpen) return;
  bossBriefingOpen = false;
  bossBriefing.style.display = 'none';
  startBoss();
  canvas.focus();
  canvas.requestPointerLock?.();
});
vrButton.addEventListener('click', () => { vrNotice.textContent = 'VR selecionado: suporte WebXR e controles ainda estão em desenvolvimento. Por enquanto, inicie pelo modo Mouse / Teclado.'; });
runMenuButton.addEventListener('click',()=>{sessionStorage.removeItem('deadzoneAutoNextStage');window.location.reload();});
 runAgainButton.addEventListener('click',()=>{sessionStorage.removeItem('deadzoneAutoNextStage');window.location.reload();});
runShopButton.addEventListener('click',()=>{runEndPanel.style.display='none';openShop();});
nextStageButton.addEventListener('click',beginNextStage);
stageMenuButton.addEventListener('click',async()=>{sessionStorage.removeItem('deadzoneAutoNextStage');const next=nextStageNumber(Number(localStorage.getItem('deadzoneStage')||'1'));localStorage.setItem('deadzoneStage',String(next));firstBossStage=next;localStorage.setItem('deadzoneFirstBossStage',String(next));if(cloudSignedIn){try{await saveCloudProgress(localProgressSnapshot());}catch{}}window.location.reload();});
bossFirstChoice.addEventListener('change',()=>setFirstBossChoice(bossFirstChoice.value));
confirmBossChoice.addEventListener('click',()=>{setFirstBossChoice(bossFirstChoice.value);message.textContent='PRIMEIRO CHEFÃO DEFINIDO: '+(firstBossChoice==='cerberus'?'CERBERUS':'TITAN-01');});
achievementButton.addEventListener('click',()=>{renderAchievements();achievementPanel.style.display='grid';});
closeAchievements.addEventListener('click',()=>{achievementPanel.style.display='none';});
achievementPanel.addEventListener('click',event=>{if(event.target===achievementPanel)achievementPanel.style.display='none';});
renderAchievements();updateBossChoiceUI();
startButton.addEventListener('click', () => { buffPanel.style.display='none';buffSelectionOpen=false;bossBriefing.style.display='none';bossWarningOverlay.style.display='none';runEndPanel.style.display='none';stagePanel.style.display='none';applyRandomEnvironment();runFinished=false;developerTestMode=false;developerBossOverride=null;runBuffs.clear();reloadSpeedMultiplier=1;scoreMultiplier=1;bossDamage=1;lives=3;score=0;eliminated=0;ammo=12;bonusRunGold=0;sniperAmmo=0;shotgunAmmo=0;setRunWeapon('pistol');refillElementalAmmo();void startProceduralMusic();active=false;inCover=false;coverHeld=false;deploymentActive=true;deploymentTime=0;deploymentOverlay.style.display='grid';deploymentProgress.style.width='0%';camera.setPosition(-1.45,2.25,10.1);camera.setEulerAngles(pitch-3.2,yaw+8,0);camera.camera!.fov=78;const now=performance.now()/1000;targets.filter(t=>t.group===0&&!t.civilian).forEach(t=>t.spawnTime=now);intro.style.display='none';canvas.focus();canvas.requestPointerLock?.(); });
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== canvas) return; });
window.addEventListener('resize', () => app.resizeCanvas());
if(sessionStorage.getItem('deadzoneAutoNextStage')==='1'){
 sessionStorage.removeItem('deadzoneAutoNextStage');
 queueMicrotask(()=>startButton.click());
}

// Test-only controls are exposed in Vite development mode for deterministic browser lifecycle tests.
if (import.meta.env.DEV && (location.hostname === '127.0.0.1' || location.hostname === 'localhost')) {
  const devPanel=document.createElement('div');devPanel.id='developerBossPanel';devPanel.style.cssText='margin-top:12px;padding:10px;border:1px dashed #ff9b62;background:#21150f;color:#ffe2cf;text-align:left';
  devPanel.innerHTML='<strong style="display:block;font-size:10px;letter-spacing:2px;margin-bottom:8px">DEV ONLY // BOSS TEST ARENA</strong><button type="button" data-boss="cerberus">TESTAR CERBERUS DIRETO</button><button type="button" data-boss="titan">TESTAR TITAN-01 DIRETO</button><button type="button" data-boss="hydra">TESTAR HYDRA DIRETO</button><small style="display:block;margin-top:6px;font-size:9px">Disponível somente no servidor local de desenvolvimento. Não incluído no build público.</small>';
  document.querySelector('#panel')?.appendChild(devPanel);
  devPanel.querySelectorAll<HTMLButtonElement>('button[data-boss]').forEach(button=>button.addEventListener('click',()=>{
    const kind=button.dataset.boss as BossId;buffPanel.style.display='none';buffSelectionOpen=false;developerTestMode=true;developerBossOverride=kind;bossBriefingShown=false;bossBriefingOpen=false;bossActive=false;deploymentActive=false;deploymentOverlay.style.display='none';targets.forEach(t=>{t.alive=false;t.entity.enabled=false;});active=true;inCover=false;coverHeld=false;coverHoldSource=null;camera.setPosition(0,1.65,5.8);camera.setEulerAngles(pitch,yaw,0);intro.style.display='none';applyRandomEnvironment();void startProceduralMusic();void showBossBriefing();
  }));
}
if (import.meta.env.DEV && (location.hostname === '127.0.0.1' || location.hostname === 'localhost')) {
  (window as Window & { __DEADZONE_TEST__?: { forceRunEnd: () => void; forceCerberusEncounter: () => void; forceBossEncounter: (kind:BossId) => void; completeBossForTest: (kind:BossId) => void; damageCerberusHead: (index:number) => void; damageHydraHead: (index:number) => void; grantElementAmmo: (element:ElementAmmo) => void } }).__DEADZONE_TEST__ = {
    forceRunEnd: () => showRunEnd(),
    forceBossEncounter: (kind:BossId) => { buffPanel.style.display='none';buffSelectionOpen=false;developerTestMode=true;developerBossOverride=kind;bossBriefingShown=false;bossBriefingOpen=false;bossActive=false;boss.enabled=false;deploymentActive=false;deploymentOverlay.style.display='none';targets.forEach(t=>{t.alive=false;t.entity.enabled=false;});active=true;camera.setPosition(0,1.65,5.8);camera.setEulerAngles(pitch,yaw,0);void showBossBriefing(); },
    completeBossForTest: (kind:BossId) => { developerTestMode=false;registerBossDefeat(kind); },
    forceCerberusEncounter: () => { buffPanel.style.display='none';buffSelectionOpen=false;developerTestMode=true;developerBossOverride='cerberus';currentBossKind='cerberus';bossBriefingShown=false;bossBriefingOpen=false;bossActive=false;boss.enabled=false;deploymentActive=false;deploymentOverlay.style.display='none';targets.forEach(t=>{t.alive=false;t.entity.enabled=false;});active=true;camera.setPosition(0,1.65,5.8);camera.setEulerAngles(pitch,yaw,0);void showBossBriefing(); },
    grantElementAmmo: (element:ElementAmmo) => { if(!bossProgress.ammoUnlocked.includes(element))bossProgress.ammoUnlocked.push(element);elementalAmmo[element]=4;selectedElementAmmo=element;updateHud(); },
    damageHydraHead: (index:number) => { const head=hydraHeadGroups[index];if(!head||!head.root.enabled)return;bossPhase='vulnerable';const origin=camera.getPosition().clone(),direction=head.mouth.getPosition().clone().sub(origin).normalize();applyBossShot(origin,direction,1); },
    damageCerberusHead: (index:number) => {
      const head=cerberusHeadGroups[index];if(!head||!head.root.enabled)return;
      bossPhase='vulnerable';const origin=camera.getPosition().clone(),direction=head.mouth.getPosition().clone().sub(origin).normalize();
      applyBossShot(origin,direction,1);
    },
  };
}

// Articulated death animation: connected limbs swing and settle in a stylized ragdoll fall.
app.on('update', (dt: number) => {
  // Avoid large physics/animation jumps after a tab is suspended or a frame stalls.
  dt = clampFrameDelta(dt);
  updateProceduralMusic(dt);
  animateFirstPersonRig(dt);
  if(deploymentActive){
    deploymentTime=Math.min(deploymentDuration,deploymentTime+dt);
    const p=deploymentTime/deploymentDuration,ease=p*p*(3-2*p);
    camera.setPosition(-1.45*(1-ease),1.65+.6*(1-ease),5.8+4.3*(1-ease));
    camera.setEulerAngles(pitch-3.2*(1-ease),yaw+8*(1-ease),Math.sin(p*Math.PI)*2.2);
    camera.camera!.fov=78-10*ease;deploymentProgress.style.width=(p*100).toFixed(1)+'%';
    if(deploymentTime>=deploymentDuration){deploymentActive=false;deploymentOverlay.style.display='none';camera.setPosition(0,1.65,5.8);camera.setEulerAngles(pitch,yaw,0);camera.camera!.fov=68;active=true;message.textContent='POSIÇÃO DE COMBATE ALCANÇADA — ELIMINE AS AMEAÇAS';}
  }
  for(const j of hiddenJewels){if(j.collected)continue;j.phase+=dt;const visible=Math.sin(j.phase*2.2)>-.25;j.entity.enabled=visible;j.glow.enabled=visible;j.entity.setEulerAngles(0,j.phase*85,0);}
  if (active && bossActive && boss.enabled) {
    bossClock += dt;
    if(currentBossKind==='cerberus'||currentBossKind==='hydra'){
      const activeHeads=currentBossKind==='hydra'?hydraHeadGroups:cerberusHeadGroups;
      const activeModel=currentBossKind==='hydra'?hydraModel:cerberusModel;
      const activeBody=currentBossKind==='hydra'?hydraBody:cerberusBody;
      const headSpacing=currentBossKind==='hydra'?.48:.72;
      if(cerberusEntering){cerberusEnterTime+=dt;const enter=Math.min(1,cerberusEnterTime/1.15),ease=enter*enter*(3-2*enter);boss.setPosition(0,-1.35*(1-ease),-16);activeHeads.forEach((h,i)=>{if(h.root.enabled)h.root.setLocalEulerAngles(-12+Math.sin(cerberusEnterTime*9+i)*8,0,(i-1)*5);});if(cerberusEnterTime>=1.15){cerberusEntering=false;boss.setPosition(0,0,-16);activeHeads.forEach(h=>h.root.setLocalEulerAngles(0,0,0));message.textContent=currentBossKind==='hydra'?'HYDRA EMERGIU — CINCO CABEÇAS, CINCO PADRÕES DE ATAQUE!':'CERBERUS EMERGIU — TRÊS CABEÇAS, TRÊS PADRÕES DE ATAQUE!';}}
      else if(currentBossKind==='cerberus'&&cerberusTransforming){
        cerberusTransformTime+=dt;
        const t=Math.min(1,cerberusTransformTime/1.55),pulse=1+Math.sin(cerberusTransformTime*28)*.035;
        activeModel.setLocalScale(.9+t*.1*pulse,.9+t*.1*pulse,.9+t*.1*pulse);
        activeBody.setLocalEulerAngles(90,Math.sin(cerberusTransformTime*18)*12,0);
        activeHeads.forEach((h,i)=>{if(h.root.enabled)h.root.setLocalEulerAngles(-18-t*22+Math.sin(cerberusTransformTime*16+i)*8,(i-1)*8,0);});
        if(cerberusTransformTime>=1.55){cerberusTransforming=false;activeModel.setLocalScale(1,1,1);activeBody.setLocalEulerAngles(90,0,0);bossPhase='idle';bossPhaseTime=0;message.textContent='FÚRIA ATIVA — ACERTE AS MANDÍBULAS QUANDO AS CABEÇAS ATACAREM!';}
      }else{
        bossPhaseTime+=dt;
        const liveHeads=activeHeads.filter(h=>h.root.enabled);
        if(bossPhase==='idle'&&bossPhaseTime>=.95){
          cerberusAttackHead=cerberusAttackCount%activeHeads.length;
          if(!activeHeads[cerberusAttackHead].root.enabled)cerberusAttackHead=liveHeads[cerberusAttackCount%liveHeads.length]?.index??0;
          bossPhase='windup';bossPhaseTime=0;
          const attackName=currentBossKind==='hydra'?['RAJADA DE ESPINHOS','SEIVA CORROSIVA','GOLPE DE RAIZ','ESPOROS TÓXICOS','MORDIDA DUPLA'][cerberusAttackHead]:(cerberusAttackHead===0?'BAFO INCENDIÁRIO':cerberusAttackHead===1?'URRO DE CHOQUE':'JATO DE ÁCIDO');
          message.textContent=(currentBossKind==='hydra'?'HYDRA PREPARA ':'CERBERUS PREPARA ')+attackName+' — ENTRE EM COVER!';showCerberusAttackMarker(activeHeads[cerberusAttackHead].root);
        }else if(bossPhase==='windup'){
          const head=activeHeads[cerberusAttackHead];
          if(head?.root.enabled){head.root.setLocalEulerAngles(-42*Math.min(1,bossPhaseTime/.82),0,0);head.mouth.setLocalScale(.28,.16,.12);}
          showCerberusAttackMarker(head.root);
          if(bossPhaseTime>=.82){bossPhase='charge';bossPhaseTime=0;clearBossAttackMarker();message.textContent=currentBossKind==='hydra'?'HYDRA ATACA! COVER!':'CERBERUS ATACA! COVER!';}
        }else if(bossPhase==='charge'){
          const head=activeHeads[cerberusAttackHead];
          if(head?.root.enabled)head.root.setLocalPosition((cerberusAttackHead-(activeHeads.length-1)/2)*headSpacing,2.28+Math.sin(bossPhaseTime*25)*.08,1.02);
          if(bossPhaseTime>=.34){
            const headPos=head?.root.getPosition()??boss.getPosition();
            spawnTracer(headPos,camera.getPosition().clone(),(currentBossKind==='hydra'?hydraBreathMat:cerberusBreathMats[cerberusAttackHead]),.075,.16);
            if(!inCover){lives=Math.max(0,lives-1);message.textContent=currentBossKind==='hydra'?'ATAQUE DA HYDRA ATINGIU VOCÊ! -1 VIDA':'ATAQUE DO CERBERUS ATINGIU VOCÊ! -1 VIDA';if(lives<=0)showRunEnd();updateHud();}
            else message.textContent=currentBossKind==='hydra'?'ATAQUE DA HYDRA BLOQUEADO PELA COBERTURA!':'ATAQUE DO CERBERUS BLOQUEADO PELA COBERTURA!';
            clearBossAttackMarker();bossPhase='recovery';bossPhaseTime=0;cerberusAttackCount++;
          }
        }else if(bossPhase==='recovery'){
          const head=activeHeads[cerberusAttackHead];
          if(head?.root.enabled){head.root.setLocalEulerAngles(0,0,0);head.root.setLocalPosition((cerberusAttackHead-(activeHeads.length-1)/2)*headSpacing,2.28,.62);head.mouth.setLocalScale(.28,.075,.08);}
          clearBossAttackMarker();if(bossPhaseTime>=.62){bossPhase='vulnerable';bossPhaseTime=0;const exposed=activeHeads[cerberusAttackHead];if(exposed?.root.enabled){exposed.root.setLocalEulerAngles(-14,0,0);exposed.mouth.setLocalScale(.28,.16,.12);}message.textContent=currentBossKind==='hydra'?'GARGANTA EXPOSTA — ATIRE NA CABEÇA MARCADA!':cerberusForm===1?'MANDÍBULA EXPOSTA — ATAQUE UMA DAS CABEÇAS!':'DUAS CABEÇAS EM FÚRIA — APROVEITE A ABERTURA!';}
        }else if(bossPhase==='vulnerable'&&bossPhaseTime>=1.35){clearBossAttackMarker();const exposed=activeHeads[cerberusAttackHead];if(exposed?.root.enabled){exposed.root.setLocalEulerAngles(0,0,0);exposed.mouth.setLocalScale(.28,.075,.08);}
          bossPhase='idle';bossPhaseTime=0;activeHeads.forEach(h=>{if(h.root.enabled)h.root.setLocalPosition((h.index-(activeHeads.length-1)/2)*headSpacing,2.28,.62);});
          message.textContent=currentBossKind==='hydra'?'HYDRA PREPARA A PRÓXIMA INVESTIDA...':'CERBERUS PREPARA O PRÓXIMO ATAQUE...';
        }
      }
    }else{
      bossPhaseTime += dt;
    const bossPos = boss.getPosition();
    if (bossPhase === 'idle' && bossPhaseTime >= 1.15) {
      bossPhase = 'windup'; bossPhaseTime = 0; bossAttackPhase++;
      bossChargeFrom = bossPos.clone();
      bossChargeTo = new pc.Vec3(bossPos.x > 0 ? -2.45 : 2.45, 0, -13.2);
      message.textContent = bossAttackPhase % 2 ? 'TITAN-01 ARMA O BRAÇO — PREPARE-SE PARA A INVESTIDA!' : 'TITAN-01 CARREGANDO O PROPULSOR — ENTRE EM COVER!';
    } else if (bossPhase === 'windup') {
      const wind = Math.min(1, bossPhaseTime / 0.9);
      boss.setPosition(bossChargeFrom);
      boss.setEulerAngles(-12 - wind * 12, Math.sin(bossClock * 5) * 5, (bossChargeTo.x > bossChargeFrom.x ? -1 : 1) * 8 * wind);
      bossArms[0].setLocalEulerAngles(-35 - wind * 55, 0, -25);
      bossArms[1].setLocalEulerAngles(-35 - wind * 55, 0, 25);
      bossLegs.forEach((leg, i) => leg.setLocalEulerAngles(i === 0 ? -12 : 12, 0, 0));
      if (bossPhaseTime >= 0.9) { bossPhase = 'charge'; bossPhaseTime = 0; message.textContent = 'INVESTIDA DO TITAN-01 — COVER!'; }
    } else if (bossPhase === 'charge') {
      const p = Math.min(1, bossPhaseTime / 0.48);
      const eased = p * p * (3 - 2 * p);
      boss.setPosition(new pc.Vec3().lerp(bossChargeFrom, bossChargeTo, eased));
      boss.setEulerAngles(18 * (1 - p), 0, (bossChargeTo.x > bossChargeFrom.x ? -1 : 1) * 14 * (1 - p));
      bossArms.forEach(a => a.setLocalEulerAngles(25 * (1 - p), 0, 0));
      if (p >= 1) {
        if (!inCover) {
          lives--;
          message.textContent = 'IMPACTO DA INVESTIDA — VOCÊ PERDEU UMA VIDA!';
          if (lives <= 0) { lives = 0; message.textContent = 'VOCÊ FOI ELIMINADO — PONTUAÇÃO: ' + score; showRunEnd(); }
          updateHud();
        } else message.textContent = 'INVESTIDA BLOQUEADA PELA BARRICADA!';
        bossPhase = 'recovery'; bossPhaseTime = 0;
      }
    } else if (bossPhase === 'recovery') {
      const settle = Math.min(1, bossPhaseTime / 0.55);
      boss.setEulerAngles(18 * (1 - settle), 0, 0);
      bossArms.forEach(a => a.setLocalEulerAngles(0, 0, 0));
      bossLegs.forEach(l => l.setLocalEulerAngles(0, 0, 0));
      if (bossPhaseTime >= 0.55) {
        bossPhase = 'vulnerable'; bossPhaseTime = 0;
        const armorRemaining=bossArmorPlates.some(p=>p.hp>0);
        bossCoreShield.enabled = armorRemaining; bossCoreGlow.enabled = !armorRemaining;
        message.textContent = armorRemaining?'JANELA DE ATAQUE! DESTRUA AS PLACAS DE ARMADURA!':'TITAN-01 EXPOSTO! ATAQUE O NÚCLEO VERMELHO!';
      }
    } else if (bossPhase === 'vulnerable') {
      const pulse = 1 + Math.sin(bossClock * 13) * 0.12;
      bossCoreGlow.setLocalScale(0.48 * pulse, 0.48 * pulse, 0.25);
      boss.setEulerAngles(0, Math.sin(bossClock * 2) * 8, 0);
      if (bossPhaseTime >= 2.15) {
        bossPhase = 'idle'; bossPhaseTime = 0;
        bossCoreGlow.enabled = false; bossCoreShield.enabled = true;
        boss.setEulerAngles(0, 0, 0);
        message.textContent = 'NÚCLEO PROTEGIDO — AGUARDE A PRÓXIMA ABERTURA!';
      }
    }
    }
  }
  for (let i=thrownProjectiles.length-1;i>=0;i--) { const p=thrownProjectiles[i]; p.progress=Math.min(1,p.progress+dt/p.duration); const t=p.progress,e=t*t*(3-2*t); const pos=new pc.Vec3().lerp(p.start,p.end,e); pos.y+=Math.sin(t*Math.PI)*(p.kind==='knife'?0.32:0.55); p.entity.setPosition(pos); p.entity.lookAt(p.end); if(t>=1){p.entity.destroy();thrownProjectiles.splice(i,1);if(!inCover){lives=Math.max(0,lives-1);message.textContent=p.kind==='knife'?'FACA ATINGIU VOCÊ! -1 VIDA':'MÍSSIL ATINGIU VOCÊ! -1 VIDA';if(lives<=0){message.textContent='VOCÊ FOI ELIMINADO — PONTUAÇÃO: '+score;showRunEnd();}updateHud();}else message.textContent='PROJÉTIL BLOQUEADO PELA COBERTURA!';} }
  for (let i = combatEffects.length - 1; i >= 0; i--) {
    const effect = combatEffects[i];
    effect.life -= dt;
    if (effect.life <= 0) {
      effect.entity.destroy();
      combatEffects.splice(i, 1);
    }
  }
  if (active && railMoving) {
    railProgress = Math.min(1, railProgress + dt / railDuration);
    const eased = railProgress * railProgress * (3 - 2 * railProgress);
    const wave=Math.sin(eased*Math.PI);
    const hop=Math.sin(eased*Math.PI*3)*Math.sin(eased*Math.PI)*.38;
    const parkourRoll=Math.sin(eased*Math.PI*2.4)*5.2*wave;
    const landingPulse=Math.pow(Math.max(0,Math.sin(eased*Math.PI*3)),8)*2.2;
    camera.setPosition(railFromX+(railToX-railFromX)*eased+Math.sin(eased*Math.PI)*railCurveX,(inCover?1.08:1.65)+wave*railCurveY+Math.max(0,hop)+landingPulse*.025,railFromZ+(railToZ-railFromZ)*eased);
    camera.setEulerAngles(pitch+wave*railPitch+Math.sin(eased*Math.PI*3)*1.8*wave,yaw+Math.sin(eased*Math.PI*2)*1.2*wave,parkourRoll);
    camera.camera!.fov=68+wave*5+landingPulse;
    if (railProgress >= 1) {
      railMoving = false;
      railCurveX=0; railCurveY=0; railPitch=0;
      inCover=false;coverHeld=false;coverHoldSource=null;yaw=0;pitch=.8;
      camera.setPosition(railToX,1.65,railToZ);camera.setEulerAngles(pitch,yaw,0);camera.camera!.fov=68;
      pistolSkinArt.style.setProperty('--aim-x','0px');pistolSkinArt.style.setProperty('--aim-y','0px');updateCosmeticHud();
      currentGroup = 1;
      if (longRouteRewardPending) { score += 500; longRouteRewardPending = false; message.textContent = 'ROTA LONGA CONCLUÍDA — BÔNUS DE EXPLORAÇÃO +500'; }
      const reinforcements = targets.filter(t => t.group === 1 && (t.routeAffinity==='both'||t.routeAffinity===selectedRoute));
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
      speakActionCallout();
      updateHud();
    }
  }
  if (active && !railMoving && !waitingForRoute && currentGroup === 0 && !runBuffs.has('segment0-picked') && targets.filter(t => t.group === 0 && !t.civilian).every(t => !t.alive)) {
    showBuffSelection(0,()=>{runBuffs.add('segment0-picked');waitingForRoute=true;routePlaques.forEach(p=>p.entity.enabled=true);message.textContent='ATIRE NA PLACA VERDE: ROTA CURTA | DOURADA: ROTA LONGA';});
  }
  if (active && !railMoving && currentGroup === 1 && !bossActive && !bossBriefingShown && !runBuffs.has('segment1-picked') &&
      targets.filter(t => t.civilian && t.group === 1).every(t => !t.alive || t.civilianExited) &&
      targets.filter(t => t.group === 1 && (t.routeAffinity==='both'||t.routeAffinity===selectedRoute) && !t.civilian).every(t => !t.alive)) {
    showBuffSelection(1,()=>{runBuffs.add('segment1-picked');completeMedicRescue();showBossBriefing();});
  }
  for (const target of targets) {
    // Watchdog: recover a living hostile that remains stationary for too long.
    if(active && target.alive && !target.civilian && target.group===currentGroup && target.entity.enabled &&
       !target.spawning && !railMoving && !waitingForRoute) {
      const position=target.entity.getPosition();
      const watch=threatWatchdog.get(target);
      if(!watch) threatWatchdog.set(target,{position:position.clone(),stationarySeconds:0});
      else {
        const moved=position.clone().sub(watch.position).length();
        if(moved>0.025){watch.position.copy(position);watch.stationarySeconds=0;}
        else watch.stationarySeconds+=dt;
        const ai=aiStates.get(target);
        if(isThreatStalled(watch.stationarySeconds) && ai && ai.phase!=='lock' && ai.phase!=='throw') {
          const recovered=new pc.Vec3(pc.math.clamp(position.x,-3.4,3.4),0,camera.getPosition().z-9.5);
          target.entity.setPosition(recovered);watch.position.copy(recovered);watch.stationarySeconds=0;
          ai.phase='advance';ai.timer=0;ai.attackCooldown=1.0;
          clearLockWarning(target);
          message.textContent='AMEAÇA SEM PROGRESSO — INIMIGO RECUPERADO PELO SISTEMA DE SEGURANÇA';
        }
      }
    }
    // Recover any live encounter enemy that became disabled without a spawn animation.
    if(active&&target.alive&&!target.civilian&&target.group===currentGroup&&!target.entity.enabled&&!target.spawning&&!railMoving&&!waitingForRoute){
      const p=target.entity.getPosition();target.entity.setPosition(pc.math.clamp(p.x,-3.4,3.4),0,camera.getPosition().z-9.5);target.entity.enabled=true;
      const ai=aiStates.get(target);if(ai){ai.phase='advance';ai.timer=0;}
      message.textContent='AMEAÇA RELOCALIZADA — CONTATO VISUAL RESTABELECIDO';
    }
    if (target.spawning && target.alive && currentGroup === 1 && !railMoving) {
      if (!target.entity.enabled) {
        target.spawnWait -= dt;
        if (target.spawnWait <= 0) {
          target.entity.enabled = true;
          target.spawnTime = performance.now() / 1000;
          target.spawnElapsed = 0;
          message.textContent = target.civilian ? 'PROTEJA O MÉDICO! ELE ENTREGARÁ UM HEALTHPACK SE SOBREVIVER AO SEGMENTO' : 'REFORÇOS INIMIGOS AVANÇANDO!';
        }
      } else {
        target.spawnElapsed += dt;
        const progress = pc.math.clamp(target.spawnElapsed / 0.85, 0, 1);
        const easedSpawn = progress * progress * (3 - 2 * progress);
        target.entity.setPosition(new pc.Vec3().lerp(target.spawnFrom, target.spawnTo, easedSpawn));
        if (progress >= 1) target.spawning = false;
      }
    }
    if (target.civilian && target.alive && target.entity.enabled && !target.spawning && active && !railMoving && !waitingForRoute && currentGroup===1) {
      target.civilianRunElapsed+=dt;
      const runX=-5.7+target.civilianRunElapsed*3.35;
      target.entity.setPosition(runX,0,-9.25);
      const phase=target.civilianRunElapsed*10.5;
      const panic=Math.sin(phase),bob=Math.abs(Math.sin(phase*2))*.035;
      target.entity.setLocalScale(1,.82,1);target.entity.setEulerAngles(0,0,-9+panic*1.8);
      target.torso.setLocalPosition(0,.88+bob,0);target.torso.setLocalEulerAngles(-13,0,0);
      target.headJoint.setLocalPosition(0,1.28+bob,0);target.headJoint.setLocalEulerAngles(8+panic*5,0,0);
      target.rightShoulder.setLocalPosition(.27,1.14,0);target.rightShoulder.setLocalEulerAngles(-62+panic*32,0,-24);
      target.rightElbow.setLocalEulerAngles(-68-panic*24,0,0);
      target.joints[0].setLocalPosition(-.27,1.14,0);target.joints[0].setLocalEulerAngles(-58-panic*34,0,22);
      target.joints[1].setLocalEulerAngles(-62+panic*26,0,0);
      target.joints[2].setLocalPosition(-.15,.64,0);target.joints[2].setLocalEulerAngles(-28+panic*42,0,0);
      target.joints[3].setLocalEulerAngles(38-panic*48,0,0);
      target.joints[6].setLocalPosition(.15,.64,0);target.joints[6].setLocalEulerAngles(-28-panic*42,0,0);
      target.joints[7].setLocalEulerAngles(38+panic*48,0,0);
      if(runX>5.8){target.entity.setLocalScale(1,1,1);target.civilianExited=true;target.entity.enabled=false;message.textContent='MÉDICO ATRAVESSOU A ÁREA — PROTEJA-O ATÉ O FIM DO SEGMENTO';}
    }
    if (target.alive && target.entity.enabled && !target.civilian && !target.spawning && active && !railMoving && !waitingForRoute) {
      const ai = aiStates.get(target);
      if (ai) {
        ai.timer += dt;
        const pos = target.entity.getPosition();
        // Layered procedural skeletal locomotion: alternating gait, knee lift, counter-swing and head stabilization.
        target.animationClock+=dt;
        const moving=ai.phase==='advance'||ai.phase==='retreat'||ai.phase==='reposition';
        target.locomotionBlend+=( (moving?1:0)-target.locomotionBlend)*Math.min(1,dt*7.5);
        const gait=Math.sin(target.animationClock*(target.elite?7.2:8.4)+target.entity.getPosition().x*.35);
        const stride=gait*27*target.locomotionBlend;
        const gaitAbs=Math.max(0,-stride);
        if(target.archetype!=='swarm'){
          target.torso.setLocalEulerAngles(4*target.locomotionBlend+Math.sin(target.animationClock*2.2)*1.1,0,Math.sin(target.animationClock*3.1)*1.4);
          target.headJoint.setLocalEulerAngles(-3*target.locomotionBlend+Math.sin(target.animationClock*2.8)*1.8,Math.sin(target.animationClock*1.7)*2,0);
          target.joints[0].setLocalEulerAngles(-8-stride*.28,0,-7);
          target.joints[1].setLocalEulerAngles(-12+gaitAbs*.18,0,0);
          target.joints[2].setLocalEulerAngles(stride,0,0);
          target.joints[3].setLocalEulerAngles(gaitAbs*.72,0,0);
          if(!['aim','lock','suppression','fire','throw'].includes(ai.phase)){
            target.joints[4].setLocalEulerAngles(-8+stride*.24,0,7);
            target.joints[5].setLocalEulerAngles(-10+gaitAbs*.16,0,0);
          }
          target.joints[6].setLocalEulerAngles(-stride,0,0);
          target.joints[7].setLocalEulerAngles(Math.max(0,stride)*.72,0,0);
          if(ai.phase==='aim'||ai.phase==='lock'||ai.phase==='suppression'||ai.phase==='fire'){
            const aimBlend=Math.min(1,ai.timer*3.2);
            target.torso.setLocalEulerAngles(7+aimBlend*3,0,0);
            target.headJoint.setLocalEulerAngles(-5,0,0);
          }
        }
        if (target.archetype === 'swarm') {
          // Parasites crawl deliberately toward the player, then telegraph a close-range bite.
          const distance = camera.getPosition().z - pos.z;
          const crawl = Math.sin(ai.timer * 9 + pos.x) * 0.045;
          target.entity.setEulerAngles(0, Math.sin(ai.timer * 5 + pos.x) * 13, Math.sin(ai.timer * 8) * 5);
          target.torso.setLocalEulerAngles(18 + Math.sin(ai.timer * 11) * 5, 0, 0);
          target.headJoint.setLocalEulerAngles(-8 + Math.sin(ai.timer * 13) * 7, 0, 0);
          if (ai.phase === 'advance') {
            target.entity.setPosition(pos.x + (Math.sin(ai.timer * 2.4 + pos.z) * 0.12 + crawl) * dt, 0,
              pos.z + Math.min(dt * 0.78, Math.max(0, distance - 3.65)));
            target.joints[2].setLocalEulerAngles(-28 + Math.sin(ai.timer * 10) * 18, 0, 0);
            target.joints[6].setLocalEulerAngles(28 - Math.sin(ai.timer * 10) * 18, 0, 0);
            if (distance <= 4.2 && ai.timer >= ai.attackCooldown) {
              ai.phase = 'lock'; ai.timer = 0;
              showLockWarning(target);
              const warning = lockWarnings.get(target);
              if (warning) warning.classList.add('melee-warning');
              updateLockWarning(target);
              message.textContent = 'PARASITA PREPARANDO O BOTE — USE COVER OU ELIMINE-O!';
            }
          } else if (ai.phase === 'lock') {
            updateLockWarning(target);
            target.entity.setPosition(pos.x, 0, pos.z);
            target.torso.setLocalEulerAngles(35 + Math.sin(ai.timer * 18) * 4, 0, 0);
            target.headJoint.setLocalEulerAngles(-28, 0, 0);
            if (ai.timer >= 0.92) {
              clearLockWarning(target);
              ai.phase = 'throw'; ai.timer = 0;
              ai.origin = target.entity.getPosition().clone();
              ai.destination = new pc.Vec3(
                pc.math.clamp(camera.getPosition().x, -3.4, 3.4), 0,
                camera.getPosition().z - 0.92
              );
              message.textContent = 'BOTE DO PARASITA!';
            }
          } else if (ai.phase === 'throw') {
            // A readable forward leap: rise into the player's sightline instead of sliding along the floor.
            const p = Math.min(1, ai.timer / 0.52);
            const eased = p * p * (3 - 2 * p);
            const leapHeight = Math.sin(p * Math.PI) * 1.12;
            const leapPosition = new pc.Vec3().lerp(ai.origin, ai.destination, eased);
            leapPosition.y = leapHeight;
            target.entity.setPosition(leapPosition);
            target.entity.setEulerAngles(-38 * Math.sin(p * Math.PI), Math.sin(p * 9) * 16, Math.sin(p * Math.PI) * 9);
            const leapScale = 0.48 + Math.sin(p * Math.PI) * 0.12;
            target.entity.setLocalScale(leapScale, leapScale, leapScale);
            target.torso.setLocalEulerAngles(42 + Math.sin(p * Math.PI) * 24, 0, 0);
            target.headJoint.setLocalEulerAngles(-32 - Math.sin(p * Math.PI) * 12, 0, 0);
            if (p >= 1) {
              target.entity.setLocalScale(.48,.48,.48);
              if (!inCover) {
                lives = Math.max(0, lives - 1);
                appElement.classList.remove('melee-hit');
                void appElement.offsetWidth;
                appElement.classList.add('melee-hit');
                window.setTimeout(() => appElement.classList.remove('melee-hit'), 380);
                message.textContent = 'MORDIDA DO PARASITA — VOCÊ PERDEU UMA VIDA!';
                if (lives <= 0) { message.textContent = 'VOCÊ FOI ELIMINADO — PONTUAÇÃO: ' + score; showRunEnd(); }
                updateHud();
              } else {
                message.textContent = 'BOTE DO PARASITA BLOQUEADO PELA COBERTURA!';
              }
              ai.phase = 'fire'; ai.timer = 0;
            }
          } else if (ai.phase === 'fire' && ai.timer > 0.58) {
            ai.phase = 'retreat'; ai.timer = 0;
            ai.origin = target.entity.getPosition().clone();
            ai.destination = new pc.Vec3(ai.origin.x, 0, camera.getPosition().z - 4.55);
          } else if (ai.phase === 'retreat') {
            const p = Math.min(1, ai.timer / 0.68);
            target.entity.setPosition(new pc.Vec3().lerp(ai.origin, ai.destination, p));
            target.entity.setEulerAngles(0, 0, 0);
            if (p >= 1) { ai.phase = 'advance'; ai.timer = 0; ai.attackCooldown = 1.5 + Math.random() * 1.3; }
          }
        } else if (ai.phase === 'advance') {
          const goal = new pc.Vec3(pc.math.clamp(pos.x * 0.45, -2.4, 2.4), 0, pos.z + 0.75);
          target.entity.setPosition(new pc.Vec3(pos.x + (goal.x - pos.x) * Math.min(1, dt * 1.5), 0, pos.z + Math.min(0.75, dt * 0.9)));
          if (ai.timer > 0.9) { ai.phase = 'aim'; ai.timer = 0; }
        } else if (ai.phase === 'aim') {
          target.rightShoulder.setLocalEulerAngles(-48, 0, 0);
          target.rightElbow.setLocalEulerAngles(-18 + Math.sin(ai.timer * 8) * 3, 0, 0);
          if (ai.timer > (target.elite ? 1.25 : 0.9)) {
            ai.timer = 0;
            target.rightElbow.setLocalEulerAngles(-12, 0, 0);
            if (Math.random() < (target.elite ? 0.28 : 0.13)) ai.phase = 'throw';
            else if (Math.random() < 0.46) {
              // Suppression fire: tracer passes close to the player, but cannot deal damage.
              ai.phase = 'suppression';
            } else {
              // A lethal shot is always preceded by a visible, shrinking lock-on marker.
              ai.phase = 'lock';
              showLockWarning(target);
              updateLockWarning(target);
            }
          }
        } else if (ai.phase === 'lock') {
          updateLockWarning(target);
          if (ai.timer >= (target.elite ? 1.45 : 1.2)) {
            clearLockWarning(target);
            const muzzle = target.weapon.getPosition().clone().add(new pc.Vec3(0, 0, 0.42));
            spawnMuzzleFlash(muzzle);
            playEnemyWeaponSound(target);
            spawnEnemyTracer(muzzle, camera.getPosition().clone().add(new pc.Vec3(0, -0.1, 0)), target.elite ? 0.018 : 0.012);
            if (!inCover) {
              lives--;
              message.textContent = target.elite ? 'DISPARO DE ELITE — VOCÊ FOI ATINGIDO!' : 'DISPARO INIMIGO — VOCÊ FOI ATINGIDO!';
              if (lives <= 0) {
                lives = 0; message.textContent = 'VOCÊ FOI ELIMINADO — PONTUAÇÃO: ' + score; showRunEnd();
              }
              updateHud();
            } else {
              message.textContent = 'DISPARO BLOQUEADO PELA COBERTURA!';
            }
            ai.phase = 'fire'; ai.timer = 0;
          }
        } else if (ai.phase === 'throw') {
          if (ai.timer >= 0.28) { spawnThrownProjectile(target, target.elite && Math.random()<0.68 ? 'missile' : 'knife'); ai.phase='fire'; ai.timer=0; }
        } else if (ai.phase === 'suppression') {
          if (ai.timer >= 0.2) {
            const muzzle = target.weapon.getPosition().clone().add(new pc.Vec3(0, 0, 0.42));
            const nearMiss = camera.getPosition().clone().add(new pc.Vec3((Math.random() - 0.5) * 1.15, (Math.random() - 0.5) * 0.8, -0.15));
            spawnMuzzleFlash(muzzle);
            playEnemyWeaponSound(target);
            spawnEnemyTracer(muzzle, nearMiss, target.elite ? 0.017 : 0.011);
            message.textContent = 'TIROS DE SUPRESSÃO — PROCURE COBERTURA!';
            ai.phase = 'fire'; ai.timer = 0;
          }
        } else if (ai.phase === 'fire' && ai.timer > 0.35) {
          target.rightShoulder.setLocalEulerAngles(0, 0, 0);
          target.rightElbow.setLocalEulerAngles(0, 0, 0);
          ai.phase = 'retreat'; ai.timer = 0; ai.origin = target.entity.getPosition().clone();
          ai.destination = new pc.Vec3(ai.origin.x + (ai.origin.x > 0 ? -0.7 : 0.7), 0, ai.origin.z - 0.6);
        } else if (ai.phase === 'retreat') {
          const p = Math.min(1, ai.timer / 0.7);
          target.entity.setPosition(new pc.Vec3(ai.origin.x + (ai.destination.x - ai.origin.x) * p, 0,
            ai.origin.z + (ai.destination.z - ai.origin.z) * p));
          if (p >= 1) { ai.phase = 'reposition'; ai.timer = 0; }
        } else if (ai.phase === 'reposition' && ai.timer > 0.65) {
          ai.phase = 'advance'; ai.timer = 0;
          const nowPos = target.entity.getPosition();
          target.entity.setPosition(nowPos.x, 0, nowPos.z);
        }
        // Attack telegraph is communicated through weapon-raising and body pose, never uniform recoloring.

      }
    }
    if (target.alive || !target.entity.enabled) { if (!target.alive) clearLockWarning(target); continue; }
    target.deathTime += dt;
    const pos = target.entity.getPosition().clone();
    target.deathVelocity.y -= (target.civilian?7.8:9.8) * dt;
    pos.add(target.deathVelocity.clone().mulScalar(dt));
    if (pos.y < 0) {
      pos.y = 0;
      if (target.deathVelocity.y < 0) target.deathVelocity.y = -target.deathVelocity.y * 0.12;
      target.deathVelocity.x *= Math.pow(0.16, dt);
      target.deathVelocity.z *= Math.pow(0.16, dt);
      target.deathAngularVelocity.mulScalar(Math.pow(0.28, dt));
    }
    target.entity.setPosition(pos);
    const rotation = target.entity.getEulerAngles().clone();
    if(target.civilian){const fall=pc.math.clamp(target.deathTime/.72,0,1);rotation.z=(target.deathVelocity.x>=0?1:-1)*82*(fall*fall*(3-2*fall));}
    rotation.x += target.deathAngularVelocity.x * dt;
    rotation.y += target.deathAngularVelocity.y * dt;
    rotation.z += target.deathAngularVelocity.z * dt;
    target.deathAngularVelocity.mulScalar(Math.exp(-dt * (pos.y <= 0.001 ? (target.civilian?6.2:3.8) : 0.72)));
    target.entity.setEulerAngles(rotation);
    // Spring-damped joints preserve articulation while limbs swing, collide with their limits,
    // and settle into a varied pose instead of snapping to a fixed death animation.
    target.joints.forEach((joint, i) => {
      const current = joint.getLocalEulerAngles();
      const velocity = target.jointVelocity[i] || 0;
      const pose = target.jointPose[i] || 0;
      const acceleration = (pose - current.x) * 20 - velocity * 5.4;
      const nextVelocity = velocity + acceleration * dt;
      target.jointVelocity[i] = nextVelocity;
      const nextX = pc.math.clamp(current.x + nextVelocity * dt, -105, 105);
      const side = i < 4 ? -1 : 1;
      const segment = i % 4;
      const zPose = segment === 0 ? side * 24 : segment === 2 ? side * 12 : side * (segment === 1 ? -9 : 5);
      const zError = zPose - current.z;
      const yPose=Math.sin(i*1.9+target.deathTime*5)*18*Math.exp(-target.deathTime*1.8);
      const nextY=current.y+(yPose-current.y)*Math.min(1,dt*4.5);
      joint.setLocalEulerAngles(nextX,nextY,current.z+zError*Math.min(1,dt*5));
    });
  }
});
updateHud();
