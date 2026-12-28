import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  APPETIT, FRISCH, ORTE, PORTION, SCHLUCK, SCHWELLE, WASSER_SCHLUCK,
  kommtZumFrischen, naechsteTaetigkeit, selbstVersorgung, wegDauer, wirkung,
} from './verhalten.js';

const satt = { hunger: 80, durst: 80, napf: 50, moebel: new Set() };
const immer = (wert) => () => wert;

test('Rangfolge: krank schlägt alles, wenn es nichts zu fressen oder trinken gibt', () => {
  const t = naechsteTaetigkeit({ ...satt, krank: true, nacht: true, durst: 5, hunger: 5, napf: 0, wasser: 0 });
  assert.equal(t.art, 'liegen');
  assert.equal(t.blase, 'krank');
  assert.equal(naechsteTaetigkeit({ ...satt, krank: true }).art, 'liegen');
});

/* Vorher lag eine kranke Katze nur herum und rührte den vollen Napf nicht an –
   die Selbstheilung (zwölf Stunden gut versorgt) konnte so nie greifen. */
test('krank: sie trinkt und frisst trotzdem, wenn sie muss und etwas da ist', () => {
  const durstig = naechsteTaetigkeit({ ...satt, krank: true, durst: 10, wasser: 50 });
  assert.equal(durstig.art, 'trinken');
  assert.equal(durstig.blase, 'krank');
  const hungrig = naechsteTaetigkeit({ ...satt, krank: true, hunger: 10, napf: 30 });
  assert.equal(hungrig.art, 'fressen');
  assert.equal(hungrig.blase, 'krank');
});

/* Selbstversorgung: Fressen und Trinken auch ohne offenes Zimmer. */
test('selbstVersorgung: Durst vor Hunger, nur wenn nötig und etwas da ist', () => {
  assert.equal(selbstVersorgung({ ...satt }), null);
  assert.equal(selbstVersorgung({ ...satt, durst: 10, hunger: 10 }), 'trinken');
  assert.equal(selbstVersorgung({ ...satt, hunger: 10 }), 'fressen');
  assert.equal(selbstVersorgung({ ...satt, hunger: 10, napf: 0 }), null);
  assert.equal(selbstVersorgung({ ...satt, durst: 10, wasser: 0 }), null);
  assert.equal(selbstVersorgung({ ...satt, durst: 10, wasser: 0, moebel: new Set(['trinkbrunnen']) }), 'trinken');
  // leere Schale, aber Hunger und Futter: dann eben fressen
  assert.equal(selbstVersorgung({ ...satt, durst: 10, wasser: 0, hunger: 10 }), 'fressen');
  // krank und nachts gilt es genauso – Hunger kennt keine Uhrzeit
  assert.equal(selbstVersorgung({ ...satt, hunger: 10, krank: true, nacht: true }), 'fressen');
});

/*
  2.16.0 – wie eine echte Katze: sie wartet nicht, bis sie richtig hungrig
  ist. Steht etwas da und sie hat Appetit, frisst sie eine Portion. Gebettelt
  wird weiter erst ab SCHWELLE.
*/
test('Appetit: mit Futter im Napf frisst sie schon unter APPETIT, nicht erst hungrig', () => {
  assert.ok(APPETIT > SCHWELLE);
  assert.equal(selbstVersorgung({ ...satt, hunger: APPETIT - 1 }), 'fressen');
  assert.equal(selbstVersorgung({ ...satt, hunger: APPETIT }), null);
  assert.equal(selbstVersorgung({ ...satt, durst: APPETIT - 1 }), 'trinken');
  const happen = naechsteTaetigkeit({ ...satt, hunger: APPETIT - 1 });
  assert.equal(happen.art, 'fressen');
  assert.equal(happen.blase, null, 'ein Happen zwischendurch ist kein Notfall');
  assert.equal(naechsteTaetigkeit({ ...satt, hunger: SCHWELLE - 1 }).blase, 'hunger');
});

