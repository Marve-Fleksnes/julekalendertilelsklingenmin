/* Julekalender – felles innstillinger og kryptering (brukes av både kalenderen og admin).
   Samme oppskrift finnes i verktoy/lag-nokler.mjs som GitHub kjører hver morgen.
   IKKE endre tallene her etter at du har publisert, da passer ikke nøklene lenger. */

const KAL = {
  AAR: 2026,          // året kalenderen gjelder for
  ANTALL: 24,         // antall luker
  APNER_UTC: 5,       // kl. 05:00 UTC = kl. 06:00 norsk vintertid
  ITER: 150000,       // PBKDF2-runder
  // Tidspunktet luke n åpner (millisekunder, UTC)
  apner(n) { return Date.UTC(this.AAR, 11, n, this.APNER_UTC, 0, 0); },
  filnavn(n) { return 'data/luker/luke-' + String(n).padStart(2, '0') + '.bin'; }
};

const Krypto = (() => {
  const enc = new TextEncoder();
  const dec = new TextDecoder();

  function sammen(...deler) {
    const len = deler.reduce((s, d) => s + d.length, 0);
    const ut = new Uint8Array(len); let o = 0;
    for (const d of deler) { ut.set(d, o); o += d.length; }
    return ut;
  }
  function tilB64(bytes) {
    let s = ''; const bit = 0x8000;
    for (let i = 0; i < bytes.length; i += bit) s += String.fromCharCode.apply(null, bytes.subarray(i, i + bit));
    return btoa(s);
  }
  function fraB64(b64) {
    const s = atob(b64); const u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return u;
  }
  const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');

  async function pbkdf2(tekst, salt) {
    const k = await crypto.subtle.importKey('raw', enc.encode(tekst), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: KAL.ITER, hash: 'SHA-256' }, k, 256);
    return new Uint8Array(bits);
  }
  async function hmac(nokkel, melding) {
    const k = await crypto.subtle.importKey('raw', nokkel, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(melding)));
  }
  async function sha(...deler) {
    return new Uint8Array(await crypto.subtle.digest('SHA-256', sammen(...deler)));
  }
  async function aes(nokkel) {
    return crypto.subtle.importKey('raw', nokkel, 'AES-GCM', false, ['encrypt', 'decrypt']);
  }
  async function krypter(nokkel, data) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(nokkel), data));
    return sammen(iv, ct);
  }
  async function dekrypter(nokkel, data) {
    const iv = data.subarray(0, 12);
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await aes(nokkel), data.subarray(12)));
  }

  const normKode = s => String(s).trim().toLowerCase().normalize('NFC');
  const normPassord = s => String(s).trim().normalize('NFC');

  return {
    tilB64, fraB64, hex,
    // Nøkkel fra kjærestens kode
    kodeNokkel: kode => pbkdf2(normKode(kode), 'julekalender:kode:v1'),
    // Hovednøkkel fra admin-passordet (samme som GitHub-hemmeligheten ADMIN_PASSORD)
    adminNokkel: pw => pbkdf2(normPassord(pw), 'julekalender:admin:v1'),
    // Dagens luke-nøkkel (det er denne GitHub slipper ut hver morgen)
    lukeNokkel: (S, n) => hmac(S, 'luke-' + n),
    fingeravtrykk: async S => hex(await hmac(S, 'fingerprint')).slice(0, 16),
    // Endelig nøkkel for luka = luke-nøkkel + kode
    innholdsNokkel: (K, C) => sha(K, C),
    globalNokkel: C => sha(enc.encode('global'), C),
    krypter, dekrypter,
    krypterJSON: async (nokkel, obj) => krypter(nokkel, enc.encode(JSON.stringify(obj))),
    dekrypterJSON: async (nokkel, bytes) => JSON.parse(dec.decode(await dekrypter(nokkel, bytes))),
    krypterTekst: async (nokkel, t) => krypter(nokkel, enc.encode(t)),
    dekrypterTekst: async (nokkel, bytes) => dec.decode(await dekrypter(nokkel, bytes))
  };
})();
