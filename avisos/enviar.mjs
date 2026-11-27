// Alerta Confluencia · manda los avisos a los celulares cuando cambia alerta.json.
// Lo ejecuta GitHub Actions (.github/workflows/avisos.yml). Necesita tres secretos:
// VAPID_PUBLIC, VAPID_PRIVATE y FIREBASE_SERVICE_ACCOUNT.
import fs from "node:fs";
import { execSync } from "node:child_process";
import webpush from "web-push";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { planEnvio, ORD } from "./logica.mjs";

const leer = (t) => { try { return JSON.parse(t); } catch { return null; } };
const resumen = [];
const anotar = (l) => { console.log(l); resumen.push(l); };
const terminar = (code) => {
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, "## Avisos de Alerta Confluencia\n\n" + resumen.map((l) => "- " + l).join("\n") + "\n");
  process.exit(code);
};

const cur = leer(fs.readFileSync("alerta.json", "utf8"));
if (!cur) { anotar("alerta.json tiene un error de formato: no se mandó nada."); terminar(1); }
let prev = null;
try { prev = leer(execSync("git show HEAD~1:alerta.json", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })); } catch { /* primer cambio */ }
const forzar = process.env.FORZAR === "true";
const REG = JSON.parse(fs.readFileSync(new URL("./regiones.json", import.meta.url), "utf8"));
const conocidas = new Set(REG.flatMap((g) => g[2].map((l) => l[1])));
const plan = planEnvio(prev, cur, REG, forzar);
const claves = Object.keys(plan);
if (!claves.length) { anotar("El cambio no modifica la alerta de ninguna localidad: no hace falta avisar."); terminar(0); }
anotar("Localidades a avisar: " + claves.map((c) => c || "(sin localidad)").join(", ") + (forzar ? " (envío de prueba)" : ""));

const { VAPID_PUBLIC, VAPID_PRIVATE, FIREBASE_SERVICE_ACCOUNT } = process.env;
if (!VAPID_PUBLIC || !VAPID_PRIVATE || !FIREBASE_SERVICE_ACCOUNT) {
  anotar("Faltan secretos en GitHub (VAPID_PUBLIC, VAPID_PRIVATE o FIREBASE_SERVICE_ACCOUNT). Revisá Settings → Secrets and variables → Actions.");
  terminar(1);
}
const [owner, repo] = (process.env.GITHUB_REPOSITORY || "climamundial/alerta-confluencia").split("/");
webpush.setVapidDetails(`https://${owner.toLowerCase()}.github.io/${repo}/`, VAPID_PUBLIC.trim(), VAPID_PRIVATE.trim());
const sa = leer(FIREBASE_SERVICE_ACCOUNT);
if (!sa) { anotar("El secreto FIREBASE_SERVICE_ACCOUNT no es un JSON válido. Pegá el archivo completo que bajaste de Firebase."); terminar(1); }
initializeApp({ credential: cert(sa) });
const db = getFirestore();

const snap = await db.collection("subs").get();
let enviados = 0, borrados = 0, fallas = 0, sinCambio = 0;
const trabajos = [];
for (const doc of snap.docs) {
  const s = doc.data();
  const clave = conocidas.has(s.loc) ? s.loc : "";
  const aviso = plan[clave];
  if (!aviso) { sinCambio++; continue; }
  trabajos.push({ doc, s, aviso });
}
async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) await fn(items[i++]); }));
}
await pool(trabajos, 40, async (trabajo) => {
  const { doc, s, aviso } = trabajo;
  try {
    await webpush.sendNotification(
      { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
      JSON.stringify(aviso),
      { TTL: 6 * 3600, urgency: ORD.indexOf(aviso.k) >= 4 ? "high" : "normal", topic: "alerta" },
    );
    enviados++;
  } catch (e) {
    if (e.statusCode === 404 || e.statusCode === 410) { await doc.ref.delete().catch(() => {}); borrados++; trabajo.borrado = true; }
    else { fallas++; if (fallas <= 5) console.log("Falla", e.statusCode || "", String(e.body || e.message).slice(0, 200)); }
  }
});
anotar(`Celulares registrados: ${snap.size}. Avisos enviados: ${enviados}. Sin cambios para su zona: ${sinCambio}. Ya no existen (borrados): ${borrados}. Fallas: ${fallas}.`);

// Alerta roja u orden de evacuación: un recordatorio 90 segundos después, para que nadie la pase por alto.
const graves = trabajos.filter((t) => (t.aviso.k === "roj" || t.aviso.k === "e") && !t.borrado);
if (graves.length) {
  await new Promise((r) => setTimeout(r, Number(process.env.ESPERA_RECORDATORIO || 90000)));
  let rec = 0;
  await pool(graves, 40, async ({ s, aviso }) => {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify({ ...aviso, title: "🔁 RECORDATORIO · " + aviso.title }),
        { TTL: 3 * 3600, urgency: "high", topic: "alerta" },
      );
      rec++;
    } catch { /* ya se contó en el primer envío */ }
  });
  anotar(`Recordatorios de alerta roja o evacuación enviados: ${rec}.`);
}
terminar(0);
