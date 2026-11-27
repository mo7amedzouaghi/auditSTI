"use strict";
const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require("electron");
const vm = require("vm");
const fs = require("fs");
const path = require("path");

const EXT = { ".html": "html", ".htm": "html", ".php": "html", ".css": "css", ".js": "js", ".sql": "sql" };
const IGNORE = new Set(["node_modules", ".git", ".vscode", "vendor", "__MACOSX"]);
const MAX = 1.5 * 1024 * 1024;

function lire(base) {
  const sortie = [];
  (function parcourir(chemin) {
    let st;
    try { st = fs.statSync(chemin); } catch (e) { return; }
    if (st.isDirectory()) {
      if (IGNORE.has(path.basename(chemin))) return;
      let liste = [];
      try { liste = fs.readdirSync(chemin).sort(); } catch (e) { return; }
      liste.forEach((n) => parcourir(path.join(chemin, n)));
    } else {
      const ext = path.extname(chemin).toLowerCase();
      if (!EXT[ext] || st.size > MAX || /\.min\.(js|css)$/i.test(chemin)) return;
      try {
        let txt = fs.readFileSync(chemin, "utf8");
        if (txt.charCodeAt(0) === 0xfeff) txt = txt.slice(1);
        sortie.push({ rel: path.relative(path.dirname(base), chemin).split(path.sep).join("/"), langue: EXT[ext], contenu: txt.replace(/\r\n?/g, "\n") });
      } catch (e) { /* fichier illisible : ignoré */ }
    }
  })(base);
  return sortie;
}

const EDITEUR = "Édité par Zouaghi Mohamed, professeur d'informatique — Lycée Oued Ellil";
const URL_ANNEXE = "https://raw.githubusercontent.com/mo7amedzouaghi/guideSTI/main/prof/assets/data.js";
const fichierMaj = () => path.join(app.getPath("userData"), "annexe-maj.json");

/* ---------- annexe : intégrée (app/data.js) ou mise à jour (userData) ---------- */
function extraire(src) {
  const w = {};
  vm.runInNewContext(src, { window: w }, { timeout: 3000 });
  if (!Array.isArray(w.ANNEXE) || w.ANNEXE.length < 100) throw new Error("Fichier d'annexe invalide (data.js du Guide STI attendu).");
  const A = w.ANNEXE.map((o) => ({ l: o.l, c: o.c, e: o.e, t: o.t, n: o.n }));
  if (A.some((o) => !o.l || !o.e || !o.t || !o.n)) throw new Error("Entrées d'annexe incomplètes.");
  return { ANNEXE: A, HORS_ANNEXE: Array.isArray(w.HORS_ANNEXE) ? w.HORS_ANNEXE : [] };
}
function annexeMaj() {
  try { return JSON.parse(fs.readFileSync(fichierMaj(), "utf8")); } catch (e) { return null; }
}
function enregistrer(data, source) {
  const o = Object.assign({}, data, { source, date: new Date().toISOString() });
  fs.writeFileSync(fichierMaj(), JSON.stringify(o));
  return o;
}
function info() {
  const m = annexeMaj();
  if (m) return { maj: true, nb: m.ANNEXE.length, date: m.date, source: m.source };
  return { maj: false, nb: null };
}
async function majGitHub() {
  try {
    const r = await fetch(URL_ANNEXE, { cache: "no-store" });
    if (!r.ok) throw new Error("GitHub a répondu " + r.status);
    const o = enregistrer(extraire(await r.text()), "GitHub : mo7amedzouaghi/guideSTI");
    await dialog.showMessageBox(win, { type: "info", message: "Annexe mise à jour", detail: o.ANNEXE.length + " éléments d'annexe chargés depuis le Guide du Programme STI (GitHub).\nL'audit utilise désormais cette annexe." });
    win.reload();
  } catch (e) {
    dialog.showErrorBox("Mise à jour impossible", String(e.message || e) + "\n\nVérifie ta connexion Internet, ou utilise « Mettre à jour depuis un fichier data.js ».");
  }
}
async function majFichier() {
  const r = await dialog.showOpenDialog(win, { title: "Choisir le data.js du Guide STI (prof/assets/data.js)", properties: ["openFile"], filters: [{ name: "data.js", extensions: ["js"] }] });
  if (r.canceled) return;
  try {
    const o = enregistrer(extraire(fs.readFileSync(r.filePaths[0], "utf8")), "Fichier : " + path.basename(r.filePaths[0]));
    await dialog.showMessageBox(win, { type: "info", message: "Annexe mise à jour", detail: o.ANNEXE.length + " éléments d'annexe chargés." });
    win.reload();
  } catch (e) { dialog.showErrorBox("Mise à jour impossible", String(e.message || e)); }
}
async function retablir() {
  try { fs.unlinkSync(fichierMaj()); } catch (e) { /* déjà intégrée */ }
  await dialog.showMessageBox(win, { type: "info", message: "Annexe intégrée rétablie" });
  win.reload();
}
function versionAnnexe() {
  const i = info();
  dialog.showMessageBox(win, { type: "info", message: "Annexe utilisée par l'audit",
    detail: i.maj ? "Annexe mise à jour le " + new Date(i.date).toLocaleString("fr-FR") + "\n" + i.nb + " éléments\nSource : " + i.source : "Annexe intégrée à l'application (version d'origine)." });
}
function menu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: "Fichier", submenu: [
      { label: "Choisir un dossier…", accelerator: "CmdOrCtrl+O", click: () => win.webContents.send("menu", "dossier") },
      { label: "Choisir des fichiers…", click: () => win.webContents.send("menu", "fichiers") },
      { label: "Exporter en PDF", accelerator: "CmdOrCtrl+P", click: () => win.webContents.send("menu", "pdf") },
      { type: "separator" }, { role: "quit", label: "Quitter" }] },
    { label: "Mise à jour", submenu: [
      { label: "Mettre à jour l'annexe depuis GitHub (Guide STI)", click: majGitHub },
      { label: "Mettre à jour l'annexe depuis un fichier data.js…", click: majFichier },
      { label: "Version de l'annexe utilisée", click: versionAnnexe },
      { type: "separator" }, { label: "Rétablir l'annexe intégrée", click: retablir }] },
    { label: "Aide", submenu: [
      { label: "À propos de Audit STI", click: () => dialog.showMessageBox(win, { type: "info", title: "À propos", message: "Audit STI " + app.getVersion(),
        detail: EDITEUR + "\n\nAudit de conformité du code (HTML, CSS, JavaScript, PHP, BD) à l'annexe officielle du programme STI." }) }] }
  ]));
}

