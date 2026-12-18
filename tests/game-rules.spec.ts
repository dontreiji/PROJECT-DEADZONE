import { describe, expect, it } from 'vitest';
import {
  damageBossForm,
  calculateRunGold,
  applyBossDamage,
  isThreatStalled,
  clampFrameDelta,
  countRemainingThreats,
  nextStageNumber,
  type ThreatState,
  normalizeBossProgress,
  bossForStage,
  normalizeAchievements,
  elementalDamageMultiplier,
  ammoRewardForBoss,
  calculateKillScore,
} from '../src/gameRules';

describe('encounter progression rules', () => {
  const targets: ThreatState[] = [
    { alive: true, civilian: false, group: 0, routeAffinity: 'both' },
    { alive: false, civilian: false, group: 0, routeAffinity: 'both' },
    { alive: true, civilian: true, group: 0, routeAffinity: 'both' },
    { alive: true, civilian: false, group: 1, routeAffinity: 'short' },
    { alive: true, civilian: false, group: 1, routeAffinity: 'long' },
    { alive: true, civilian: false, group: 1, routeAffinity: 'both' },
  ];

  it('counts only living hostiles in the active encounter', () => {
    expect(countRemainingThreats(targets, 0, 'short')).toBe(1);
  });

  it('does not leave branch-exclusive enemies blocking the other route', () => {
    expect(countRemainingThreats(targets, 1, 'short')).toBe(2);
    expect(countRemainingThreats(targets, 1, 'long')).toBe(2);
  });

  it('returns zero when an encounter has no living hostiles', () => {
    expect(countRemainingThreats([], 2, 'short')).toBe(0);
  });
});

describe('run lifecycle rules', () => {
  it('clamps large frame gaps and rejects invalid deltas', () => {
    expect(clampFrameDelta(0.016)).toBeCloseTo(0.016);
    expect(clampFrameDelta(2)).toBe(0.05);
    expect(clampFrameDelta(-1)).toBe(0);
    expect(clampFrameDelta(Number.NaN)).toBe(0);
  });

  it('keeps a minimum gold reward and applies score and bonus', () => {
    expect(calculateRunGold(0, 0)).toBe(25);
    expect(calculateRunGold(3500, 100)).toBe(200);
    expect(calculateRunGold(-500, 0)).toBe(25);
  });

  it('advances one-based stages and recovers corrupted stage values', () => {
    expect(nextStageNumber(1)).toBe(2);
    expect(nextStageNumber(0)).toBe(2);
    expect(nextStageNumber(Number.NaN)).toBe(2);
  });
});

describe('TITAN-01 boss rules', () => {
  it('accepts damage only while the core is vulnerable', () => {
    expect(applyBossDamage(14, 1, 'idle')).toBe(14);
    expect(applyBossDamage(14, 1, 'windup')).toBe(14);
    expect(applyBossDamage(14, 1, 'charge')).toBe(14);
    expect(applyBossDamage(14, 1, 'recovery')).toBe(14);
    expect(applyBossDamage(14, 1, 'vulnerable')).toBe(13);
  });

  it('clamps boss health at zero and rejects invalid damage', () => {
    expect(applyBossDamage(1, 4, 'vulnerable')).toBe(0);
    expect(applyBossDamage(8, -2, 'vulnerable')).toBe(8);
    expect(applyBossDamage(8, Number.NaN, 'vulnerable')).toBe(8);
  });
});

describe('enemy progress watchdog', () => {
  it('recovers only after the stationary timeout', () => {
    expect(isThreatStalled(6.99)).toBe(false);
    expect(isThreatStalled(7)).toBe(true);
    expect(isThreatStalled(Number.NaN)).toBe(false);
  });
});


describe('multi-form boss progression', () => {
  it('switches to a fresh health bar when a form is defeated', () => {
    const result = damageBossForm([
      { name: 'armored', hp: 1, maxHp: 10 },
      { name: 'enraged', hp: 0, maxHp: 16 }
    ], 0, 2);
    expect(result.transitioned).toBe(true);
    expect(result.defeated).toBe(false);
    expect(result.activeIndex).toBe(1);
    expect(result.forms[1].hp).toBe(16);
  });

  it('only ends the boss after its final form is defeated', () => {
    const result = damageBossForm([{ name: 'final', hp: 2, maxHp: 12 }], 0, 5);
    expect(result.defeated).toBe(true);
    expect(result.forms[0].hp).toBe(0);
  });

  it('rejects invalid damage without changing the active form', () => {
    const result = damageBossForm([{ name: 'base', hp: 5, maxHp: 10 }], 0, -3);
    expect(result.forms[0].hp).toBe(5);
    expect(result.transitioned).toBe(false);
  });
});


describe('boss unlock and achievement persistence', () => {
  it('unlocks only defeated known bosses and their known relics', () => {
    expect(normalizeBossProgress({ defeated: ['cerberus','hydra','titan','cerberus'], abilities: ['cerberus_hunt','unknown'], ammoUnlocked:['fire','fire','unknown'] })).toEqual({
      defeated: ['cerberus','hydra','titan'], abilities: ['cerberus_hunt'], ammoUnlocked:['fire']
    });
  });

  it('uses the chosen unlocked boss first and alternates on the next stage', () => {
    expect(bossForStage(1,'titan',['titan','cerberus'])).toBe('titan');
    expect(bossForStage(2,'titan',['titan','cerberus','hydra'])).toBe('hydra');
    expect(bossForStage(2,'titan',['titan','cerberus'],2)).toBe('titan');
    expect(bossForStage(3,'titan',['titan','cerberus','hydra'],2)).toBe('hydra');
    expect(bossForStage(4,'titan',['titan','cerberus','hydra'],2)).toBe('cerberus');
    expect(bossForStage(1,'titan',['cerberus'])).toBe('cerberus');
  });

  it('filters duplicate and unknown achievement identifiers', () => {
    expect(normalizeAchievements({ unlocked:['first_blood','first_blood','fake','titan_slayer','hydra_slayer'] })).toEqual({
      unlocked:['first_blood','titan_slayer','hydra_slayer']
    });
  });
});


describe('elemental boss counter system', () => {
  it('awards ammo that counters the next boss in the cycle', () => {
    expect(ammoRewardForBoss('cerberus')).toBe('emp');
    expect(ammoRewardForBoss('titan')).toBe('fire');
    expect(ammoRewardForBoss('hydra')).toBe('ice');
  });
  it('applies a strong but bounded weakness multiplier only to matching ammo', () => {
    expect(elementalDamageMultiplier('hydra','fire')).toBe(2.25);
    expect(elementalDamageMultiplier('titan','emp')).toBe(2.25);
    expect(elementalDamageMultiplier('cerberus','ice')).toBe(2.25);
    expect(elementalDamageMultiplier('hydra','ice')).toBe(1);
  });
});

describe('score balance', () => {
  it('caps reflex and precision bonuses and keeps headshots valuable', () => {
    expect(calculateKillScore(100,false,200,150)).toBe(450);
    expect(calculateKillScore(100,true,200,150)).toBe(600);
    expect(calculateKillScore(100,false,900,900)).toBe(450);
  });
  it('clamps invalid multipliers and base values', () => {
    expect(calculateKillScore(-5,false,0,0)).toBe(0);
    expect(calculateKillScore(100,false,0,0,99)).toBe(500);
  });
});
