# Architecture Technique — MedTimeline

## Vue d'ensemble

```
main.jsx
  └─ AppProvider (Context + useReducer)
       └─ AppShell
            ├─ TopBar (navigation, Carte Vitale, thème)
            └─ [conditionnel]
                 ├─ PatientDashboard (pas de patient sélectionné)
                 ├─ Timeline + CategorySidebar (viewMode='timeline')
                 └─ CalendarYear (viewMode='calendar')
```

## State Management

Pattern : **React Context + useReducer** (pas de Redux, pas de Zustand)

### AppProvider — État central
```
{
  patients: [],              // Liste complète
  currentPatient: null,      // Patient sélectionné
  events: { patientId: [] }, // Événements par patient
  alertsData: { byPatient, all, counts },  // Calculé (useMemo)
  viewMode: 'timeline' | 'calendar',
  showPatientPanel: boolean,
  theme: 'light' | 'dark'
}
```

### Reducers
- **patientReducer** : ADD, SELECT, CLEAR, UPDATE_MEDICAL, DELETE, ADD_FROM_CARTE
- **eventReducer** : ADD (+ génération récurrence), UPDATE, DELETE, VALIDATE_RECURRENCE, LOAD

### Stores IndexedDB (5 bases séparées)
- `fresque-attachments` → fichiers joints (base64)
- `fresque-form-data` → formulaires remplis (HTML + résumé)
- `fresque-form-templates` → templates HTML uploadés
- `fresque-vitals` → constantes extraites (indexées par patient + event)

## Persistance

| Donnée | Stockage | Clé |
|--------|----------|-----|
| Patients | localStorage | fresque_patients |
| Événements | localStorage | fresque_events_{patientId} |
| Thème | localStorage | fresque_theme |
| Templates événements | localStorage | (templateStore) |
| Fichiers joints | IndexedDB | fresque-attachments |
| Formulaires remplis | IndexedDB | fresque-form-data |
| Templates formulaires | IndexedDB | fresque-form-templates |
| Constantes vitales | IndexedDB | fresque-vitals |

## Flux de données

```
Action utilisateur
  → Composant (gère état UI local)
  → dispatch(action) vers reducer
  → Reducer met à jour le state
  → AppProvider recalcule alertsData (useMemo)
  → localStorage se met à jour
  → Composants re-render
```

## Timeline — Système de coordonnées

- Canvas virtuel de 100 000px de large
- TODAY_OFFSET = 50 000px (milieu)
- Couverture : ±25 ans
- `dateToPosition(date)` = TODAY_OFFSET + (daysDiff × zoomLevel)
- `positionToDate(px)` = inverse
- Zoom via trackpad (anchré sur curseur)
- Pan via click+drag

## Récurrence — Génération de séries

1. Événement créé avec recurrence != 'none'
2. eventReducer génère jusqu'à 50 occurrences futures
3. Chaque occurrence : même seriesId, seriesOrder incrémenté
4. VALIDATE_RECURRENCE : marque l'événement done, recalcule les futurs depuis aujourd'hui

## Extraction automatique de constantes

1. Utilisateur remplit un formulaire HTML dans FormViewer (iframe)
2. `vitalsExtractor.extractVitals(doc)` scanne les inputs
3. Valeurs numériques extraites avec labels et unités
4. Détection d'unités : label patterns (tension→mmHg, poids→kg…)
5. Stockées dans vitalsStore (IndexedDB)
6. Affichées dans VitalsPanel (recharts)

## Design System

- CSS custom properties dans variables.css
- Thème light/dark via `[data-theme="dark"]`
- Couleurs : accent bleu (#3b82f6), success vert, warning jaune, danger rouge
- Ombres : sm/md/lg
- Rayons : sm(4px) à full(9999px)
- Transitions : fast(0.15s), normal(0.2s)

## Fichiers types acceptés (attachments)
PDF, TXT, CSV, JSON, DOC, DOCX, XLS, XLSX, PPT, PPTX, PNG, JPG, GIF, WEBP, RTF, ODT
