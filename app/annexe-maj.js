/* Applique l'annexe mise à jour (menu Mise à jour) à la place de l'annexe intégrée */
(function () {
  var m = window.audit && window.audit.annexe;
  if (m && m.ANNEXE && m.ANNEXE.length) { window.ANNEXE = m.ANNEXE; window.HORS_ANNEXE = m.HORS_ANNEXE || []; }
})();
