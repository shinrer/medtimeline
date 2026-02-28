/* ===========================================
   TEMPLATE STORE — Gestion des modèles

   Un modèle = une liste d'événements pré-définis
   (titre + catégorie + décalage par rapport à T0)
   qu'on peut appliquer d'un coup à un patient.

   Chaque item :
   { title, category, offsetValue, offsetUnit }

   offsetUnit : 'days' | 'weeks' | 'months' | 'years'

   Stockage : localStorage['fresque_templates']
   =========================================== */

const STORAGE_KEY = 'fresque_templates';

/**
 * Migration : ajoute les champs offset aux anciens items
 * qui n'en avaient pas encore.
 */
function migrateTemplate(tpl) {
  return {
    ...tpl,
    items: (tpl.items || []).map(item => ({
      ...item,
      offsetValue: item.offsetValue ?? 0,
      offsetUnit: item.offsetUnit || 'months',
      // Champs récurrence (ajoutés v2)
      recurrenceType: item.recurrenceType || 'none',
      recurrenceInterval: item.recurrenceInterval || 1,
      recurrenceEndType: item.recurrenceEndType || 'never',
      recurrenceEndDate: item.recurrenceEndDate || null,
      recurrenceEndCount: item.recurrenceEndCount || null,
    })),
  };
}

/**
 * Charge tous les modèles depuis localStorage.
 * Applique la migration pour les anciens formats.
 * @returns {Array} Tableau de modèles
 */
export function loadTemplates() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const templates = raw ? JSON.parse(raw) : [];
    return templates.map(migrateTemplate);
  } catch (err) {
    console.error('Erreur chargement modèles:', err);
    return [];
  }
}

/**
 * Sauvegarde tous les modèles dans localStorage.
 * @param {Array} templates
 */
export function saveTemplates(templates) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
  } catch (err) {
    console.error('Erreur sauvegarde modèles:', err);
  }
}

/**
 * Ajoute un nouveau modèle.
 * @param {{ name: string, description?: string, items: Array }} template
 * @returns {Array} Liste mise à jour
 */
export function addTemplate(template) {
  const templates = loadTemplates();
  const newTemplate = {
    ...template,
    id: 'tpl-' + Date.now().toString(),
  };
  const updated = [...templates, newTemplate];
  saveTemplates(updated);
  return updated;
}

/**
 * Met à jour un modèle existant.
 * @param {string} id
 * @param {object} changes
 * @returns {Array} Liste mise à jour
 */
export function updateTemplate(id, changes) {
  const templates = loadTemplates();
  const updated = templates.map(tpl =>
    tpl.id === id ? { ...tpl, ...changes } : tpl
  );
  saveTemplates(updated);
  return updated;
}

/**
 * Supprime un modèle.
 * @param {string} id
 * @returns {Array} Liste mise à jour
 */
export function deleteTemplate(id) {
  const templates = loadTemplates();
  const updated = templates.filter(tpl => tpl.id !== id);
  saveTemplates(updated);
  return updated;
}
