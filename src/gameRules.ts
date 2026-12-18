export type RouteAffinity = 'short' | 'long' | 'both';

export interface ThreatState {
  alive: boolean;
  civilian: boolean;
  group: number;
  routeAffinity: RouteAffinity;
}

/** Count only living hostile targets that belong to the active encounter and chosen branch. */
export function countRemainingThreats(
  targets: readonly ThreatState[],
  currentGroup: number,
  selectedRoute: Exclude<RouteAffinity, 'both'>
): number {
  return targets.reduce((count, target) => {
    const belongsToEncounter = target.group === currentGroup;
    const belongsToBranch = currentGroup !== 1 || target.routeAffinity === 'both' || target.routeAffinity === selectedRoute;
    return count + (target.alive && !target.civilian && belongsToEncounter && belongsToBranch ? 1 : 0);
  }, 0);
}

/** Never let a suspended tab inject a huge delta into animation or gameplay timers. */
export function clampFrameDelta(deltaSeconds: number, maximum = 0.05): number {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) return 0;
  return Math.min(deltaSeconds, maximum);
}

/** Gold rewards have a floor and are calculated once by the run lifecycle. */
export function calculateRunGold(score: number, bonusRunGold = 0): number {
  const safeScore = Number.isFinite(score) ? Math.max(0, score) : 0;
  const safeBonus = Number.isFinite(bonusRunGold) ? bonusRunGold : 0;
  return Math.max(25, Math.floor(safeScore / 35) + safeBonus);
}

/** Stages are one-based; corrupted storage values recover to stage one. */
export function nextStageNumber(currentStage: number): number {
  const normalized = Number.isFinite(currentStage) ? Math.max(1, Math.floor(currentStage)) : 1;
  return normalized + 1;
}

export type BossPhase = 'idle' | 'windup' | 'charge' | 'recovery' | 'vulnerable';

/** Boss damage is legal only during the exposed-core window. */
export function applyBossDamage(
  currentHp: number,
  damage: number,
  phase: BossPhase,
  maximumHp = 14
): number {
  const hp = Number.isFinite(currentHp) ? Math.min(maximumHp, Math.max(0, currentHp)) : maximumHp;
  if (phase !== 'vulnerable' || !Number.isFinite(damage) || damage <= 0) return hp;
  return Math.max(0, hp - damage);
}

/** A stationary hostile outside spawn/attack animation for too long is considered stalled. */
export function isThreatStalled(
  stationarySeconds: number,
  thresholdSeconds = 7
): boolean {
  return Number.isFinite(stationarySeconds) && stationarySeconds >= thresholdSeconds;
}


export interface BossForm { name: string; hp: number; maxHp: number; }
export interface BossFormDamageResult {
  forms: BossForm[];
  activeIndex: number;
  transitioned: boolean;
  defeated: boolean;
}

/** Damage the current boss form; when it breaks, the next form gets its own full health bar. */
export function damageBossForm(
  forms: readonly BossForm[],
  activeIndex: number,
  damage: number
): BossFormDamageResult {
  const safeForms = forms.map(form => ({
    name: form.name,
    maxHp: Number.isFinite(form.maxHp) ? Math.max(1, form.maxHp) : 1,
    hp: Number.isFinite(form.hp) ? Math.max(0, Math.min(form.maxHp, form.hp)) : Math.max(1, form.maxHp)
  }));
  if (!safeForms.length) return { forms: [], activeIndex: 0, transitioned: false, defeated: true };
  const index = Math.max(0, Math.min(safeForms.length - 1, Math.floor(activeIndex)));
  if (!Number.isFinite(damage) || damage <= 0) return { forms: safeForms, activeIndex: index, transitioned: false, defeated: false };
  safeForms[index].hp = Math.max(0, safeForms[index].hp - damage);
  if (safeForms[index].hp > 0) return { forms: safeForms, activeIndex: index, transitioned: false, defeated: false };
  if (index < safeForms.length - 1) {
    const nextIndex = index + 1;
    safeForms[nextIndex].hp = safeForms[nextIndex].maxHp;
    return { forms: safeForms, activeIndex: nextIndex, transitioned: true, defeated: false };
  }
  return { forms: safeForms, activeIndex: index, transitioned: false, defeated: true };
}


