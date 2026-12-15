/* Script Development: draft tabs (several ideas in one project) and "Export draft" (one PDF of the parts ticked).
   Run from the site folder:  node tests/docs/test5.js */
const { chromium } = require('playwright');
const { serve, person } = require('../sharing/mock');
const { assert, until, H } = require('../sharing/lib');
const step = s => console.log('• ' + s);
(async () => {
  const srv = await serve(), base = `http://localhost:${srv.address().port}/`;
  const browser = await chromium.launch();
  const A = await person(browser, base, 'alice@example.com', 'Alice Adams', {});
  A.page.on('dialog', d => d.accept());
  await A.page.goto(base);
  await H.open(A, 'script-dev'); let f = await H.frame(A, 'script-dev');
  const tabs = () => f.$$eval('.dtab', els => els.map(e => { const i = e.querySelector('input'); return (i ? '*' + i.value : e.textContent.trim()); }));

  step('the first draft shows as a tab with its title');
  await f.fill('.dtab.on .proj-title', 'The Lighthouse Keeper');
  assert.deepEqual(await tabs(), ['*The Lighthouse Keeper']);

  step('New draft adds a second tab and opens it, on the same stage');
  await f.click('.tab[data-tab=outline]');
  await f.click('.dtab-new');
  await f.fill('.dtab.on .proj-title', 'The Last Bus Home');
  assert.deepEqual(await tabs(), ['The Lighthouse Keeper', '*The Last Bus Home']);
  assert.equal(await f.evaluate(() => document.querySelector('.tab.on').dataset.tab), 'outline', 'still on Outline');

  step('each draft keeps its own work, filed in this hub project');
  await f.click('.tab[data-tab=develop]');
  await f.fill('#dev-idea textarea', 'Five strangers share one taxi.');
  await f.click('.dtab:not(.on)');
  assert.deepEqual(await tabs(), ['*The Lighthouse Keeper', 'The Last Bus Home']);
  assert.equal(await f.inputValue('#dev-idea textarea'), '', 'the first draft has no idea text');
  const keys = await A.page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('fth:p:' + localStorage.getItem('fth-current-project') + ':scaffold-script:p:')).length);
  assert.equal(keys, 2, 'two drafts stored under the hub project');

  step('Export draft files one "Draft PDF" in Documentation');
  await f.click('.dtab:not(.on)');
  await f.evaluate(() => { window.print = () => {}; });
  await f.click('.xdraft');
  assert.equal(await f.isDisabled('.modal .xrow:has-text("The Idea") input'), false, 'The Idea can be ticked');
  assert.equal(await f.isDisabled('.modal .xrow:has-text("Screenplay") input'), true, 'an empty script cannot');
  await f.click('.modal button:has-text("Save to Documentation")');
  await until(() => A.page.evaluate(async () => {
    const db = await new Promise(r => { const q = indexedDB.open('film-tool-hub'); q.onsuccess = () => r(q.result); });
    const all = await new Promise(r => { const q = db.transaction('docs').objectStore('docs').getAll(); q.onsuccess = () => r(q.result); }); db.close();
    return all.some(d => d.tool === 'script-dev' && d.type === 'Draft PDF' && !d.deleted);
  }), 'Draft PDF filed');

  step('Delete draft removes the tab and opens the other one');
  await f.click('.dtab-more'); await f.click('.menu button:has-text("Delete draft")'); await f.click('.modal button:has-text("Delete draft")');
  await until(async () => (await tabs()).length === 1, 'one tab left');
  assert.deepEqual(await tabs(), ['*The Lighthouse Keeper']);

  await browser.close(); srv.close();
  console.log('test5 passed');
})().catch(e => { console.error(e); process.exit(1); });
