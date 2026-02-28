/* ===========================================
   CATÉGORIES MÉDICALES — Groupes et sous-catégories

   Structure :
   - CATEGORY_GROUPS[] → groupes fixes (lignes de la timeline)
     - Chaque groupe a un id, label, couleur, et items[]
       - Chaque item a un id unique et un label

   Pour l'événement on stocke :
     { groupId: 'specialites', categoryId: 'cardiologie' }

   Fonctions utilitaires en bas du fichier.
   =========================================== */

export const CATEGORY_GROUPS = [

  // ── 1. Administratif ─────────────────────────
  {
    id: 'administratif',
    label: 'Administratif',
    color: '#6b7280',  // gris
    items: [
      { id: 'administratif', label: 'Administratif' },
    ],
  },

  // ── 2. Biologie ──────────────────────────────
  {
    id: 'biologie',
    label: 'Biologie',
    color: '#8b5cf6',  // violet
    items: [
      { id: 'biologie', label: 'Biologie' },
    ],
  },

  // ── 3. Consultation ──────────────────────────
  {
    id: 'consultation',
    label: 'Consultation',
    color: '#06b6d4',  // cyan
    items: [
      { id: 'consultation', label: 'Consultation' },
    ],
  },

  // ── 4. Imagerie médicale ─────────────────────
  {
    id: 'imagerie',
    label: 'Imagerie médicale',
    color: '#f59e0b',  // orange
    items: [
      { id: 'imagerie', label: 'Imagerie médicale' },
    ],
  },

  // ── 5. Prévention ───────────────────────────
  {
    id: 'prevention',
    label: 'Prévention',
    color: '#22c55e',  // vert
    items: [
      { id: 'vaccin',    label: 'Vaccin' },
      { id: 'depistage', label: 'Dépistage' },
    ],
  },

  // ── 6. Spécialités médicales ────────────────
  {
    id: 'specialites',
    label: 'Spécialités médicales',
    color: '#3b82f6',  // bleu
    items: [
      { id: 'allergologie',                    label: 'Allergologie' },
      { id: 'anatomie-cytologie-pathologiques', label: 'Anatomie et cytologie pathologiques' },
      { id: 'cardiologie',                      label: 'Cardiologie' },
      { id: 'dermatologie',                     label: 'Dermatologie et vénérologie' },
      { id: 'endocrinologie',                   label: 'Endocrinologie, diabétologie, nutrition' },
      { id: 'geriatrie',                        label: 'Gériatrie' },
      { id: 'gynecologie-medicale',             label: 'Gynécologie médicale' },
      { id: 'hematologie',                      label: 'Hématologie' },
      { id: 'hepato-gastro-enterologie',        label: 'Hépato-gastro-entérologie' },
      { id: 'infectiologie',                    label: 'Infectiologie' },
      { id: 'medecine-urgence',                 label: "Médecine d'urgence" },
      { id: 'medecine-du-travail',              label: 'Médecine du travail' },
      { id: 'medecine-generale',                label: 'Médecine générale' },
      { id: 'medecine-interne',                 label: 'Médecine interne' },
      { id: 'medecine-legale',                  label: 'Médecine légale et expertises médicales' },
      { id: 'medecine-nucleaire',               label: 'Médecine nucléaire' },
      { id: 'medecine-physique-readaptation',   label: 'Médecine physique et de réadaptation' },
      { id: 'medecine-vasculaire',              label: 'Médecine vasculaire' },
      { id: 'nephrologie',                      label: 'Néphrologie' },
      { id: 'neurologie',                       label: 'Neurologie' },
      { id: 'oncologie-medicale',               label: 'Oncologie médicale' },
      { id: 'oncologie-radiotherapique',         label: 'Oncologie radiothérapique' },
      { id: 'ophtalmologie',                    label: 'Ophtalmologie' },
      { id: 'pediatrie',                        label: 'Pédiatrie' },
      { id: 'pneumologie',                      label: 'Pneumologie' },
      { id: 'psychiatrie',                      label: 'Psychiatrie' },
      { id: 'psychiatrie-enfant-adolescent',    label: "Psychiatrie de l'enfant et de l'adolescent" },
      { id: 'rhumatologie',                     label: 'Rhumatologie' },
      { id: 'sage-femme',                       label: 'Sage-femme' },
      { id: 'soins-palliatifs',                 label: 'Soins palliatifs' },
    ],
  },

  // ── 7. Spécialités chirurgicales ───────────────
  {
    id: 'chirurgie',
    label: 'Spécialités chirurgicales',
    color: '#ef4444',  // rouge
    items: [
      { id: 'anesthesie-reanimation',           label: 'Anesthésie-réanimation' },
      { id: 'chirurgie-cardiaque-vasculaire',   label: 'Chirurgie cardiaque et vasculaire' },
      { id: 'chirurgie-dentaire-stomatologie',  label: 'Chirurgie dentaire / Stomatologie' },
      { id: 'chirurgie-generale',               label: 'Chirurgie générale' },
      { id: 'chirurgie-maxillo-faciale',        label: 'Chirurgie maxillo-faciale' },
      { id: 'chirurgie-orthopedique',           label: 'Chirurgie orthopédique et traumatologique' },
      { id: 'chirurgie-pediatrique',            label: 'Chirurgie pédiatrique' },
      { id: 'chirurgie-plastique',              label: 'Chirurgie plastique, reconstructrice et esthétique' },
      { id: 'chirurgie-thoracique',             label: 'Chirurgie thoracique' },
      { id: 'chirurgie-urologique',             label: 'Chirurgie urologique' },
      { id: 'gynecologie-obstetrique',          label: 'Gynécologie-obstétrique' },
      { id: 'neurochirurgie',                   label: 'Neurochirurgie' },
      { id: 'orl',                              label: 'ORL et chirurgie cervico-faciale' },
    ],
  },
];

/* ===========================================
   FONCTIONS UTILITAIRES
   =========================================== */

// Map rapide : categoryId → { id, label, groupId, groupLabel, color }
const _flatMap = new Map();
CATEGORY_GROUPS.forEach(group => {
  group.items.forEach(item => {
    _flatMap.set(item.id, {
      ...item,
      groupId: group.id,
      groupLabel: group.label,
      color: group.color,
    });
  });
});

// Retrouver une catégorie par son id
// Ex: getCategoryById('cardiologie') → { id, label, groupId, groupLabel, color }
export function getCategoryById(categoryId) {
  return _flatMap.get(categoryId) || null;
}

// Retrouver un groupe par son id
export function getGroupById(groupId) {
  return CATEGORY_GROUPS.find(g => g.id === groupId) || null;
}

// Couleur d'une catégorie (avec fallback gris)
export const DEFAULT_CATEGORY_COLOR = '#6b7280';

export function getCategoryColor(categoryId) {
  const cat = _flatMap.get(categoryId);
  return cat ? cat.color : DEFAULT_CATEGORY_COLOR;
}
