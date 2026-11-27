(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var A = window.audit, V = window.Verificateur;
  var fichiers = [], sources = [], ref = "", dateAudit = null, lignesTable = [], bilanFichiers = [];
  var ARTICLE = { "balise": "La balise", "propriété": "La propriété", "sélecteur": "Le sélecteur", "fonction": "La fonction", "événement": "L'événement",
    "méthode": "La méthode", "attribut": "L'attribut", "valeur": "La valeur", "opérateur": "L'opérateur", "mot-clé": "Le mot-clé", "commande": "La commande",
    "syntaxe": "La syntaxe", "structure": "La structure", "variable": "La variable", "langage": "Le langage", "élément": "L'élément" };
  var LANGS = ["HTML", "CSS", "JS", "PHP", "SQL"];

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  ["niveau", "etab", "auditeur", "objet"].forEach(function (id) {
    var v = ls("audit-" + id); if (v) $(id).value = v;
    $(id).addEventListener("change", function () { ls("audit-" + id, $(id).value); if (id === "niveau" && fichiers.length) lancer(); else if (fichiers.length) rendre(); });
  });

  /* ---------- coloration légère (couleurs du thème clair de VS Code) ---------- */
  function colorer(code) {
    var re = /(\/\*[\s\S]*?\*\/|\/\/[^\n]*|--[^\n]*|&lt;!--[\s\S]*?--&gt;)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(&lt;\/?[a-zA-Z][\w-]*|\/?&gt;|\?&gt;|&lt;\?php)|(\b\d+(?:\.\d+)?(?:px|%|s|ms|deg)?\b)|(\b(?:function|return|if|else|for|while|let|const|var|SELECT|FROM|WHERE|INSERT INTO|VALUES|UPDATE|SET|DELETE FROM|CREATE TABLE|ALTER TABLE|DROP TABLE|ORDER BY|GROUP BY|AND|OR|NOT|echo|require|die|new)\b)|(\b[a-zA-Z_][\w-]*)(?=\s*\()|([a-zA-Z-]+)(?==)/g;
    return esc(code).replace(re, function (m, c, s, t, n, k, f, a) {
      if (c) return '<span class="tk-c">' + c + "</span>";
      if (s) return '<span class="tk-s">' + s + "</span>";
      if (t) return '<span class="tk-t">' + t + "</span>";
      if (n) return '<span class="tk-n">' + n + "</span>";
      if (k) return '<span class="tk-k">' + k + "</span>";
      if (f) return '<span class="tk-f">' + f + "</span>";
      if (a) return '<span class="tk-a">' + a + "</span>";
      return m;
    });
  }

  /* ---------- analyse ---------- */
  function lancer() {
    var n = Number($("niveau").value);
    var maintenant = new Date();
    dateAudit = maintenant;
    ref = "AUD-" + maintenant.getFullYear() + pad(maintenant.getMonth() + 1) + pad(maintenant.getDate()) + "-" + pad(maintenant.getHours()) + pad(maintenant.getMinutes());
    bilanFichiers = fichiers.map(function (f) {
      var r = V.analyser(f.contenu, n, f.langue);
      return { f: f, p: r.problemes };
    });
    rendre();
  }

  function phrase(p, n) {
    var art = ARTICLE[p.nature] || "L'élément";
    if (p.type === "hors") return art + " <b class=\"nom\">" + esc(p.nom) + "</b> n'est pas conforme à l'annexe (hors annexe).";
    if (p.type === "niveau") return art + " <b class=\"nom\">" + esc(p.nom) + "</b> existe dans l'annexe mais pas pour ce niveau (audit en " + n + "ème année).";
    return "Convention : <b class=\"nom\">" + esc(p.nom) + "</b>";
  }

  function construireLignes(n, avecConv) {
    var map = {}, ordre = [];
    bilanFichiers.forEach(function (bf) {
      bf.p.forEach(function (p) {
        if (p.type === "convention" && !avecConv) return;
        var k = [bf.f.rel, p.langage, p.nature, p.nom, p.type].join("|");
        if (!map[k]) { map[k] = { fichier: bf.f.rel, p: p, lignes: [] }; ordre.push(k); }
        if (map[k].lignes.indexOf(p.ligne) === -1) map[k].lignes.push(p.ligne);
      });
    });
    return ordre.map(function (k) { map[k].lignes.sort(function (a, b) { return a - b; }); return map[k]; });
  }

  function altHtml(l) {
    var p = l.p;
    if (p.type === "niveau") {
      var m = p.niveauAnnexe;
      return '<span class="niv-n niv-n' + m + '">Niveau ' + m + "ème</span> Conforme à partir de la " + m + "ème année : " + esc(p.nom) + " est au programme de l'annexe dès ce niveau.";
    }
    if (p.alternative) return '<pre class="code">' + colorer(p.alternative) + "</pre>";
    return "";
  }

  function rendre() {
    var n = Number($("niveau").value), sortie = $("resultat");
    if (!fichiers.length) { sortie.innerHTML = ""; return; }
    var avecConv = $("conv") ? $("conv").checked : false;
    var fl = $("fLang") ? $("fLang").value : "", fc = $("fConst") ? $("fConst").value : "";
    var toutes = construireLignes(n, avecConv);
    var lignes = toutes.filter(function (l) { return (!fl || l.p.langage === fl) && (!fc || l.p.type === fc); });
    lignesTable = lignes;
    var nbH = 0, nbN = 0, nbC = 0, occ = 0;
    toutes.forEach(function (l) { if (l.p.type === "hors") nbH++; else if (l.p.type === "niveau") nbN++; else nbC++; occ += l.lignes.length; });
    var conformes = bilanFichiers.filter(function (bf) { return !bf.p.filter(function (p) { return p.type !== "convention" || avecConv; }).length; }).length;
    var d = dateAudit;
    var dateTxt = pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "/" + d.getFullYear() + " à " + pad(d.getHours()) + ":" + pad(d.getMinutes());
    var liste = bilanFichiers.map(function (b) { return b.f.rel; });
    var listeTxt = liste.length > 6 ? liste.slice(0, 6).map(esc).join(", ") + " … (+" + (liste.length - 6) + ")" : liste.map(esc).join(", ");
    var h = '<div class="carte fiche"><h1>Audit de conformité à l\'annexe STI</h1><div class="sous">' + esc($("objet").value || "Audit du code") + " — " + n + "ème année</div>" +
      '<div class="meta"><div><span>Référence : </span><b>' + ref + "</b></div><div><span>Date : </span>" + dateTxt + "</div><div><span>Niveau audité : </span>" + n + "ème année</div>" +
      "<div><span>Établissement : </span>" + esc($("etab").value) + "</div><div><span>Auditeur : </span>" + esc($("auditeur").value) + "</div><div><span>Source : </span>" + esc(sources.length === 1 ? sources[0] : sources.length + " éléments") + "</div>" +
      '<div style="grid-column:1/-1"><span>Fichiers analysés (' + fichiers.length + ") : </span>" + listeTxt + "</div></div>" +
      '<div class="bilan"><div><b>' + fichiers.length + "</b><span>fichier(s) analysé(s)</span></div>" +
      '<div style="--c:var(--n2)"><b>' + conformes + "</b><span>fichier(s) conforme(s)</span></div>" +
      '<div style="--c:var(--rouge)"><b>' + nbH + "</b><span>élément(s) hors annexe</span></div>" +
      '<div style="--c:var(--orange)"><b>' + nbN + "</b><span>au-dessus du niveau</span></div>" +
      '<div style="--c:var(--n3)"><b>' + occ + "</b><span>occurrence(s) au total</span></div></div></div>";

    h += '<div class="carte"><div class="filtres no-print"><label>Langage <select id="fLang"><option value="">Tous</option>' + LANGS.map(function (x) { return '<option' + (x === fl ? " selected" : "") + ">" + x + "</option>"; }).join("") + "</select></label>" +
      '<label>Constat <select id="fConst"><option value="">Tous</option><option value="hors"' + (fc === "hors" ? " selected" : "") + '>Hors annexe</option><option value="niveau"' + (fc === "niveau" ? " selected" : "") + '>Niveau supérieur</option>' + (avecConv ? '<option value="convention"' + (fc === "convention" ? " selected" : "") + ">Convention</option>" : "") + "</select></label>" +
      '<label><input type="checkbox" id="conv"' + (avecConv ? " checked" : "") + "> Inclure les conventions de l'enseignant</label></div>";
    if (!lignes.length) {
      h += '<div class="ok vide"><h2>✔ Aucun écart détecté</h2>Tout le code audité est conforme à l\'annexe pour la ' + n + "ème année.</div>";
    } else {
      h += '<table><thead><tr><th style="width:34px">N°</th><th style="width:19%">Fichier · lignes</th><th style="width:38%">Erreur à signaler</th><th>Alternative conforme / niveau</th></tr></thead><tbody>' +
        lignes.map(function (l, i) {
          var p = l.p, cls = p.type === "hors" ? "b-hors" : p.type === "niveau" ? "b-niveau" : "b-conv", lib = p.type === "hors" ? "Hors annexe" : p.type === "niveau" ? "Niveau " + p.niveauAnnexe + "ème" : "Convention";
          var rq = p.type === "hors" && p.message && !/n'est pas dans l'annexe\.$/.test(p.message) ? '<span class="rq">' + esc(p.message) + "</span>" : p.type === "convention" ? '<span class="rq">' + esc(p.message) + "</span>" : "";
          return '<tr><td class="num">' + (i + 1) + '</td><td><span class="fich">' + esc(l.fichier) + '</span><br><span class="lg lg-' + esc(p.langage) + '">' + esc(p.langage) + '</span> <span class="lignes">ligne' + (l.lignes.length > 1 ? "s" : "") + " " + l.lignes.join(", ") + "</span></td>" +
            '<td class="err' + (p.type === "niveau" ? " niv" : "") + '"><span class="badge ' + cls + '">' + lib + "</span>" + phrase(p, n) + rq + "</td><td>" + altHtml(l) + "</td></tr>";
        }).join("") + "</tbody></table>";
    }
    h += "</div>";
    sortie.innerHTML = h;
    $("fLang").addEventListener("change", rendre); $("fConst").addEventListener("change", rendre); $("conv").addEventListener("change", rendre);
    $("bPdf").disabled = false; $("bRelancer").disabled = false;
  }

  /* ---------- sources ---------- */
  async function charger(chemins) {
    if (!chemins || !chemins.length) return;
    $("source").textContent = "Lecture…";
    var f = await A.lire(chemins);
    sources = chemins; fichiers = f;
    $("source").textContent = f.length ? f.length + " fichier(s) trouvé(s) · " + chemins.join(" ; ") : "Aucun fichier HTML, CSS, JS, PHP ou SQL trouvé.";
    if (!f.length) { $("resultat").innerHTML = ""; $("bPdf").disabled = true; return; }
    lancer();
  }
  window.__auditCharger = charger;
  A.annexeInfo().then(function (i) {
    $("infoAnnexe").textContent = i.maj ? "Annexe mise à jour le " + new Date(i.date).toLocaleDateString("fr-FR") + " · " + i.nb + " éléments" : "Annexe intégrée (" + window.ANNEXE.length + " éléments)";
  });
  A.onMenu(function (a) { if (a === "dossier") $("bDossier").click(); else if (a === "fichiers") $("bFichiers").click(); else if (a === "pdf" && !$("bPdf").disabled) $("bPdf").click(); });
  $("bDossier").addEventListener("click", async function () { var d = await A.dossier(); if (d) charger([d]); });
  $("bFichiers").addEventListener("click", async function () { var f = await A.fichiers(); if (f) charger(f); });
  $("bRelancer").addEventListener("click", function () { if (sources.length) charger(sources); });
  var depot = $("depot");
  ["dragenter", "dragover"].forEach(function (t) { document.addEventListener(t, function (e) { e.preventDefault(); depot.classList.add("survol"); }); });
  ["dragleave", "drop"].forEach(function (t) { document.addEventListener(t, function (e) { e.preventDefault(); depot.classList.remove("survol"); }); });
  document.addEventListener("drop", function (e) {
    var ch = Array.prototype.map.call(e.dataTransfer.files, function (f) { return A.chemin(f); }).filter(Boolean);
    charger(ch);
  });

  /* ---------- export PDF ---------- */
  $("bPdf").addEventListener("click", async function () {
    var d = dateAudit, base = (sources[0] || "audit").split(/[\\/]/).pop().replace(/[^\w.\-À-ÿ]+/g, "_");
    var nom = "Audit_STI_" + base + "_" + $("niveau").value + "eme_" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + ".pdf";
    var f = await A.pdf(nom);
    if (f) $("source").textContent = "PDF enregistré : " + f;
  });
})();
