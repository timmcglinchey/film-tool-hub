/* Projects on the home page: the This project, New project and New shared project buttons, each with
   its own dropdown, and the switcher on the top bar's project button. Run from the site folder: node tests/projects/test2.js
   Set SHOTS=<folder> to also save screenshots of it. */
const { chromium } = require('playwright');
const { D, serve, person } = require('../sharing/mock');
const { assert, until, H } = require('../sharing/lib');
const path = require('path');
(async () => {
  const srv = await serve(), base = `http://localhost:${srv.address().port}/`;
  const browser = await chromium.launch();
  const A = await person(browser, base, 'alice@example.com', 'Alice Adams'), B = await person(browser, base, 'bob@example.com', 'Bob Brown');
  global.__U = [A, B]; const step = s => console.log('• ' + s);
  const shot = async (u, name) => { if (process.env.SHOTS) await u.page.screenshot({ path: path.join(process.env.SHOTS, name + '.png') }); };
  const openMenu = async u => { await u.page.click('#projBtn'); await u.page.waitForSelector('#pmenu:not([hidden])'); };
  const pop = async (u, k) => { await u.page.click(`[data-pop=${k}]`); await u.page.waitForSelector({cur: '#pdCur', new: '#pdNew', shared: '#pdShared'}[k] + ':not([hidden])'); };
  await A.page.setViewportSize({ width: 1400, height: 900 });
  await A.page.goto(base);

  step('three project buttons at the top of the home page; no big panel');
  assert(await A.page.isVisible('#home #projCards [data-pop=cur]'));
  await until(async () => /My first project/.test(await A.page.textContent('#pcCurName')), 'button names the project');
  assert(await A.page.isHidden('#pdCur') && await A.page.isHidden('#pdNew') && await A.page.isHidden('#pdShared'));
  await shot(A, 'home');
  await pop(A, 'cur'); assert(/This project/i.test(await A.page.textContent('#projStrip')));
  await pop(A, 'new'); assert(await A.page.isHidden('#pdCur'), 'one dropdown at a time');
  await pop(A, 'shared'); assert(await A.page.isVisible('#pdShared [data-pact=signin]'), 'signed out: asks you to sign in');
  await shot(A, 'signed-out-shared');
  await A.page.keyboard.press('Escape'); assert(await A.page.isHidden('#pdShared'), 'Escape closes it');
  await pop(A, 'new'); await A.page.click('h1, .stages, #stagePick', { position: { x: 5, y: 5 } }).catch(() => A.page.mouse.click(5, 880));
  assert(await A.page.isHidden('#pdNew'), 'clicking elsewhere closes it');

  step('sign in; use a tool; it shows in This project');
  await H.signIn(A);
  await H.open(A, 'callsheet'); await H.set(A, 'callsheet', 'cs', 'a');
  await A.page.evaluate(() => { location.hash = '#/'; });
  await until(async () => /Unsaved|1 tool/.test(await A.page.textContent('#pcCurSub')), 'button shows the tool count or unsaved');
  await pop(A, 'cur');
  await until(async () => /Call Sheet/i.test(await A.page.textContent('#projStrip .pused')), 'tool chip');
  await shot(A, 'this-project');
  await A.page.click('#projStrip a.pchip'); assert(await A.page.isHidden('#pdCur'), 'a tool chip closes it');
  await until(() => A.page.evaluate(() => /#\/tool\//.test(location.hash)), 'opened the tool');
  await A.page.evaluate(() => { location.hash = '#/'; });

  step('Rename from This project');
  await pop(A, 'cur'); await A.page.click('#projStrip [data-pact=rename]');
  await A.page.fill('#f-pname', 'The Bet'); await A.page.click('#dlg button[value=ok]');
  await until(async () => (await A.page.textContent('#projName')) === 'The Bet' && (await A.page.textContent('#pcCurName')) === 'The Bet', 'renamed');

  step('New project: needs a name, Enter creates it');
  await pop(A, 'new'); await shot(A, 'new');
  await A.page.click('#pdNew [data-pm=create]');
  assert(await A.page.isVisible('#pdNew'), 'stays open without a name');
  await A.page.fill('#np-name', 'Second film'); await A.page.press('#np-name', 'Enter');
  await until(async () => (await A.page.textContent('#projName')) === 'Second film', 'switched to the new project');
  await openMenu(A);
  assert.deepEqual(await A.page.$$eval('#pmList [data-pm=open] .nm', l => l.map(x => x.textContent)).then(x => x.sort()), ['Second film', 'The Bet']);
  await shot(A, 'switcher');
  await A.page.click('#pmList [data-pm=open]:not(.on)');
  await until(async () => (await A.page.textContent('#projName')) === 'The Bet', 'switched back');

  step('New shared project: checks the emails, then makes it, invites and shows the link');
  await pop(A, 'shared');
  await A.page.fill('#ns-name', 'Crew film');
  await A.page.click('[data-pm=createshared]');
  assert(/at least one person/.test(await H.toast(A)), 'needs an email');
  await A.page.fill('#nsRows .ce', 'not-an-email'); await A.page.click('[data-pm=createshared]');
  assert(/doesn’t look like an email/.test(await H.toast(A)));
  await A.page.fill('#nsRows .cn', 'Bob'); await A.page.fill('#nsRows .ce', 'bob@example.com');
  await A.page.click('[data-pm=nsrow]'); assert.equal(await A.page.$$eval('#nsRows .nsrow', l => l.length), 2);
  await shot(A, 'shared-form');
  if (process.env.SHOTS) { await A.page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light')); await A.page.waitForTimeout(600); await shot(A, 'shared-form-light'); await A.page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark')); }
  await A.page.click('[data-pm=createshared]');
  await A.page.waitForSelector('#dlg #f-link', { timeout: 20000 });
  assert.equal(await A.page.textContent('#projName'), 'Crew film');
  const pf = [...D.files.values()].find(f => f.appProperties.fth === 'project' && f.appProperties.shared === '1'); assert(pf, 'shared project file on Drive');
  assert.deepEqual(pf.perms.map(p => [p.emailAddress, p.role]), [['bob@example.com', 'writer']]);
  assert.deepEqual(await A.page.$$eval('#dlg .plist [data-crew]', l => l.map(i => i.value)), ['Alice Adams', 'Bob']);
  await A.page.click('#dlg button[value=cancel]');
  assert(/shared/.test(await A.page.textContent('#pcCurSub')));
  await pop(A, 'cur'); assert(/Shared with your crew/.test(await A.page.textContent('#projStrip')));
  await A.page.keyboard.press('Escape');

  step('Bob opens it from the link');
  const link = base + '#/join/' + encodeURIComponent(pf.id);
  await B.page.goto(link); await B.page.waitForSelector('#dlg[open]'); await B.page.click('#dlg button[value=ok]');
  await until(async () => /Shared by Alice Adams/.test(await B.page.textContent('#projStrip')), 'Bob has the project');
  await B.page.setViewportSize({ width: 390, height: 844 });
  await B.page.evaluate(() => { location.hash = '#/'; }); await shot(B, 'phone-home');
  await pop(B, 'cur'); assert(!(await B.page.$('#projStrip [data-pact=rename]')), 'no rename on someone else’s project');
  await shot(B, 'phone');

  console.log('PROJECT DROPDOWN TESTS PASSED');
  await browser.close(); srv.close();
})().catch(async e => { console.error('FAILED:', e); for (const u of global.__U || []) { try { await u.page.screenshot({ path: path.join(require('os').tmpdir(), 'fth-fail-' + u.email + '.png') }); } catch (x) {} } process.exit(1); });
