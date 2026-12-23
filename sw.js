// Il sito online contiene solo file cifrati (cartella d/, nomi senza senso). Qui si aprono con le chiavi tenute sul dispositivo.
// Funziona anche senza rete: app e miniature subito, foto grandi dopo averle viste una volta.
const CACHE = "armadio-070e29af96";
const CHIARI = ["./", "manifest.webmanifest", "hanken.woff2", "icona-192.png", "icona-180.png", "icona-512.png"];
const BASE = ["d/37ddd64a58a72cb8bf9be084700c8771", "d/8433d40df6548f1605bb973d85824596", "d/75f316a8dd6b54895ae4ce8a064dac27", "d/3d20b44c6ca1eacd9271c738331bd061", "d/0b584de7791acc704cb262882c570b9c", "d/ca3df928efafef356590fb413d422f8b", "d/12e52af7c4490eaa7444812639a96d16", "d/2d88dd37bb7ca17a160f57713e0e8183", "d/8936ad5434d8f3c9d875783ced259cb4", "d/112eee1c46fcc9eef30b07a204b3ae70", "d/d187ef5b1bbe22045a3122a0df5cabcc", "d/c9ae45ac46793ebed7d595f0a48bfa16", "d/ccd3f65bc177a78a48d48a4802d7328b", "d/a689c697a5fcd35761afd91fc05c15c5", "d/2c4636e2449dce63ee6c4cfb9a989c60", "d/9ea7031e63bec58a9cb3344bdaa1239b", "d/0c5915ea10a1ea8cc91f71874a1b9ea6", "d/3b44eabfdedac2bf30260dc7b312137d", "d/669d37e2d398232f7d3f6eb4f3376171", "d/0086a61f342297f67841a821e9317eac", "d/e72998004f24aaeb3197d283b5e7674b", "d/f2eca7416329a205b7555b969e346b95", "d/2e8d9e33584c9feb44b26a5c645ac1ce", "d/eaa57fdd52dd5496cb7cda141aa6f8e5", "d/ca830d7970f771179d5b41bb912375cc", "d/191798cf6c990cedd570c71eed538c1d", "d/df2570e8b8e826bf7d398b9e227f8050", "d/b5d41bb569833d5bcdcfe7671878f976", "d/3d21c957a893152d69142e45e7381e34", "d/db6d82bd83895f17b7c1e7040842439e", "d/06dde9c348d767a3c7896e465f94b0d9", "d/1f24d69003d927a0906c97c8235fdfc1", "d/a71e194895fff5eca0517e7f31afb802", "d/0ed66ebbbb132a0de4f3e7fe0109513d", "d/f71a32023c8c4fc879a0d666e4074e86", "d/6f66e83695894741cd72dfde48604b7c", "d/abd8ec189d39a658cfe83684fa27c2b7", "d/8eec8f99a9294d110b9ec7c2eeba7eae", "d/e33e9765d83163fa46170336e3d68ca4", "d/4b62a97be6235e188897c70dee0820db", "d/bf364f9f6ff7bbd68b5ff4ceac9f28ce", "d/5805a96a6167e876ea68bf7669d2b107", "d/ef57e0de9d889bccba0dd7836084ea8a"];
const txt = (s) => new TextEncoder().encode(s);
let K = null;
const db = () => new Promise((ok, no) => { const r = indexedDB.open("armadio", 1); r.onupgradeneeded = () => r.result.createObjectStore("k"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function chiavi() {
  if (K) return K;
  const d = await db();
  K = await new Promise((ok) => { const r = d.transaction("k").objectStore("k").get("chiavi"); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); });
  d.close(); return K;
}
const url = (p) => new URL(p, self.registration.scope).href;
async function preso(p) {
  const c = await caches.open(CACHE), u = url(p), gia = await c.match(u);
  if (gia) return gia;
  const r = await fetch(u, {cache: "no-cache"}); if (!r.ok) throw new Error(r.status);
  await c.put(u, r.clone()); return r;
}
async function apri(p) {
  const k = await chiavi(); if (!k) throw new Error("chiuso");
  const n = [...new Uint8Array(await crypto.subtle.sign("HMAC", k.mac, txt("nome:" + p)))].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
  const b = new Uint8Array(await (await preso("d/" + n)).arrayBuffer());
  const tipo = p.endsWith(".html") ? "text/html;charset=utf-8" : "image/webp";
  return new Response(await crypto.subtle.decrypt({name: "AES-GCM", iv: b.subarray(0, 12), additionalData: txt(p)}, k.aes, b.subarray(12)), {headers: {"content-type": tipo}});
}
self.addEventListener("install", (e) => { e.waitUntil(installa()); self.skipWaiting(); });
// GitHub ogni tanto risponde 503: si riprova, e una miniatura mancante si prendera' quando serve
async function installa() {
  const c = await caches.open(CACHE), coda = [...CHIARI, ...BASE], serve = new Set(["./", BASE[0]]);
  const uno = async (p) => {
    for (let n = 0; n < 4; n++) {
      try { const r = await fetch(new Request(url(p), {cache: "reload"})); if (r.ok) return await c.put(url(p), r); } catch {}
      await new Promise((k) => setTimeout(k, 600 * (n + 1)));
    }
    if (serve.has(p)) throw new Error("manca " + p);
  };
  await Promise.all([0, 1, 2, 3].map(async () => { while (coda.length) await uno(coda.shift()); }));
}
// cancella solo le proprie versioni vecchie: lo stesso indirizzo github.io ospita anche altri siti
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("armadio-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || !u.href.startsWith(self.registration.scope)) return;
  const p = decodeURIComponent(u.href.slice(self.registration.scope.length).split(/[?#]/)[0]);
  if (e.request.mode === "navigate") { if (p === "" || p === "index.html") { K = null; e.respondWith(apri("app.html").catch(() => preso("./"))); } return; }
  // senza rete, una foto grande mai vista diventa la sua miniatura
  if (/^(img|big|t)\/[\w-]+\.webp$/.test(p)) e.respondWith(apri(p).catch(() => apri(p.replace(/^(img|big)\//, "t/"))).catch(() => Response.error()));
  else if (CHIARI.includes(p)) e.respondWith(preso(p));
});
