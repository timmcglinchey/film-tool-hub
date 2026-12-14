/* The stage picker's Select all / Deselect all buttons. Run from the site folder: node tests/home/test1.js
   Set SHOTS=<folder> to also save screenshots. */
const { chromium } = require('playwright');
const { serve, person } = require('../sharing/mock');
const { assert, until } = require('../sharing/lib');
const path = require('path');
(async () => {
  const srv = await serve(), base = `http://localhost:${srv.address().port}/`;
  const browser = await chromium.launch();
  const A = await person(browser, base, 'alice@example.com', 'Alice Adams');
  global.__U = [A]; const step = s => console.log('• ' + s);
  const shot = async name => { if (process.env.SHOTS) await A.page.screenshot({ path: path.join(process.env.SHOTS, name + '.png') }); };
  const picked = () => A.page.$$eval('#stagePick .sframe.on', l => l.length);
  const frames = () => A.page.$$eval('#stagePick .sframe', l => l.length);
  await A.page.setViewportSize({ width: 1400, height: 900 });
  await A.page.goto(base);
  await until(() => A.page.isVisible('#stagePick [data-stage-all]'), 'stage picker');

  step('nothing picked: Select all is live, Deselect all is greyed out');
  assert.equal(await picked(), 0);
  assert(await A.page.isEnabled('[data-stage-all]'));
  assert(await A.page.isDisabled('[data-stage-none]'));
  await shot('none');

  step('Select all ticks every stage; both stay available');
  await A.page.click('[data-stage-all]');
  await until(async () => (await picked()) === (await frames()), 'all picked');
  assert(await A.page.isEnabled('[data-stage-all]'), 'Select all still live');
  assert(await A.page.isEnabled('[data-stage-none]'));
  assert(!/Just /.test(await A.page.textContent('#stagePick')), 'no "Just Develop"');
  await A.page.evaluate(() => scrollTo(0, 0)); await shot('all');

  step('Deselect all goes back to nothing picked');
  await A.page.click('[data-stage-none]');
  await until(async () => (await picked()) === 0 && await A.page.isDisabled('[data-stage-none]'), 'none picked');

  step('one stage picked by hand: Deselect all becomes available');
  await A.page.click('#stagePick .sframe >> nth=0');
  await until(async () => (await picked()) === 1 && await A.page.isEnabled('[data-stage-none]'), 'one picked');
  await A.page.evaluate(() => scrollTo(0, 0)); await A.page.waitForTimeout(500); await shot('one');
  await A.page.click('[data-stage-none]');
  await until(async () => (await picked()) === 0, 'cleared again');

  console.log('STAGE PICKER TESTS PASSED');
  await browser.close(); srv.close();
})().catch(async e => { console.error('FAILED:', e); process.exit(1); });
