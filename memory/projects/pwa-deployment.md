# Projet : Déploiement PWA

**Statut** : En cours
**Décision** : PWA (Progressive Web App) choisie par le développeur

## Pourquoi PWA
- Installable depuis le navigateur
- Fonctionne hors-ligne (service worker)
- Données locales (localStorage + IndexedDB déjà en place)
- Pas besoin de store d'applications
- Mises à jour automatiques
- Léger, multi-plateforme

## Ce qu'il faut
1. `manifest.json` — métadonnées de l'app (nom, icônes, couleurs)
2. Service Worker — cache des assets pour fonctionnement offline
3. Icônes — plusieurs tailles (192x192, 512x512 minimum)
4. Vite PWA plugin — `vite-plugin-pwa` pour générer le SW automatiquement
5. Configuration `vite.config.js` — intégrer le plugin

## Notes
- L'app stocke déjà tout en local (localStorage + IndexedDB)
- Pas de backend/API → la PWA est naturellement offline-first
- Le service worker doit cacher les assets statiques (JS, CSS, HTML)
