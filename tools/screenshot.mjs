// Take screenshots of the running game for look checks.
// Usage: node tools/screenshot.mjs [url] [outDir] [script]
//   "t3" steps game time by 3 s (needs ?manualTime=1 for exact timing on slow machines).
//   script: '|'-separated steps. "w2.5" waits 2.5 s of real time, "s:name" saves shots/name.png,
//   "hold" / "release" press and release Space, "rock" holds D, "stop" releases D.
//   Each saved frame also writes name.json with game.state() at that moment.
// Start the dev server first (npm run dev), or point it at a preview build.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

// Use the project's playwright if installed, otherwise the machine's global one.
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(`${execSync('npm root -g').toString().trim()}/playwright`); }
const { chromium } = pw;

const url = process.argv[2] ?? 'http://localhost:5173/?skipMenu=1';
const outDir = process.argv[3] ?? 'shots';
const script = (process.argv[4] ?? 'w1|s:black|w9|s:reveal').split('|');
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +(process.env.W ?? 1280), height: +(process.env.H ?? 720) }, deviceScaleFactor: +(process.env.DPR ?? 1) }); // W, H, DPR: other screens
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log(`[${m.type()}]`, m.text()); });
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(url);
for (const step of script) {
    if (step.startsWith('w')) await page.waitForTimeout(parseFloat(step.slice(1)) * 1000);
    else if (step.startsWith('s:')) {
        // Each capture carries the state it was taken in, so a frame can be checked against its label.
        const state = await page.evaluate(() => window.game?.state?.() ?? null);
        await page.screenshot({ path: `${outDir}/${step.slice(2)}.png` });
        fs.writeFileSync(`${outDir}/${step.slice(2)}.json`, JSON.stringify(state, null, 1));
        console.log('saved', step.slice(2), JSON.stringify(state));
    }
    else if (step === 'hold') await page.keyboard.down('Space');
    else if (step === 'release') await page.keyboard.up('Space');
    else if (step === 'rock') await page.keyboard.down('KeyD');
    else if (step === 'stop') await page.keyboard.up('KeyD');
    else if (step.startsWith('t')) {
        // Wait for the game to boot (it loads its models first), then step in short chunks and
        // yield between them, so promise chains in the story keep up.
        await page.waitForFunction(() => window.game?.ready === true, null, { timeout: 180000 });
        await page.evaluate(async sec => { for (let t = 0; t < sec - 1e-6; t += 1 / 60) { window.game.step(Math.min(1 / 60, sec - t)); for (let k = 0; k < 30; k++) await null; } }, parseFloat(step.slice(1))); await page.waitForTimeout(1500); }
    else if (step.startsWith('eval:')) console.log(await page.evaluate(step.slice(5)));
}
await browser.close();
