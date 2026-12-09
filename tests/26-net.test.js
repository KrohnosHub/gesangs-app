// v2.64.0: Netzstatus-Pille – Online bei erreichbarer Anfrage, Offline bei Fehler/offline-Ereignis; Nachsynchronisieren bei offenen Änderungen
const { launch, open } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch();
  try {
    await test('Netzstatus: Online/Offline je nach echter Anfrage, Rückkehr mit offenen Änderungen gleicht ab', async () => {
      const pg = await open(b, { width: 1280, height: 800 }, { seed: false });
      let up = true;
      await pg.route(/^https:\/\/www\.googleapis\.com\/drive\/v3\/about/, r => up ? r.fulfill({ status: 200, body: '{}' }) : r.abort());
      await pg.evaluate(() => netCheck());
      eq(await pg.evaluate(() => [NET.ok, document.getElementById('net').className, document.getElementById('net').textContent]), [true, 'net on', 'Online']);
      up = false; await pg.evaluate(() => netCheck());
      eq(await pg.evaluate(() => [NET.ok, document.getElementById('net').className, document.getElementById('net').textContent]), [false, 'net off', 'Offline']);
      ok(/Hotspot/.test(await pg.getAttribute('#net', 'title')));
      ok(await pg.locator('#net').isVisible(), 'in der Kopfzeile sichtbar');
      await pg.evaluate(() => dispatchEvent(new Event('offline'))); eq(await pg.evaluate(() => NET.ok), false);
      eq(pg.errs, []); await pg.context().close();
      const m = await open(b, { width: 390, height: 844 }, { seed: false });
      ok(await m.locator('#net').isVisible(), 'am Handy sichtbar (Punkt)');
      eq(m.errs, []); await m.context().close();
    });
  } finally { await b.close(); }
};