test('Appetit ohne Futter: sie bettelt erst, wenn sie wirklich Hunger hat', () => {
  const frei = naechsteTaetigkeit({ ...satt, hunger: APPETIT - 1, napf: 0 }, () => 0.5);
  assert.notEqual(frei.art, 'betteln');
  assert.equal(naechsteTaetigkeit({ ...satt, hunger: SCHWELLE - 1, napf: 0 }).art, 'betteln');
  const ohneWasser = naechsteTaetigkeit({ ...satt, durst: APPETIT - 1, wasser: 0 }, () => 0.5);
  assert.notEqual(ohneWasser.art, 'wasserLeer');
});

test('leere Schale, aber Futter da: erst fressen, dann vor der Schale warten', () => {
  assert.equal(naechsteTaetigkeit({ ...satt, durst: 10, wasser: 0, hunger: 30 }).art, 'fressen');
  assert.equal(naechsteTaetigkeit({ ...satt, durst: 10, wasser: 0 }).art, 'wasserLeer');
});

test('nachts: für einen Happen steht sie nicht auf, bei echtem Hunger schon', () => {
  assert.equal(naechsteTaetigkeit({ ...satt, nacht: true, hunger: APPETIT - 1 }).art, 'schlafen');
  assert.equal(naechsteTaetigkeit({ ...satt, nacht: true, hunger: SCHWELLE - 1 }).art, 'fressen');
  assert.equal(naechsteTaetigkeit({ ...satt, nacht: true, durst: SCHWELLE - 1, wasser: 50 }).art, 'trinken');
  // nichts da: weiterschlafen statt nachts betteln
  assert.equal(naechsteTaetigkeit({ ...satt, nacht: true, hunger: 5, napf: 0 }).art, 'schlafen');
});

test('frisch hingestellt: sie kommt sofort, ausser sie ist pappsatt', () => {
  assert.ok(FRISCH > APPETIT);
  assert.equal(kommtZumFrischen(FRISCH - 1), true);
  assert.equal(kommtZumFrischen(FRISCH), false);
  assert.equal(kommtZumFrischen(undefined), false);
});

test('Rangfolge: nachts schläft sie, in der Höhle, wenn es eine gibt', () => {
  assert.equal(naechsteTaetigkeit({ ...satt, nacht: true }).art, 'schlafen');
  assert.deepEqual(naechsteTaetigkeit({ ...satt, nacht: true, moebel: new Set(['kuschelhoehle']) }).ort, ORTE.hoehle);
  assert.deepEqual(naechsteTaetigkeit({ ...satt, nacht: true }).ort, ORTE.liegen);
});

test('Rangfolge: Durst vor Hunger', () => {
  const t = naechsteTaetigkeit({ ...satt, durst: SCHWELLE - 1, hunger: 5 });
  assert.equal(t.art, 'trinken');
  assert.deepEqual(t.ort, ORTE.wasser);
  assert.equal(t.blase, 'durst');
});

test('Hunger mit gefülltem Napf: sie geht fressen', () => {
  const t = naechsteTaetigkeit({ ...satt, hunger: 20 });
  assert.equal(t.art, 'fressen');
  assert.deepEqual(t.ort, ORTE.napf);
});

test('Hunger bei leerem Napf: sie setzt sich davor und wartet', () => {
  const t = naechsteTaetigkeit({ ...satt, hunger: 20, napf: 0 });
  assert.equal(t.art, 'betteln');
  assert.equal(t.blase, 'hunger');
});

test('freie Zeit: Kratzbaum nur, wenn einer dasteht', () => {
  const arten = new Set();
  for (let i = 0; i < 200; i += 1) arten.add(naechsteTaetigkeit(satt).art);
  assert.ok(!arten.has('kratzen'));
  const mit = new Set();
  for (let i = 0; i < 400; i += 1) mit.add(naechsteTaetigkeit({ ...satt, moebel: new Set(['kratzbaum']) }).art);
  assert.ok(mit.has('kratzen'));
});