export type BossId = 'cerberus' | 'titan' | 'hydra';
export type ElementAmmo = 'emp' | 'fire' | 'ice';
export interface BossProgress {
  defeated: BossId[];
  abilities: string[];
  ammoUnlocked: ElementAmmo[];
}

/** Normalize saved boss progression so malformed local storage cannot unlock unknown bosses. */
export function normalizeBossProgress(value: unknown): BossProgress {
  const raw = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const validBosses: BossId[] = ['cerberus','titan','hydra'];
  const defeated = Array.isArray(raw.defeated) ? raw.defeated.filter((id): id is BossId => validBosses.includes(id as BossId)) : [];
  const abilities = Array.isArray(raw.abilities) ? raw.abilities.filter((id): id is string => ['cerberus_hunt','titan_reactor'].includes(String(id))) : [];
  const validAmmo: ElementAmmo[] = ['emp','fire','ice'];
  const ammoUnlocked = Array.isArray(raw.ammoUnlocked) ? raw.ammoUnlocked.filter((id): id is ElementAmmo => validAmmo.includes(id as ElementAmmo)) : [];
  return { defeated: [...new Set(defeated)], abilities: [...new Set(abilities)], ammoUnlocked: [...new Set(ammoUnlocked)] };
}

/** Bosses rotate in a three-boss campaign loop, anchored to the player's chosen first boss. */
export function bossForStage(stage: number, firstBoss: BossId, unlocked: readonly BossId[], firstBossStage = 1): BossId {
  const order: BossId[] = ['cerberus','titan','hydra'];
  const selected = unlocked.includes(firstBoss) ? firstBoss : 'cerberus';
  const normalizedStage = Number.isFinite(stage) ? Math.max(1, Math.floor(stage)) : 1;
  const anchorStage = Number.isFinite(firstBossStage) ? Math.max(1, Math.floor(firstBossStage)) : 1;
  const offset = ((normalizedStage - anchorStage) % order.length + order.length) % order.length;
  return order[(order.indexOf(selected) + offset) % order.length];
}

export function weaknessForBoss(boss: BossId): ElementAmmo {
  return boss === 'cerberus' ? 'ice' : boss === 'titan' ? 'emp' : 'fire';
}

export function ammoRewardForBoss(boss: BossId): ElementAmmo {
  return boss === 'cerberus' ? 'emp' : boss === 'titan' ? 'fire' : 'ice';
}

export function elementalDamageMultiplier(boss: BossId, ammo: ElementAmmo): number {
  return weaknessForBoss(boss) === ammo ? 2.25 : 1;
}

/** Score curve: headshots reward precision, while reflex/aim bonuses are capped. */
export function calculateKillScore(base: number, headshot: boolean, reflex: number, precision: number, multiplier = 1): number {
  const safeBase = Number.isFinite(base) ? Math.max(0, base) : 0;
  const safeReflex = Number.isFinite(reflex) ? Math.min(200, Math.max(0, reflex)) : 0;
  const safePrecision = Number.isFinite(precision) ? Math.min(150, Math.max(0, precision)) : 0;
  const safeMultiplier = Number.isFinite(multiplier) ? Math.min(5, Math.max(0, multiplier)) : 1;
  return Math.round(((headshot ? safeBase * 2.5 : safeBase) + safeReflex + safePrecision) * safeMultiplier);
}

export interface AchievementState { unlocked: string[]; }
export function normalizeAchievements(value: unknown): AchievementState {
  const known = new Set(['first_blood','headshot','medic_rescue','hundred_kills','ten_diamonds','cerberus_slayer','titan_slayer','hydra_slayer','boss_collector','five_stages']);
  const raw = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const unlocked = Array.isArray(raw.unlocked) ? raw.unlocked.filter((id): id is string => typeof id === 'string' && known.has(id)) : [];
  return { unlocked: [...new Set(unlocked)] };
}
