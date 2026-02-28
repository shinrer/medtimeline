# Memory — MedTimeline (La Fresque)

## Me
shinrer (Adrien Kraemer), développeur fullstack de MedTimeline — une application médicale de gestion de timeline patient. Travaille en solo sur le projet.

## Stack
| Tech | Usage |
|------|-------|
| **React 19** | UI (JSX, hooks, Context) |
| **Vite 7** | Build tool + dev server |
| **date-fns** | Manipulation de dates |
| **recharts** | Graphiques constantes vitales |
| **lucide-react** | Icônes |
| **IndexedDB** | Stockage fichiers, formulaires, constantes |
| **localStorage** | Patients, événements, thème, templates |

## Architecture
| Dossier | Rôle |
|---------|------|
| `src/store/` | State management (Context + useReducer) |
| `src/components/` | 11 modules UI (Timeline, Dashboard, Vitals…) |
| `src/services/` | alertService, carteVitaleService |
| `src/constants/` | Catégories médicales, constantes timeline |
| `src/lib/` | advanceDate, offsetCalculation |
| `src/hooks/` | useTimeline (zoom, pan, date↔position) |
| `src/utils/` | vitalsExtractor (extraction auto constantes) |

## Termes Clés
| Terme | Signification |
|-------|---------------|
| **Fresque** | L'application MedTimeline elle-même |
| **Timeline** | Vue principale : frise chronologique médicale |
| **Événement** | Acte médical sur la timeline (consultation, labo, imagerie…) |
| **Récurrence** | Série d'événements planifiés (seriesId, jusqu'à 50 occurrences) |
| **Template** | Modèle d'événements réutilisable avec offsets depuis T0 |
| **T0** | Date de référence pour appliquer un template |
| **Constantes** | Mesures numériques patient (tension, poids, SpO2…) |
| **Carte Vitale** | Carte assurance maladie (NIR, droits AMO/AMC) |
| **NIR** | Numéro de sécurité sociale (13 chiffres + clé) |
| **Droits** | Couverture assurance (AMO, AMC, CMU-C, ACS) |
| **Alertes** | Événements en retard ou droits expirants (critical/warning) |
| **FormTemplate** | Formulaire HTML uploadé, remplissable dans un événement |

## Catégories Médicales
7 groupes : Administratif (gris), Biologie (violet), Consultation (cyan), Imagerie (orange), Prévention (vert), Spécialités médicales (bleu, 30+), Chirurgie (rouge, 13+)

## Stores (5 IndexedDB + localStorage)
| Store | Stockage | Contenu |
|-------|----------|---------|
| **AppProvider** | localStorage | patients, events, theme |
| **attachmentStore** | IndexedDB | Fichiers joints (base64) |
| **formDataStore** | IndexedDB | Formulaires remplis (HTML) |
| **formTemplateStore** | IndexedDB | Templates HTML uploadés |
| **vitalsStore** | IndexedDB | Constantes extraites (clé, valeur, unité) |
| **templateStore** | localStorage | Templates d'événements |

## Points d'entrée
- `main.jsx` → AppProvider → AppShell
- `App.jsx` = placeholder Vite (non utilisé)
- `AppShell` : Dashboard (pas de patient) / Timeline / Calendar

## Préférences Dev
- Français partout (UI, commentaires, variables)
- Dates ISO (yyyy-MM-dd) en interne
- Pas de TypeScript (JSX pur)
- CSS modules + variables.css (design tokens light/dark)
- Composants fonctionnels + hooks uniquement

→ Détails complets : memory/
