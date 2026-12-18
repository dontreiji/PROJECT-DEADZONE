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


export type BossId = 'cerberus' | 'titan';
export interface BossProgress {
  defeated: BossId[];
  abilities: string[];
}

/** Normalize saved boss progression so malformed local storage cannot unlock unknown bosses. */
export function normalizeBossProgress(value: unknown): BossProgress {
  const raw = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const defeated = Array.isArray(raw.defeated) ? raw.defeated.filter((id): id is BossId => id === 'cerberus' || id === 'titan') : [];
  const abilities = Array.isArray(raw.abilities) ? raw.abilities.filter((id): id is string => id === 'cerberus_hunt' || id === 'titan_reactor') : [];
  return { defeated: [...new Set(defeated)], abilities: [...new Set(abilities)] };
}

/** The selected boss starts the odd stages; the other boss follows on even stages. */
export function bossForStage(stage: number, firstBoss: BossId, unlocked: readonly BossId[], firstBossStage = 1): BossId {
  const fallback: BossId = unlocked.includes(firstBoss) ? firstBoss : 'cerberus';
  const other: BossId = fallback === 'cerberus' ? 'titan' : 'cerberus';
  const normalizedStage = Number.isFinite(stage) ? Math.max(1, Math.floor(stage)) : 1;
  const anchorStage = Number.isFinite(firstBossStage) ? Math.max(1, Math.floor(firstBossStage)) : 1;
  return (normalizedStage - anchorStage) % 2 === 0 ? fallback : other;
}

export interface AchievementState { unlocked: string[]; }
export function normalizeAchievements(value: unknown): AchievementState {
  const known = new Set(['first_blood','headshot','medic_rescue','hundred_kills','ten_diamonds','cerberus_slayer','titan_slayer','boss_collector','five_stages']);
  const raw = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const unlocked = Array.isArray(raw.unlocked) ? raw.unlocked.filter((id): id is string => typeof id === 'string' && known.has(id)) : [];
  return { unlocked: [...new Set(unlocked)] };
}
