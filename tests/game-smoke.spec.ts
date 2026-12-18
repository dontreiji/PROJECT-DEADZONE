import { test, expect } from '@playwright/test';

test('carrega a interface e inicializa o canvas 3D', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto('/PROJECT-DEADZONE/');
  await expect(page).toHaveTitle(/PROJECT: DEADZONE/);
  await expect(page.locator('#game')).toBeVisible();
  await expect(page.locator('#intro')).toBeVisible();

  const canvasSize = await page.locator('#game').evaluate((canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    return { width: rect.width, height: rect.height };
  });
  expect(canvasSize.width).toBeGreaterThan(0);
  expect(canvasSize.height).toBeGreaterThan(0);
  expect(pageErrors).toEqual([]);
});

test('inicia uma corrida e alterna cobertura', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto('/PROJECT-DEADZONE/');
  await page.getByRole('button', { name: 'MOUSE / TECLADO' }).click();

  await expect(page.locator('#intro')).toBeHidden();
  await expect(page.locator('#deploymentOverlay')).toBeVisible();
  await expect(page.locator('#deploymentProgress')).toBeVisible();
  await expect(page.locator('#deploymentOverlay')).toBeHidden({ timeout: 15000 });
  await expect(page.locator('#stats')).toContainText('VIDAS:');

  const cover = page.getByRole('button', { name: /ENTRAR EM COVER/ });
  await expect(cover).toBeVisible();
  await cover.click();
  await expect(page.locator('#cover')).toContainText('SAIR DO COVER');
  await page.locator('#cover').click();
  await expect(page.locator('#cover')).toContainText('ENTRAR EM COVER');

  expect(pageErrors).toEqual([]);
});

test('informa corretamente que WebXR ainda não está disponível', async ({ page }) => {
  await page.goto('/PROJECT-DEADZONE/');
  await page.getByRole('button', { name: 'MODO VR' }).click();
  await expect(page.locator('#vrNotice')).toContainText('ainda estão em desenvolvimento');
  await expect(page.locator('#intro')).toBeVisible();
});

test('fecha uma corrida e permite iniciar outra sem estado residual', async ({ page }) => {
  await page.goto('/PROJECT-DEADZONE/');
  await page.getByRole('button', { name: 'MOUSE / TECLADO' }).click();
  await expect(page.locator('#deploymentOverlay')).toBeHidden({ timeout: 7000 });
  await page.evaluate(() => {
    const testApi = (window as Window & { __DEADZONE_TEST__?: { forceRunEnd: () => void } }).__DEADZONE_TEST__;
    if (!testApi) throw new Error('Test lifecycle bridge unavailable');
    testApi.forceRunEnd();
  });
  await expect(page.locator('#runEndPanel')).toBeVisible();
  await page.getByRole('button', { name: 'NOVA CORRIDA' }).click();
  await expect(page.locator('#intro')).toBeVisible();
  await page.getByRole('button', { name: 'MOUSE / TECLADO' }).click();
  await expect(page.locator('#intro')).toBeHidden();
});

test('persiste as preferências de cobertura e sensibilidade', async ({ page }) => {
  await page.goto('/PROJECT-DEADZONE/');
  await page.locator('#coverMode').selectOption('hold');
  await page.locator('#sensitivity').evaluate((element: HTMLInputElement) => {
    element.value = '0.2';
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect.poll(() => page.evaluate(() => localStorage.getItem('deadzoneCoverMode'))).toBe('hold');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('deadzoneSensitivity'))).toBe('0.2');
  await page.reload();
  await expect(page.locator('#coverMode')).toHaveValue('hold');
  await expect(page.locator('#sensitivity')).toHaveValue('0.2');
});


test('Cerberus tem briefing próprio e muda para a segunda fase ao perder uma cabeça', async ({ page }) => {
  await page.goto('/PROJECT-DEADZONE/');
  await page.getByRole('button', { name: 'MOUSE / TECLADO' }).click();
  await expect(page.locator('#deploymentOverlay')).toBeHidden({ timeout: 7000 });
  await page.evaluate(() => {
    const api = (window as Window & { __DEADZONE_TEST__?: { forceCerberusEncounter: () => void } }).__DEADZONE_TEST__;
    if (!api) throw new Error('Cerberus test bridge unavailable');
    api.forceCerberusEncounter();
  });
  await expect(page.locator('#bossWarningOverlay')).toContainText('CERBERUS WARNING');
  await expect(page.locator('#bossBriefing')).toBeVisible({ timeout: 5000 });
  await expect(page.locator('#bossBriefingTitle')).toContainText('CERBERUS');
  await expect(page.locator('.boss-dossier-note')).toContainText('MANDÍBULAS');
  await page.getByRole('button', { name: 'ACEITAR MISSÃO // INICIAR COMBATE' }).click();
  await expect(page.locator('#bossHud')).toBeVisible();
  await expect(page.locator('#bossHudName')).toContainText('CERBERUS');
  await page.evaluate(() => {
    const api = (window as Window & { __DEADZONE_TEST__?: { damageCerberusHead: (index:number) => void } }).__DEADZONE_TEST__;
    if (!api) throw new Error('Cerberus damage test hook unavailable');
    api.damageCerberusHead(0);
    api.damageCerberusHead(0);
    api.damageCerberusHead(0);
  });
  await expect(page.locator('#bossPhaseLabel')).toContainText('FASE 02');
  await expect(page.locator('#bossHealthText')).toHaveText('12 / 12');
  await expect(page.locator('#bossArmorStatus')).toContainText('DUAS CABEÇAS');
});


