// v2.65.0: Offline pro Setliste für alle Geräte – Merkmal in library.json, stilles Nachladen, geänderte Blätter erneuern
const { launch, open } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch(); const D = { width: 1280, height: 800 };
  try {
    await test('Setliste offline: Merkmal (abgeglichen), lädt Blätter+Audio still, Stand, Markierung, geändertes Blatt wird erneuert', async () => {
      const pg = await open(b, D, { logs: false });
      await pg.evaluate(async () => {
        window.__calls = []; window.driveFetch = async (u) => { window.__calls.push(u); return new Response(new Blob(['%PDF-1.4 x'], { type: 'application/pdf' })); };
        accessToken = 'test'; tokenExpiry = Date.now() + 3600000; NET.ok = true;
        addAudio('s1', { id: 'a1', name: 'Backing 1', kind: 'backing' });
        for (const it of songOfflineItems('s1')) { cachedIds.delete(it.id); await IDB.del('blobs', it.id); }   // Ausgangslage: nichts von s1 offline
        window.__sid = newSetlistRaw('Konzert'); setTouch(window.__sid, x => { x.it.push('s1'); });
      });
      await pg.waitForTimeout(300);
      ok(await pg.evaluate(() => !songOfflineAll('s1')), 'vorher nicht offline');
      await pg.evaluate(() => { libDirty = false; window.__calls = []; toggleSetOffline(window.__sid); });
      await pg.waitForFunction(() => songOfflineAll('s1'), null, { timeout: 8000 });
      eq(await pg.evaluate(() => [lib.setlists[window.__sid].of, libDirty]), [1, true], 'Merkmal gesetzt und zum Abgleich vorgemerkt');
      ok(await pg.evaluate(() => window.__calls.length >= 2), 'Blatt und Audio geladen');
      eq(await pg.evaluate(() => setOfflineLabel(lib.setlists[window.__sid])), await pg.evaluate(() => { const it = songOfflineItems('s1'); return `Blätter ${it.filter(x => x.kind === 'sheet').length}/${it.filter(x => x.kind === 'sheet').length} · Audio 1/1`; }));
      // Geändertes Blatt (anderes md5 in Drive) → wird erneuert
      const sheetId = await pg.evaluate(async () => { const it = songOfflineItems('s1').find(x => x.kind === 'sheet'); const f = files.find(x => x.id === it.id); f.md5Checksum = 'NEU'; const rec = await getBlobRec(it.id); rec.md5 = 'ALT'; await IDB.put('blobs', it.id, rec); window.__calls = []; await autoOffline(); return it.id; });
      ok(await pg.evaluate(id => window.__calls.some(u => u.includes(id)), sheetId), 'geändertes Blatt neu geladen');
      eq(await pg.evaluate(async id => (await getBlobRec(id)).md5, sheetId), 'NEU');
      // Ohne Änderung: kein erneuter Abruf
      await pg.evaluate(async () => { window.__calls = []; await autoOffline(); }); eq(await pg.evaluate(() => window.__calls.length), 0);
      // Markierung in der Setlisten-Übersicht und Stand in der Setliste
      await pg.evaluate(() => { setView = null; renderSets(); });
      ok(await pg.evaluate(() => /⤓ offline/.test(document.querySelector('#setlistList').textContent)), 'Übersicht markiert');
      await pg.evaluate(() => { setView = window.__sid; renderSets(); });
      ok(await pg.evaluate(() => /Offline für alle Geräte – auf diesem Gerät: Blätter/.test(document.querySelector('#setlistList').textContent)), 'Stand angezeigt');
      // Ausschalten
      await pg.evaluate(() => toggleSetOffline(window.__sid)); eq(await pg.evaluate(() => lib.setlists[window.__sid].of), undefined);
      eq(pg.errs, []); await pg.context().close();
    });
  } finally { await b.close(); }
};