let win;
function creer() {
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 900, minHeight: 600, backgroundColor: "#F3F6FA",
    title: "Audit STI",
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: false }
  });
  menu();
  win.loadFile(path.join(__dirname, "app", "index.html"));
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
}

ipcMain.on("annexe-courante", (e) => { e.returnValue = annexeMaj(); });
ipcMain.handle("annexe-info", () => info());
ipcMain.handle("choisir-dossier", async () => {
  const r = await dialog.showOpenDialog(win, { title: "Choisir le dossier à auditer", properties: ["openDirectory"] });
  return r.canceled ? null : r.filePaths[0];
});
ipcMain.handle("choisir-fichiers", async () => {
  const r = await dialog.showOpenDialog(win, {
    title: "Choisir les fichiers à auditer", properties: ["openFile", "multiSelections"],
    filters: [{ name: "Code web et SQL", extensions: ["html", "htm", "php", "css", "js", "sql"] }]
  });
  return r.canceled ? null : r.filePaths;
});
ipcMain.handle("lire", (e, chemins) => {
  const tout = [];
  (chemins || []).forEach((c) => {
    try {
      if (fs.statSync(c).isDirectory()) lire(c).forEach((f) => tout.push(f));
      else lire(c).forEach((f) => { f.rel = path.basename(c); tout.push(f); });
    } catch (err) { /* ignoré */ }
  });
  return tout;
});
ipcMain.handle("pdf", async (e, nom) => {
  const r = await dialog.showSaveDialog(win, { title: "Enregistrer l'audit en PDF", defaultPath: path.join(app.getPath("documents"), nom), filters: [{ name: "PDF", extensions: ["pdf"] }] });
  if (r.canceled || !r.filePath) return null;
  const data = await win.webContents.printToPDF({
    landscape: true, printBackground: true, pageSize: "A4", margins: { top: 0.5, bottom: 0.6, left: 0.45, right: 0.45 },
    displayHeaderFooter: true, headerTemplate: "<span></span>",
    footerTemplate: '<div style="width:100%;font-size:8px;font-family:Arial;color:#555;padding:0 30px;display:flex;justify-content:space-between"><span>Audit STI — conformité à l\'annexe officielle · Édité par Zouaghi Mohamed, professeur</span><span>Page <span class="pageNumber"></span> / <span class="totalPages"></span></span></div>'
  });
  fs.writeFileSync(r.filePath, data);
  shell.showItemInFolder(r.filePath);
  return r.filePath;
});

app.whenReady().then(creer);
app.on("window-all-closed", () => app.quit());