test('freie Zeit: Bummeln bleibt auf dem Boden', () => {
  for (const z of [0, 0.3, 0.6, 0.9999]) {
    // erster Wurf wählt die Tätigkeit, die nächsten den Ort
    let n = 0;
    const zufall = () => (n++ === 0 ? 0.45 : z);
    const t = naechsteTaetigkeit(satt, zufall);
    if (t.art !== 'bummeln') continue;
    assert.ok(t.ort.x >= 180 && t.ort.x <= 960, `x ${t.ort.x}`);
    assert.ok(t.ort.y >= 568 && t.ort.y <= 680, `y ${t.ort.y}`);
  }
});

test('Wirkung: Fressen leert den Napf um genau das Gefressene', () => {
  assert.deepEqual(wirkung('fressen', { hunger: 20, napf: 100 }), { hunger: PORTION, napf: -PORTION });
  // nie mehr, als im Napf ist
  assert.deepEqual(wirkung('fressen', { hunger: 20, napf: 10 }), { hunger: 10, napf: -10 });
  // nie über satt hinaus
  assert.deepEqual(wirkung('fressen', { hunger: 90, napf: 100 }), { hunger: 10, napf: -10 });
  assert.deepEqual(wirkung('fressen', { hunger: 100, napf: 100 }), {});
});

test('Wirkung: Trinken stillt Durst, Bummeln ändert nichts', () => {
  assert.ok(wirkung('trinken', {}).durst > 0);
  assert.deepEqual(wirkung('bummeln', {}), {});
});

test('Wegdauer wächst mit der Strecke, nie unter einer Sekunde', () => {
  assert.equal(wegDauer({ x: 0, y: 0 }, { x: 0, y: 0 }), 1000);
  assert.ok(wegDauer({ x: 0, y: 600 }, { x: 900, y: 600 }) > wegDauer({ x: 0, y: 600 }, { x: 300, y: 600 }));
});

test('Zufall kommt von aussen – gleiche Würfe, gleiche Wahl', () => {
  const a = naechsteTaetigkeit(satt, immer(0.1));
  const b = naechsteTaetigkeit(satt, immer(0.1));
  assert.deepEqual(a, b);
});

test('muss mal: mit Platz im Klo geht sie aufs Klo', () => {
  const t = naechsteTaetigkeit({ ...satt, mussMal: true, kloPlatz: true, moebel: new Set(['katzenklo']) });
  assert.equal(t.art, 'klo');
  assert.deepEqual(t.ort, ORTE.klo);
});

test('muss mal: ohne Klo oder bei vollem Klo macht sie irgendwo hin', () => {
  assert.equal(naechsteTaetigkeit({ ...satt, mussMal: true, kloPlatz: false }, immer(0.3)).art, 'haeufchen');
  const voll = naechsteTaetigkeit({ ...satt, mussMal: true, kloPlatz: false, moebel: new Set(['katzenklo']) }, immer(0.3));
  assert.equal(voll.art, 'haeufchen');
  assert.ok(voll.ort, 'sie läuft dafür an eine Stelle');
});

test('muss mal: Durst und Hunger gehen vor, krank und Nacht sowieso', () => {
  assert.equal(naechsteTaetigkeit({ ...satt, mussMal: true, durst: 10 }).art, 'trinken');
  assert.equal(naechsteTaetigkeit({ ...satt, mussMal: true, hunger: 10 }).art, 'fressen');
  assert.equal(naechsteTaetigkeit({ ...satt, mussMal: true, nacht: true }).art, 'schlafen');
});

test('wirkung: Klo und Häufchen melden einen Gang', () => {
  assert.deepEqual(wirkung('klo', satt), { gang: true });
  assert.deepEqual(wirkung('haeufchen', satt), { gang: true });
});

