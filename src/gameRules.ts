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
