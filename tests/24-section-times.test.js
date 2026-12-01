// Zeitangaben pro Abschnitt im PDF (v2.62.0)
const { launch, open } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch();
  try {
    await test('PDF aus Textblatt: ein Zeitfeld je Abschnitt, im linken Rand', async () => {
      const pg = await open(b, { width: 1280, height: 800 }, { logs: false });
      const r = await pg.evaluate(async () => {
        const html = '<div>Strophe eins a<br>Strophe eins b<br>Strophe eins c</div><div><br></div><div>Refrain a<br>Refrain b</div><div><br></div><div>Strophe zwei a<br>Strophe zwei b</div>';
        const bytes = await buildTextSheetPdf('Test', html, {});
        const ex = await extractPdfLines(new Blob([bytes], { type: 'application/pdf' }));
        const labs = ex.pages.map((l, i) => timeLabelsFor(l, ex.sizes[i])).flat();
        const minX = Math.min(...ex.pages.flat().map(l => l.x)) / ex.sizes[0].width;
        return { n: labs.length, lines: ex.pages.flat().length, xs: labs.map(l => l.x), minX, ys: labs.map(l => l.y) };
      });
      eq(r.n, 3, JSON.stringify(r));
      ok(r.xs.every(x => x >= 0.006 && x < r.minX), 'Felder links vom Text: ' + JSON.stringify(r));
      ok(r.ys[0] < r.ys[1] && r.ys[1] < r.ys[2], 'von oben nach unten: ' + JSON.stringify(r));
      eq(pg.errs, []); await pg.context().close();
    });
    await test('Zeitfelder entfernen löscht nur markierte Felder', async () => {
      const pg = await open(b, { width: 1280, height: 800 }, { logs: false });
      const r = await pg.evaluate(() => {
        ready = true; currentFile = { id: 'f1', mimeType: 'application/pdf' };
        annotData.pages = { 1: [{ id: 'a', t: 'x', s: '0:00', tm: 1, x: .01, y: .1, z: .01, c: '#000' }, { id: 'b', t: 'x', s: 'Notiz', x: .1, y: .2, z: .01, c: '#000' }] };
        removeSectionTimes();
        return !!document.querySelector('.modal');
      });
      ok(r, 'Bestätigungsdialog');
      await pg.click('.modal .btns >> text=Entfernen'); await pg.waitForTimeout(200);
      eq(await pg.evaluate(() => annotData.pages[1].map(o => o.id)), ['b']);
      await pg.context().close();
    });
  } finally { await b.close(); }
};
