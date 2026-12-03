"use strict";

/* ---------- Utilitaires ---------- */
const $ = (s, r = document) => r.querySelector(s);
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v);
  }
  el.append(...kids);
  return el;
}
function toast(msg, isError = false) {
  const t = h("div", { class: "toast" + (isError ? " err" : "") }, msg);
  $("#toasts").append(t);
  setTimeout(() => t.remove(), 2600);
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast("Copié dans le presse-papiers");
  } catch {
    toast("Copie impossible : sélectionnez le texte et utilisez Ctrl+C.", true);
  }
}
const clamp = (v, min, max, def) => Math.min(max, Math.max(min, parseInt(v, 10) || def));

/* ---------- Fonctions des outils (pures, faciles à tester) ---------- */
const jsonParse = (s) => {
  if (!s.trim()) throw new Error("Entrez du JSON à traiter.");
  try { return JSON.parse(s); } catch (e) { throw new Error("JSON invalide. " + e.message); }
};
const b64enc = (s) => {
  let bin = "";
  new TextEncoder().encode(s).forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
};
const b64dec = (s) => {
  try {
    const bin = atob(s.trim());
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  } catch { throw new Error("Texte Base64 invalide."); }
};
const words = (s) => s.replace(/([a-zà-ÿ0-9])([A-Z])/g, "$1 $2").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
const lines = (s) => s.split(/\r\n|\r|\n/);
const fmtDate = (d) => `UTC : ${d.toISOString()}\nLocal : ${d.toLocaleString("fr-FR", { dateStyle: "full", timeStyle: "medium" })}`;
const LW = "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat".split(" ");
const sentence = () => {
  const w = Array.from({ length: 8 + Math.floor(Math.random() * 8) }, () => LW[Math.floor(Math.random() * LW.length)]);
  w[0] = cap(w[0]);
  return w.join(" ") + ".";
};

