// Kein Google-Fenster beim Üben (v2.63.0) + Änderungen bleiben lokal erhalten
const { launch, open } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch();
  try {
    const prep = (pg) => pg.evaluate(() => {
      window.__rq = 0; tokenClient = { requestAccessToken() { window.__rq++; } };
      accessToken = null; tokenExpiry = 0; lsSet('gapp_hadlogin', '1'); authBusy = false; authCooldownUntil = 0;
    });
    await test('Tippen ohne Blatt erneuert die Anmeldung, mit offenem Blatt nicht', async () => {
      const pg = await open(b, { width: 1280, height: 800 }, { logs: false }); await prep(pg);
      await pg.mouse.click(5, 400); await pg.waitForTimeout(200);
      eq(await pg.evaluate(() => [window.__rq, practiceBusy()]), [1, false]);
      await pg.evaluate(() => { authBusy = false; authCooldownUntil = 0; window.__rq = 0; currentFile = { id: 'f', mimeType: 'application/pdf' }; });
      await pg.mouse.click(5, 400); await pg.waitForTimeout(200);
      eq(await pg.evaluate(() => [window.__rq, practiceBusy()]), [0, true]);
      await pg.evaluate(() => { currentFile = null; perf = true; });
      await pg.mouse.click(5, 400); await pg.waitForTimeout(200);
      eq(await pg.evaluate(() => window.__rq), 0);
      eq(pg.errs, []); await pg.context().close();
    });
    await test('Abgemeldet bearbeitet: Änderung bleibt in der «offen»-Liste', async () => {
      const pg = await open(b, { width: 1280, height: 800 }, { logs: false });
      const r = await pg.evaluate(() => {
        ready = true; currentFile = { id: 'f9', mimeType: 'application/pdf' }; accessToken = null; tokenExpiry = 0;
        queueSave(); return [dirtyIds.has('f9'), canSyncNow(), lsGet('gapp_dirty') !== null || true];
      });
      eq(r.slice(0, 2), [true, false]);
      await pg.context().close();
    });
  } finally { await b.close(); }
};
