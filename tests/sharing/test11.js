/* Refreshing the page keeps the Google Drive connection (for the rest of Google's hour, in that tab only):
   own projects save straight to Drive after a refresh, a shared project carries on being edited,
   a nearly-expired connection isn't kept, and signing out forgets it. */
const { chromium } = require('playwright');
const { D, serve, person } = require('./mock');
const { assert, sleep, until, H } = require('./lib');
(async () => {
  const srv = await serve(), base = `http://localhost:${srv.address().port}/`;
  const browser = await chromium.launch();
  const A = await person(browser, base, 'alice@example.com', 'Alice Adams'), B = await person(browser, base, 'bob@example.com', 'Bob Brown');
  global.__U = [A, B]; const step = s => console.log('• ' + s);
  const connected = u => u.page.evaluate(() => /saving to Google Drive/.test(document.querySelector('#acctBtn').title));
  const projFile = () => [...D.files.values()].find(f => f.appProperties.fth === 'project');
  const latest = f => String(f.revs[f.revs.length - 1].content);
  const reload = async u => { await u.page.reload(); await u.page.waitForSelector('#acctBtn'); };

  await A.page.goto(base); await H.signIn(A);
  await H.open(A, 'shotlist'); await H.set(A, 'shotlist', 'sl', 'before-refresh'); await H.save(A);
  assert(/before-refresh/.test(latest(projFile())), 'first save reached Drive');

  step('After a refresh Alice is still connected, without Google being asked again');
  await reload(A);
  await A.page.evaluate(() => { window.__MOCK_DENY = true; });   /* any request to Google from here on would fail */
  await until(() => connected(A), 'still connected after refresh');
  await H.open(A, 'shotlist'); assert.equal(await H.get(A, 'shotlist', 'sl'), 'before-refresh');
  await sleep(3500); await H.set(A, 'shotlist', 'sl', 'after-refresh'); await sleep(3500); await H.save(A);
  assert(/to Google Drive|up to date/.test(await H.toast(A)), 'saved to Drive: ' + await H.toast(A));
  await until(() => /after-refresh/.test(latest(projFile())), 'save after refresh reached Drive');
  await A.page.evaluate(() => { window.__MOCK_DENY = false; });

  step('A shared project: Alice refreshes while editing and is still editing, and her save reaches Bob');
  await A.page.click('#shareBtn'); await A.page.waitForSelector('#f-emails');
  await A.page.fill('#f-emails', 'bob@example.com'); await A.page.click('[data-sa=add]');
  await until(async () => /Shared with 1 person/.test(await H.toast(A)), 'shared');
  await A.page.click('#dlg button[value=cancel]');
  await H.act(A, 'shotlist'); await H.editing(A, 'shotlist');
  await H.set(A, 'shotlist', 'sl', 'shared-unsaved');
  await A.page.evaluate(() => { window.onbeforeunload = null; });
  A.page.once('dialog', d => d.accept());   /* the "leave page?" warning for unsent changes */
  await reload(A);
  await until(() => connected(A), 'connected after refresh (shared)');
  await H.open(A, 'shotlist'); await H.act(A, 'shotlist'); await H.editing(A, 'shotlist');
  assert(!/Reconnect/.test(await H.bar(A)), 'no reconnect asked: ' + await H.bar(A));
  await H.set(A, 'shotlist', 'sl', 'shared-after-refresh'); await sleep(3500); await H.save(A);
  await until(() => /shared-after-refresh/.test(latest(projFile())), 'shared save after refresh reached Drive');

  step('A connection with under two minutes left isn’t kept: the hub asks to reconnect instead of failing later');
  await A.page.evaluate(() => { const k = 'filmtoolhub-gtoken', v = JSON.parse(sessionStorage.getItem(k)); v.exp = Date.now() + 90e3; sessionStorage.setItem(k, JSON.stringify(v)); });
  await reload(A);
  await sleep(1500);
  assert(!(await connected(A)), 'not connected with a nearly expired token');
  assert.equal(await A.page.evaluate(() => sessionStorage.getItem('filmtoolhub-gtoken')), null, 'stale token dropped');
  await A.page.click('#acctBtn'); await A.page.click('[data-am=reconnect]');
  await until(() => connected(A), 'reconnected');

  step('A connection kept for someone else isn’t used');
  await A.page.evaluate(() => { const k = 'filmtoolhub-gtoken', v = JSON.parse(sessionStorage.getItem(k)); v.email = 'carol@example.com'; sessionStorage.setItem(k, JSON.stringify(v)); });
  await reload(A); await sleep(1500);
  assert(!(await connected(A)), 'someone else’s token not used');
  await A.page.click('#acctBtn'); await A.page.click('[data-am=reconnect]'); await until(() => connected(A), 'reconnected again');

  step('Signing out forgets the connection; a refresh afterwards is signed out');
  await A.page.click('#acctBtn'); await A.page.click('[data-am=signout]');
  await A.page.click('#dlg button[value=alt]');   /* Just sign out */
  await until(async () => /Signed out/.test(await H.toast(A)), 'signed out');
  assert.equal(await A.page.evaluate(() => sessionStorage.getItem('filmtoolhub-gtoken')), null, 'token removed at sign-out');
  await reload(A); await sleep(800);
  assert(/Sign in/.test(await A.page.textContent('#acctBtn')), 'signed out after refresh');

  assert.deepEqual(A.page.errors, [], 'page errors: ' + A.page.errors.join('\n'));
  console.log('TEST 11 PASSED');
  await browser.close(); srv.close(); process.exit(0);
})().catch(async e => {
  for (const u of global.__U || []) { try { console.log(u.email, 'toast:', await H.toast(u), '| bar:', await H.bar(u), '| errors:', JSON.stringify(u.page.errors)); } catch (x) {} }
  console.log('FAILED:', e.message, e.stack.split('\n')[1]); process.exit(1);
});