/* ---------- Registre des outils : ajouter un outil = ajouter un objet ici ---------- */
const TOOLS = [
  { id: "json", name: "Formateur JSON", cat: "Développement", desc: "Formatez, minifiez et validez du JSON.", placeholder: '{"nom":"DevToolkit"}',
    actions: [["Formater", (s) => JSON.stringify(jsonParse(s), null, 2)], ["Minifier", (s) => JSON.stringify(jsonParse(s))], ["Valider", (s) => (jsonParse(s), "✓ JSON valide")]] },
  { id: "base64", name: "Base64", cat: "Développement", desc: "Encodez et décodez du texte (UTF-8, accents inclus).", placeholder: "Votre texte…",
    actions: [["Encoder", b64enc], ["Décoder", b64dec]] },
  { id: "uuid", name: "Générateur d’UUID", cat: "Développement", desc: "Générez des UUID v4 aléatoires.", single: true, inputmode: "numeric", label: "Nombre d’UUID (1 à 50)", placeholder: "Nombre d’UUID (1 à 50)",
    actions: [["Générer", (s) => {
      if (!crypto.randomUUID) throw new Error("Votre navigateur ne gère pas la génération d’UUID.");
      return Array.from({ length: clamp(s, 1, 50, 1) }, () => crypto.randomUUID()).join("\n");
    }]] },
  { id: "url", name: "Encodeur d’URL", cat: "Développement", desc: "Encodez ou décodez une URL ou un paramètre.", placeholder: "https://exemple.fr/?q=café & thé",
    actions: [["Encoder", encodeURIComponent], ["Décoder", (s) => { try { return decodeURIComponent(s); } catch { throw new Error("Séquence % invalide."); } }]] },
  { id: "html", name: "Entités HTML", cat: "Développement", desc: "Échappez ou décodez les caractères spéciaux HTML.", placeholder: "<p>Tom & \"Jerry\"</p>",
    actions: [["Encoder", (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;")],
      ["Décoder", (s) => { const t = document.createElement("textarea"); t.innerHTML = s; return t.value; }]] },
  { id: "time", name: "Convertisseur de timestamp", cat: "Développement", desc: "Timestamp Unix ↔ date lisible.", single: true, label: "Timestamp ou date", placeholder: "1767225600 ou 2026-01-01T00:00:00Z",
    actions: [["Timestamp → date", (s) => {
      if (!/^-?\d+(\.\d+)?$/.test(s.trim())) throw new Error("Entrez un nombre (secondes ou millisecondes).");
      const n = Number(s), d = new Date(Math.abs(n) < 1e11 ? n * 1000 : n);
      if (isNaN(d)) throw new Error("Valeur hors limites."); return fmtDate(d);
    }], ["Date → timestamp", (s) => {
      const d = new Date(s.trim());
      if (!s.trim() || isNaN(d)) throw new Error("Date non reconnue. Exemple : 2026-12-03T10:00:00Z");
      return `Secondes : ${Math.floor(d / 1000)}\nMillisecondes : ${d.getTime()}`;
    }], ["Maintenant", () => { const d = new Date(); return `Secondes : ${Math.floor(d / 1000)}\nMillisecondes : ${d.getTime()}\n` + fmtDate(d); }]] },
  { id: "color", name: "Sélecteur de couleur", cat: "Design", desc: "Choisissez une couleur : HEX, RGB et HSL.", build: colorBuild },
  { id: "counter", name: "Compteur de texte", cat: "Texte", desc: "Caractères, mots, lignes et temps de lecture.", build: counterBuild },
  { id: "case", name: "Convertisseur de casse", cat: "Texte", desc: "MAJUSCULES, camelCase, snake_case, kebab-case…", placeholder: "Mon super texte",
    actions: [["MAJUSCULES", (s) => s.toUpperCase()], ["minuscules", (s) => s.toLowerCase()], ["Title Case", (s) => words(s).map(cap).join(" ")],
      ["camelCase", (s) => words(s).map((w, i) => (i ? cap(w) : w.toLowerCase())).join("")], ["snake_case", (s) => words(s).map((w) => w.toLowerCase()).join("_")], ["kebab-case", (s) => words(s).map((w) => w.toLowerCase()).join("-")]] },
  { id: "slug", name: "Générateur de slug", cat: "Texte", desc: "Transformez un titre en slug d’URL propre.", single: true, label: "Titre", placeholder: "Un été à Nogent-sur-Oise !",
    actions: [["Créer le slug", (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")]] },
  { id: "dedupe", name: "Supprimer les doublons", cat: "Texte", desc: "Retire les lignes en double (ordre conservé).", placeholder: "une ligne par ligne…",
    actions: [["Dédoublonner", (s) => [...new Set(lines(s))].join("\n")]] },
  { id: "sort", name: "Trier les lignes", cat: "Texte", desc: "Tri alphabétique ou inversé, accents gérés.", placeholder: "une ligne par ligne…",
    actions: [["A → Z", (s) => lines(s).sort((a, b) => a.localeCompare(b, "fr", { numeric: true })).join("\n")], ["Z → A", (s) => lines(s).sort((a, b) => b.localeCompare(a, "fr", { numeric: true })).join("\n")]] },
  { id: "reverse", name: "Inverser le texte", cat: "Texte", desc: "Retourne le texte caractère par caractère.", placeholder: "Bonjour",
    actions: [["Inverser", (s) => Array.from(s).reverse().join("")]] },
  { id: "lorem", name: "Lorem ipsum", cat: "Texte", desc: "Générez des paragraphes de texte factice.", single: true, inputmode: "numeric", label: "Nombre de paragraphes (1 à 20)", placeholder: "Nombre de paragraphes (1 à 20)",
    actions: [["Générer", (s) => Array.from({ length: clamp(s, 1, 20, 3) }, () => Array.from({ length: 4 }, sentence).join(" ")).join("\n\n")]] },
];

/* ---------- Constructeurs d’interface ---------- */
function card(t) {
  const body = h("div");
  (t.build || textBuild)(body, t);
  return h("article", { class: "tool-card" }, h("h3", {}, t.name), h("p", { class: "desc" }, t.desc), body);
}

function textBuild(body, t) {
  const input = t.single ? h("input", { type: "text", inputmode: t.inputmode || "text" }) : h("textarea", { rows: "4", spellcheck: "false" });
  input.id = t.id + "-in";
  input.placeholder = t.placeholder || "";
  input.setAttribute("aria-label", t.label || "Texte à traiter");
  const out = h("pre", { class: "out", tabindex: "0", "aria-label": "Résultat" });
  const run = (fn) => {
    out.classList.remove("err");
    try { out.textContent = fn(input.value); } catch (e) { out.classList.add("err"); out.textContent = "Erreur : " + e.message; }
  };
  const bar = h("div", { class: "row" });
  t.actions.forEach(([label, fn]) => bar.append(h("button", { class: "btn", type: "button", onclick: () => run(fn) }, label)));
  bar.append(
    h("button", { class: "btn ghost", type: "button", onclick: () => (out.textContent && !out.classList.contains("err") ? copy(out.textContent) : toast("Rien à copier.", true)) }, "Copier"),
    h("button", { class: "btn ghost", type: "button", onclick: () => { input.value = ""; out.textContent = ""; out.classList.remove("err"); input.focus(); } }, "Effacer")
  );
  body.append(input, bar, out);
}

function colorBuild(body) {
  const pick = h("input", { type: "color", value: "#6366f1", "aria-label": "Choisir une couleur" });
  const hex = h("input", { type: "text", maxlength: "7", spellcheck: "false", "aria-label": "Code HEX" });
  const swatch = h("div", { class: "swatch" });
  const vals = {};
  const list = h("div");
  ["HEX", "RGB", "HSL"].forEach((k) => {
    vals[k] = h("code");
    list.append(h("div", { class: "code-row" }, h("span", {}, k), vals[k], h("button", { class: "btn ghost sm", type: "button", "aria-label": "Copier " + k, onclick: () => copy(vals[k].textContent) }, "Copier")));
  });
  const update = (c) => {
    const r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16);
    const [R, G, B] = [r, g, b].map((x) => x / 255), max = Math.max(R, G, B), min = Math.min(R, G, B), d = max - min, l = (max + min) / 2;
    let hu = 0;
    if (d) hu = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
    const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    pick.value = c; hex.value = c.toUpperCase(); hex.classList.remove("invalid"); hex.removeAttribute("aria-invalid");
    swatch.style.background = c;
    vals.HEX.textContent = c.toUpperCase();
    vals.RGB.textContent = `rgb(${r}, ${g}, ${b})`;
    vals.HSL.textContent = `hsl(${Math.round(((hu * 60) + 360) % 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
  };
  pick.addEventListener("input", () => update(pick.value));
  hex.addEventListener("input", () => {
    let v = hex.value.trim().replace(/^#?/, "#");
    if (/^#[0-9a-f]{3}$/i.test(v)) v = "#" + [...v.slice(1)].map((x) => x + x).join("");
    if (/^#[0-9a-f]{6}$/i.test(v)) update(v.toLowerCase());
    else { hex.classList.add("invalid"); hex.setAttribute("aria-invalid", "true"); }
  });
  body.append(pick, hex, swatch, list);
  update("#6366f1");
}

function counterBuild(body) {
  const ta = h("textarea", { rows: "5", "aria-label": "Texte à analyser", placeholder: "Écrivez ou collez votre texte…" });
  const cells = {};
  const dl = h("dl", { class: "stats" });
  [["chars", "Caractères"], ["nospace", "Sans espaces"], ["words", "Mots"], ["lines", "Lignes"], ["read", "Lecture"]].forEach(([k, l]) => {
    cells[k] = h("dd", {}, "0");
    dl.append(h("div", {}, h("dt", {}, l), cells[k]));
  });
  const upd = () => {
    const t = ta.value, w = t.trim() ? t.trim().split(/\s+/).length : 0, m = w / 200;
    cells.chars.textContent = Array.from(t).length;
    cells.nospace.textContent = Array.from(t.replace(/\s/g, "")).length;
    cells.words.textContent = w;
    cells.lines.textContent = t ? lines(t).length : 0;
    cells.read.textContent = !w ? "0 min" : m < 1 ? "< 1 min" : Math.ceil(m) + " min";
  };
  ta.addEventListener("input", upd);
  body.append(ta, dl, h("div", { class: "row" }, h("button", { class: "btn ghost", type: "button", onclick: () => { ta.value = ""; upd(); ta.focus(); } }, "Effacer")));
}

/* ---------- Page : rendu, recherche, filtres, thème ---------- */
const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const cards = TOOLS.map((t) => ({ t, el: card(t) }));
$("#grid").append(...cards.map((c) => c.el));
let cat = "Tous";

function applyFilter() {
  const q = norm($("#search").value.trim());
  let n = 0;
  cards.forEach(({ t, el }) => {
    const ok = (cat === "Tous" || t.cat === cat) && norm(`${t.name} ${t.desc} ${t.cat}`).includes(q);
    el.hidden = !ok;
    if (ok) n++;
  });
  $("#empty").hidden = n > 0;
  $("#count").textContent = n + (n > 1 ? " outils affichés" : " outil affiché");
}
["Tous", ...new Set(TOOLS.map((t) => t.cat))].forEach((c) => {
  const b = h("button", { class: "chip", type: "button", "aria-pressed": String(c === "Tous"), onclick: () => {
    cat = c;
    document.querySelectorAll(".chip").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    applyFilter();
  } }, c);
  $("#filters").append(b);
});
$("#search").addEventListener("input", applyFilter);
$("#search-form").addEventListener("submit", (e) => { e.preventDefault(); $("#outils").scrollIntoView(); });
applyFilter();

$("#theme-toggle").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem("dtk-theme", next); } catch { /* stockage indisponible : on ignore */ }
});
