// Lyrics-Auswahl (v2.60.1): vollständigster LRCLIB-Treffer, nicht der erste
const { launch, open } = require('./fixture.js');
module.exports = async () => {
  const { test, eq, ok } = T;
  const b = await launch();
  try {
    await test('LRCLIB: vollständigster Eintrag gewinnt, gekürzte Fassung wird übergangen', async () => {
      const pg = await open(b, { width: 1280, height: 800 }, { logs: false });
      const r = await pg.evaluate(() => {
        const lines = (n) => Array.from({ length: n }, (_, i) => 'zeile ' + i).join('\n');
        const sy = (n) => Array.from({ length: n }, (_, i) => '[00:' + String(i).padStart(2, '0') + '.00] zeile ' + i).join('\n');
        const hits = [
          { id: 1, trackName: 'Wanted Dead or Alive', artistName: 'Bon Jovi', syncedLyrics: sy(22), plainLyrics: lines(22) },
          { id: 2, trackName: 'Wanted Dead or Alive', artistName: 'Bon Jovi', plainLyrics: lines(48) },
          { id: 3, trackName: 'Wanted Dead or Alive', artistName: 'Bon Jovi', syncedLyrics: sy(47), plainLyrics: lines(47) }];
        const p = pickLrclib(hits, 'Bon Jovi', 'Wanted Dead or Alive');
        return { n: p.lyrics.split('\n').length, sync: !!p.lrc };
      });
      eq(r, { n: 47, sync: true });
      eq(pg.errs, []); await pg.context().close();
    });
  } finally { await b.close(); }
};
