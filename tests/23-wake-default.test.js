// Display wachhalten (v2.61.0): Standard je Gerät
const { launch } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch();
  try {
    const run = async (opts, pre) => {
      const ctx = await b.newContext(opts); const pg = await ctx.newPage();
      await pg.addInitScript(() => { window.__wl = 0; Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => { window.__wl++; return { release: async () => {}, addEventListener() {} }; } } }); });
      if (pre) await pg.addInitScript(pre);
      await pg.goto(process.env.BASE); await pg.waitForTimeout(1500);
      const r = await pg.evaluate(() => ({ want: wakeWanted, wl: window.__wl, on: document.getElementById('wakeBtn').classList.contains('on') }));
      await ctx.close(); return r;
    };
    await test('Tablet: Bildschirm an ist Standard und fordert Wake Lock an', async () => {
      const r = await run({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true });
      ok(r.want && r.wl >= 1 && r.on, JSON.stringify(r));
    });
    await test('Tablet: bewusstes «aus» bleibt aus', async () => {
      const r = await run({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true }, () => { try { localStorage.setItem('gapp_wake', '0'); } catch (e) {} });
      ok(!r.want && r.wl === 0, JSON.stringify(r));
    });
    await test('PC und Handy: Standard bleibt aus', async () => {
      const pc = await run({ viewport: { width: 1280, height: 800 } });
      const ph = await run({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
      ok(!pc.want && !ph.want, JSON.stringify([pc, ph]));
    });
  } finally { await b.close(); }
};
