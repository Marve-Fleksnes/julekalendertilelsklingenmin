// Kjøres av GitHub Actions hver morgen i desember (og ved hver publisering).
// Lager nokler.json med nøklene til lukene som er åpne (eller åpner innen en time).
// Nøklene regnes ut fra GitHub-hemmeligheten ADMIN_PASSORD – samme oppskrift som i assets/krypto.js.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const AAR = 2026, ANTALL = 24, APNER_UTC = 5, ITER = 150000;
const TIDLIG_MS = 60 * 60 * 1000; // nøkkelen legges ut inntil 1 time før – siden selv holder luka låst til 06:00

const pw = (process.env.ADMIN_PASSORD || '').trim().normalize('NFC');
const naa = process.env.TEST_NAA ? Date.parse(process.env.TEST_NAA) : Date.now();
const ut = { generert: new Date(naa).toISOString(), fingeravtrykk: null, nokler: {} };

if (!pw) {
  console.log('⚠️  Fant ikke hemmeligheten ADMIN_PASSORD. Ingen luker kan åpnes før den er lagt inn (se LES-MEG.md).');
} else {
  const S = crypto.pbkdf2Sync(pw, 'julekalender:admin:v1', ITER, 32, 'sha256');
  ut.fingeravtrykk = crypto.createHmac('sha256', S).update('fingerprint').digest('hex').slice(0, 16);
  for (let n = 1; n <= ANTALL; n++) {
    const apner = Date.UTC(AAR, 11, n, APNER_UTC, 0, 0);
    if (naa >= apner - TIDLIG_MS) {
      ut.nokler[n] = crypto.createHmac('sha256', S).update('luke-' + n).digest('base64');
    }
  }
  console.log(`🎄 Fingeravtrykk ${ut.fingeravtrykk}. Luker med nøkkel: ${Object.keys(ut.nokler).join(', ') || 'ingen ennå'}`);
}
const utfil = process.argv[2] || 'nokler.json';
fs.writeFileSync(utfil, JSON.stringify(ut));

// Tidslås: nøkkelen til HVER luke krypteres mot drand-runden kl. 06:00 den dagen.
// Da trengs ingen GitHub-jobb om morgenen – nettleseren henter drand-signaturen selv
// når klokka har passert 06:00, og før det er det matematisk umulig å låse opp.
if (pw) {
  if (!globalThis.crypto) globalThis.crypto = crypto.webcrypto;
  const B = createRequire(import.meta.url)('./tidslas-node.cjs');
  const INFO = B.defaultChainInfo;
  const klient = { options: {}, chain: () => ({ info: async () => INFO }) };
  const S = crypto.pbkdf2Sync(pw, 'julekalender:admin:v1', ITER, 32, 'sha256');
  const tl = { kjede: INFO.hash, runder: {}, chiffer: {} };
  for (let n = 1; n <= ANTALL; n++) {
    const apner = Date.UTC(AAR, 11, n, APNER_UTC, 0, 0);
    let runde = B.roundAt(apner, INFO); if (B.roundTime(INFO, runde) < apner) runde++;
    const K = crypto.createHmac('sha256', S).update('luke-' + n).digest();
    tl.runder[n] = runde;
    tl.chiffer[n] = await B.timelockEncrypt(runde, B.Buffer.from(K), klient);
  }
  fs.writeFileSync(path.join(path.dirname(utfil), 'tidslas.json'), JSON.stringify(tl));
  console.log('⏳ Tidslås laget for alle ' + ANTALL + ' luker (åpner kl. 06:00 via drand).');
}
