/* ===========================================
   ADVANCE DATE — Calcul de la prochaine date récurrente

   Fonction pure : avance une date selon le type
   et l'intervalle de récurrence.

   Utilise date-fns pour gérer les cas limites
   (ex: 31 jan + 1 mois → 28 fév).

   Usage :
     advanceDate('2026-01-15', 'monthly', 3)
     → '2026-04-15'
   =========================================== */

import { addDays, addWeeks, addMonths, addYears, format, parseISO } from 'date-fns';

/**
 * Avance une date selon le type et l'intervalle de récurrence.
 *
 * @param {string} dateStr - Date au format 'yyyy-MM-dd'
 * @param {'daily'|'weekly'|'monthly'|'yearly'} recurrenceType - Type de récurrence
 * @param {number} interval - Nombre d'unités (ex: 3 pour "tous les 3 mois")
 * @returns {string} Nouvelle date au format 'yyyy-MM-dd'
 */
export function advanceDate(dateStr, recurrenceType, interval = 1) {
  const date = parseISO(dateStr);

  switch (recurrenceType) {
    case 'daily':
      return format(addDays(date, interval), 'yyyy-MM-dd');

    case 'weekly':
      return format(addWeeks(date, interval), 'yyyy-MM-dd');

    case 'monthly':
      // date-fns gère automatiquement les fins de mois :
      // 31 jan + 1 mois → 28 fév (ou 29 si bissextile)
      return format(addMonths(date, interval), 'yyyy-MM-dd');

    case 'yearly':
      // Gère aussi le 29 fév → 28 fév les années non bissextiles
      return format(addYears(date, interval), 'yyyy-MM-dd');

    default:
      return dateStr; // 'none' ou type inconnu → pas de changement
  }
}
