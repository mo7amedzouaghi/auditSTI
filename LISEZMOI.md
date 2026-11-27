# Audit STI

Audit de conformité du code (HTML · CSS · JS · PHP · BD) à l'annexe officielle du programme STI.
Édité par **Zouaghi Mohamed**, professeur d'informatique — Lycée Oued Ellil.

- Tableau : fichier · lignes | erreur à signaler (hors annexe / niveau) | alternative conforme.
- Export PDF avec fiche d'audit (référence, date, niveau, fichiers, auditeur).
- Menu **Mise à jour** : met à jour l'annexe depuis le Guide STI (GitHub) ou depuis un `data.js`.

## Installer
Télécharger dans **Releases** : `AuditSTI-installateur.exe` (installation) ou `AuditSTI-portable.exe` (clé USB).

## Mettre à jour l'annexe
Après modification de l'annexe dans `guideSTI` (`python3 build.py`), ouvrir Audit STI → menu *Mise à jour* → *depuis GitHub*.
Les listes de l'annexe (balises, événements, propriétés CSS, méthodes JS, fonctions PHP/SQL, sélecteurs) sont lues depuis les données.
Les règles fines (valeurs CSS, types d'`input`, propriétés `style` JS) sont dans `app/engine.js`.

## Construire
`npm install` puis `npm run dist` (ou pousser un tag `v*` : GitHub Actions publie les .exe).

Site : https://mo7amedzouaghi.github.io/auditSTI/
