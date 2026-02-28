/* ===========================================
   OFFSET CALCULATION — Calcul de date avec décalage

   Utilisé par le système de modèles pour calculer
   la date réelle d'un événement à partir de T0
   + un décalage (ex: +6 mois, +1 an).
   =========================================== */

import { addDays, addWeeks, addMonths, addYears, parseISO, format } from 'date-fns';

/**
 * Calcule une date en ajoutant un décalage à une date de base.
 *
 * @param {string} baseDate - Date de référence (format 'yyyy-MM-dd')
 * @param {number} offsetValue - Nombre à ajouter (peut être négatif)
 * @param {string} offsetUnit - Unité : 'days', 'weeks', 'months', 'years'
 * @returns {string} Date calculée au format 'yyyy-MM-dd'
 */
export function calculateEventDate(baseDate, offsetValue, offsetUnit) {
  const date = parseISO(baseDate);

  switch (offsetUnit) {
    case 'days':
      return format(addDays(date, offsetValue), 'yyyy-MM-dd');
    case 'weeks':
      return format(addWeeks(date, offsetValue), 'yyyy-MM-dd');
    case 'months':
      return format(addMonths(date, offsetValue), 'yyyy-MM-dd');
    case 'years':
      return format(addYears(date, offsetValue), 'yyyy-MM-dd');
    default:
      return baseDate;
  }
}

/**
 * Convertit un décalage en nombre de jours (approximatif).
 * Utilisé pour positionner les événements sur la mini-timeline.
 *
 * @param {number} value - Valeur du décalage
 * @param {string} unit - Unité du décalage
 * @returns {number} Nombre de jours approximatif
 */
export function offsetToDays(value, unit) {
  switch (unit) {
    case 'days':   return value;
    case 'weeks':  return value * 7;
    case 'months': return value * 30;
    case 'years':  return value * 365;
    default:       return 0;
  }
}

/**
 * Formatte un décalage en texte lisible (français).
 * Ex: offsetToLabel(6, 'months') → "+6 mois"
 *     offsetToLabel(0, 'months') → "T0"
 *     offsetToLabel(-2, 'weeks') → "-2 sem."
 *
 * @param {number} value
 * @param {string} unit
 * @returns {string}
 */
export function offsetToLabel(value, unit) {
  if (value === 0) return 'T0';

  const sign = value > 0 ? '+' : '';
  const unitLabels = {
    days:   'j',
    weeks:  'sem.',
    months: 'mois',
    years:  'an' + (Math.abs(value) > 1 ? 's' : ''),
  };

  return `${sign}${value} ${unitLabels[unit] || unit}`;
}
