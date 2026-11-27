// Alerta Confluencia · decide a qué localidades avisar cuando cambia alerta.json.
// Usa las mismas reglas que la app: localidad > región > general, "" = igual que arriba, vence opcional.

export const ORD = ["normal", "met", "bla", "ver", "ama", "roj", "e"];
export const NOM = {
  met: "Alerta meteorológica", bla: "Alerta blanca", ver: "Alerta verde",
  ama: "Alerta amarilla", roj: "Alerta roja", e: "Orden de evacuación",
};
export const EMO = { met: "🔵", bla: "⚪", ver: "🟢", ama: "🟡", roj: "🔴", e: "⛔" };
const TEXTO = {
  met: "Mantenete informado. Tocá para ver qué hacer.",
  bla: "Mantenete informado. Tocá para ver qué hacer.",
  ver: "Revisá tu plan y la mochila. Tocá para ver qué hacer.",
  ama: "Prepará la mochila y la salida. Tocá para ver qué hacer.",
  roj: "Prepará la salida ahora. Tocá para ver qué hacer.",
  e: "Salí ya hacia la zona alta. Tocá para ver qué hacer.",
};

export function slug(x) {
  return String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
export function norm(k) {
  k = slug(k);
  const m = { meteorologica: "met", blanca: "bla", verde: "ver", amarilla: "ama", roja: "roj", evacuacion: "e", "orden-de-evacuacion": "e" };
  return m[k] || (ORD.includes(k) ? k : "normal");
}
function pick(o, key) {
  if (!o || !key || o[key] == null || o[key] === "") return null;
  const v = o[key];
  return typeof v === "object" ? v : { color: v };
}
export function efectivo(d, regSlug, locSlug, ahora = Date.now()) {
  const nada = { k: "normal", msg: "", sim: false, src: "" };
  if (!d) return nada;
  if (d.vence && Date.parse(d.vence) < ahora) return nada;
  let h = pick(d.localidades, locSlug), src = "loc";
  if (!h) { h = pick(d.regiones, regSlug); src = "reg"; }
  if (!h) { h = pick(d, "general"); src = "gen"; }
  if (!h) return nada;
  return { k: norm(h.color), msg: String(h.mensaje || d.mensaje || ""), sim: !!d.simulacro, src };
}

// Devuelve { slugLocalidad: aviso } para las localidades a las que hay que avisar.
// La clave "" es para quien no eligió localidad (ve solo la alerta general).
export function planEnvio(prev, cur, REG, forzar = false, ahora = Date.now()) {
  const out = {};
  const decidir = (clave, nombreLoc, nombreReg, rs, ls) => {
    const a = efectivo(prev, rs, ls, ahora), b = efectivo(cur, rs, ls, ahora);
    const donde = b.src === "loc" ? nombreLoc : b.src === "reg" ? nombreReg : "Neuquén y Río Negro";
    const cambio = a.k !== b.k || a.msg !== b.msg || a.sim !== b.sim;
    if (b.k !== "normal" && (cambio || forzar)) {
      out[clave] = { title: EMO[b.k] + " " + (b.sim ? "SIMULACRO · " : "") + NOM[b.k] + " en " + donde, body: b.msg || TEXTO[b.k], k: b.k, sim: b.sim, url: "./#emergencia" };
    } else if (b.k === "normal" && a.k !== "normal" && !forzar) {
      out[clave] = { title: "✅ Terminó la alerta en " + (nombreLoc || "tu zona"), body: "Seguí atento a lo que informe Defensa Civil.", k: "normal", sim: a.sim, url: "./#inicio" };
    }
  };
  for (const [rn, rs, locs] of REG) for (const [ln, ls] of locs) decidir(ls, ln, rn, rs, ls);
  decidir("", "", "", "", "");
  return out;
}