test('wirkung: Sonnenbad (viertes Herz) bringt am Fenster dreimal so viel Laune', () => {
  assert.equal(wirkung('fenster', satt).laune * 3, wirkung('fenster', { ...satt, sonnenbad: true }).laune);
});

test('freie Zeit (2.3.0): sie putzt sich, streckt sich und gähnt – ohne dafür zu laufen', () => {
  const arten = new Set();
  for (let i = 0; i < 400; i += 1) arten.add(naechsteTaetigkeit(satt, () => (i % 97) / 97).art);
  for (const a of ['putzen', 'strecken', 'gaehnen']) assert.ok(arten.has(a), `${a} fehlt`);
  for (const a of ['putzen', 'strecken', 'gaehnen']) {
    let t;
    for (let i = 0; i < 97 && t?.art !== a; i += 1) t = naechsteTaetigkeit(satt, () => i / 97);
    assert.equal(t.ort, null, `${a} bleibt am Platz`);
  }
});

test('2.4.0: Regal, Katzengras und Ball nur, wenn sie im Zimmer sind', () => {
  const ohne = new Set();
  for (let i = 0; i < 200; i += 1) ohne.add(naechsteTaetigkeit(satt, () => i / 200).art);
  for (const a of ['regal', 'knabbern', 'ball']) assert.ok(!ohne.has(a), `${a} ohne Möbel`);

  const mit = { ...satt, moebel: new Set(['wandregal', 'katzengras', 'ball']), ball: { x: 700, y: 640 } };
  const arten = new Set();
  for (let i = 0; i < 200; i += 1) arten.add(naechsteTaetigkeit(mit, () => i / 200).art);
  for (const a of ['regal', 'knabbern', 'ball']) assert.ok(arten.has(a), `${a} fehlt`);
});

test('2.4.0: zum Ball läuft sie dorthin, wo er gerade liegt', () => {
  const mit = { ...satt, moebel: new Set(['ball']), ball: { x: 700, y: 640 } };
  let t;
  for (let i = 0; i < 200 && t?.art !== 'ball'; i += 1) t = naechsteTaetigkeit(mit, () => i / 200);
  assert.equal(t.ort.y, 640);
  assert.ok(Math.abs(t.ort.x - 700) <= 60, 'neben dem Ball');
});

test('2.4.0: Wirkung – Regal und Knabbern heben die Laune, der Ball rollt weg', () => {
  assert.ok(wirkung('regal', satt).laune > 0);
  assert.ok(wirkung('knabbern', satt).laune > 0);
  assert.equal(wirkung('ball', satt).ball, true);
  assert.ok(wirkung('ball', satt).laune > 0);
});

test('2.5.0: leere Wasserschale – sie wartet durstig davor, statt ins Leere zu trinken', () => {
  const t = naechsteTaetigkeit({ ...satt, durst: 10, wasser: 0 });
  assert.equal(t.art, 'wasserLeer');
  assert.equal(t.blase, 'durst');
  assert.deepEqual(t.ort, ORTE.wasser);
});

test('2.5.0: mit Trinkbrunnen gibt es immer Wasser', () => {
  const t = naechsteTaetigkeit({ ...satt, durst: 10, wasser: 0, moebel: new Set(['trinkbrunnen']) });
  assert.equal(t.art, 'trinken');
});

test('2.5.0: Trinken leert die Schale um einen Schluck, der Brunnen nicht', () => {
  assert.deepEqual(wirkung('trinken', { ...satt, wasser: 80 }), { durst: SCHLUCK, wasser: -WASSER_SCHLUCK });
  assert.deepEqual(wirkung('trinken', { ...satt, wasser: 80, moebel: new Set(['trinkbrunnen']) }), { durst: SCHLUCK });
  assert.deepEqual(wirkung('wasserLeer', satt), {});
});