test('boss defeat unlocks first-clear relic, first-boss selection and achievements', async ({ page }) => {
  await page.goto('/PROJECT-DEADZONE/');
  await expect(page.locator('#bossFirstChoice')).toBeDisabled();
  await page.getByRole('button', { name: /ACHIEVEMENTS/ }).click();
  await expect(page.locator('#achievementPanel')).toBeVisible();
  await expect(page.locator('.achievement-entry')).toHaveCount(10);
  await page.locator('#closeAchievements').click();

  await page.evaluate(() => {
    const api = (window as Window & { __DEADZONE_TEST__?: { completeBossForTest: (kind:'cerberus'|'titan'|'hydra') => void } }).__DEADZONE_TEST__;
    if (!api) throw new Error('Boss progression test hook unavailable');
    api.completeBossForTest('titan');
  });
  await expect(page.locator('#bossFirstChoice')).toBeEnabled();
  await expect(page.locator('#bossFirstChoice')).toHaveValue('titan');
  await expect(page.locator('#bossRelicStatus')).toContainText('MUNIÇÃO INCENDIÁRIA');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('deadzoneBossProgress') || '{}').ammoUnlocked)).toContain('fire');
  await page.getByRole('button', { name: /ACHIEVEMENTS/ }).click();
  await expect(page.locator('.achievement-entry.unlocked')).toContainText('QUEDA DO COLOSSO');
  await page.reload();
  await expect(page.locator('#bossFirstChoice')).toHaveValue('titan');
  await expect(page.locator('#bossRelicStatus')).toContainText('MUNIÇÃO INCENDIÁRIA');
});


test('Hydra boss has five independent heads and an elemental fire weakness', async ({ page }) => {
  await page.goto('/PROJECT-DEADZONE/');
  await page.getByRole('button', { name: 'MOUSE / TECLADO' }).click();
  await page.evaluate(() => {
    const api = (window as Window & { __DEADZONE_TEST__?: { forceBossEncounter: (kind:'hydra') => void } }).__DEADZONE_TEST__;
    if (!api) throw new Error('Boss test hook unavailable');
    api.forceBossEncounter('hydra');
  });
  await expect(page.locator('#bossBriefingTitle')).toContainText('HYDRA');
  await expect(page.locator('.boss-dossier-note')).toContainText('FRAQUEZA ELEMENTAL: FOGO');
  await page.getByRole('button', { name: 'ACEITAR MISSÃO // INICIAR COMBATE' }).click();
  await expect(page.locator('#bossHudName')).toContainText('HYDRA');
  await expect(page.locator('#bossHealthText')).toHaveText('10 / 10');
  await page.evaluate(() => {
    const api = (window as Window & { __DEADZONE_TEST__?: { damageHydraHead: (index:number) => void; grantElementAmmo: (element:'fire') => void } }).__DEADZONE_TEST__;
    if (!api) throw new Error('Hydra damage test hook unavailable');
    api.grantElementAmmo('fire');
    api.damageHydraHead(0);
  });
  await expect(page.locator('#bossArmorStatus')).toContainText('4 / 5');
  await expect(page.locator('#bossHealthText')).toHaveText('7.75 / 10');
  await expect(page.locator('#stats')).toContainText('INCENDIÁRIA ×3');
});


test('game loop remains responsive under the CI software renderer', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/PROJECT-DEADZONE/');
  await page.getByRole('button', { name: 'MOUSE / TECLADO' }).click();
  await expect(page.locator('#deploymentOverlay')).toBeHidden({ timeout: 15000 });
  const pacing = await page.evaluate(async () => {
    const samples: number[] = [];
    const started = performance.now();
    let previous = started;
    await new Promise<void>(resolve => {
      const tick = (now: number) => {
        samples.push(now - previous);
        previous = now;
        if (now - started >= 2500) resolve();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const sorted = [...samples].sort((a,b) => a-b);
    return {
      frames: samples.length,
      averageFps: samples.length / ((performance.now() - started) / 1000),
      p95FrameMs: sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * .95))] ?? 0,
      longFrames: samples.filter(delta => delta > 250).length
    };
  });
  expect(pacing.frames).toBeGreaterThan(5);
  expect(pacing.averageFps).toBeGreaterThan(4);
  expect(pacing.longFrames).toBeLessThan(5);
  expect(pacing.p95FrameMs).toBeLessThan(700);
  expect(pageErrors).toEqual([]);
});


test('cloud account controls fail closed when Supabase is not configured', async ({ page }) => {
  await page.goto('/PROJECT-DEADZONE/');
  await expect(page.locator('#accountStatus')).toContainText('MODO LOCAL');
  await expect(page.locator('#accountSignIn')).toBeDisabled();
  await expect(page.locator('#accountSignUp')).toBeDisabled();
  await expect(page.locator('#leaderboardButton')).toBeDisabled();
});
