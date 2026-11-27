"use strict";
const { contextBridge, ipcRenderer, webUtils } = require("electron");
contextBridge.exposeInMainWorld("audit", {
  annexe: ipcRenderer.sendSync("annexe-courante"),
  annexeInfo: () => ipcRenderer.invoke("annexe-info"),
  onMenu: (cb) => ipcRenderer.on("menu", (e, a) => cb(a)),
  dossier: () => ipcRenderer.invoke("choisir-dossier"),
  fichiers: () => ipcRenderer.invoke("choisir-fichiers"),
  lire: (c) => ipcRenderer.invoke("lire", c),
  pdf: (nom) => ipcRenderer.invoke("pdf", nom),
  chemin: (f) => { try { return webUtils.getPathForFile(f); } catch (e) { return ""; } }
});