test('2.7.0: neue Tätigkeiten – Schwanzjagd, Rennanfall, Treteln, Fliege, Fensterbank', () => {
  const arten = new Set();
  for (let i = 0; i < 500; i += 1) arten.add(naechsteTaetigkeit(satt, () => (i % 499) / 499).art);
  for (const a of ['schwanzjagd', 'rennen', 'treteln', 'fliege', 'fensterbank']) assert.ok(arten.has(a), `${a} fehlt`);
});

test('2.7.0: Rennanfall ist schnell und führt quer durchs Zimmer', () => {
  let t;
  for (let i = 0; i < 500 && t?.art !== 'rennen'; i += 1) t = naechsteTaetigkeit(satt, () => i / 500);
  assert.equal(t.schnell, true);
  assert.ok(t.ort);
});

test('2.7.0: Fensterbank – oben auf dem Sims, zum Fenster gewandt', () => {
  let t;
  for (let i = 0; i < 500 && t?.art !== 'fensterbank'; i += 1) t = naechsteTaetigkeit(satt, () => i / 500);
  assert.deepEqual(t.ort, ORTE.fensterbank);
  assert.ok(ORTE.fensterbank.y < 320);
});

test('2.7.0: Sonnenfleck nur, wenn die Sonne scheint', () => {
  const ohne = new Set();
  for (let i = 0; i < 500; i += 1) ohne.add(naechsteTaetigkeit(satt, () => i / 500).art);
  assert.ok(!ohne.has('sonnen'));
  const mit = new Set();
  for (let i = 0; i < 500; i += 1) mit.add(naechsteTaetigkeit({ ...satt, sonne: true }, () => i / 500).art);
  assert.ok(mit.has('sonnen'));
});

test('2.7.0: Wirkungen der neuen Tätigkeiten heben die Laune', () => {
  for (const a of ['schwanzjagd', 'rennen', 'treteln', 'fliege', 'fensterbank', 'sonnen']) {
    assert.ok(wirkung(a, satt).laune > 0, a);
  }
});

test('2.9.0: Karton, Aquarium, Teppich – nur mit dem Möbel, jeweils dort', () => {
  const ohne = new Set();
  for (let i = 0; i < 600; i += 1) ohne.add(naechsteTaetigkeit(satt, () => i / 600).art);
  for (const a of ['karton', 'fische', 'raekeln']) assert.ok(!ohne.has(a), a);
  const mit = { ...satt, moebel: new Set(['karton', 'aquarium', 'teppich']) };
  const gesehen = {};
  for (let i = 0; i < 600; i += 1) {
    const t = naechsteTaetigkeit(mit, () => i / 600);
    gesehen[t.art] = t;
  }
  assert.deepEqual(gesehen.karton.ort, ORTE.karton);
  assert.deepEqual(gesehen.fische.ort, ORTE.aquarium);
  assert.deepEqual(gesehen.raekeln.ort, ORTE.teppich);
  for (const a of ['karton', 'fische', 'raekeln']) assert.ok(wirkung(a, satt).laune > 0, a);
});

test('2.10.0: Miauen, Kopf schief, Lauern, Wälzen und Luftsprung kommen in der freien Zeit vor', () => {
  const lage = { hunger: 90, durst: 90, napf: 50, moebel: new Set() };
  const gesehen = new Set();
  for (let i = 0; i < 400; i += 1) {
    let n = i;
    gesehen.add(naechsteTaetigkeit(lage, () => { n = (n * 9301 + 49297) % 233280; return n / 233280; }).art);
  }
  for (const art of ['miauen', 'kopfschief', 'lauern', 'waelzen', 'luftsprung']) assert.ok(gesehen.has(art), art);
});

test('2.10.0: Lauern, Wälzen, Luftsprung heben die Laune; Schnattern am Fenster ein wenig', () => {
  for (const art of ['lauern', 'waelzen', 'luftsprung']) assert.equal(wirkung(art, {}).laune, 2, art);
  assert.equal(wirkung('schnattern', {}).laune, 1);
  assert.deepEqual(wirkung('miauen', {}), {});
  assert.deepEqual(wirkung('kopfschief', {}), {});
});
