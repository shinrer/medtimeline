/* ===========================================
   EVENT REDUCER — Gestion des événements

   Chaque patient a ses propres événements.
   On les stocke dans un objet :
   { "patientId1": [event, event, ...],
     "patientId2": [event, event, ...] }

   RÉCURRENCE : quand on ajoute un événement récurrent,
   le reducer génère N événements réels "planned" partageant
   le même seriesId.

   VALIDATION : quand on valide un événement de la série,
   tous les suivants se recalculent à partir d'aujourd'hui.
   =========================================== */

import { advanceDate } from '../lib/advanceDate';
import { format } from 'date-fns';

// --- État initial : aucun événement ---
export const initialEventState = {};

// Nombre max d'occurrences à générer pour une série
const MAX_SERIES_COUNT = 50;

// Horizon par défaut : 24 mois
const MAX_HORIZON_MONTHS = 24;

// --- Migration : ajoute les champs manquants aux anciens événements ---
function migrateEvent(evt) {
  return {
    ...evt,
    status: evt.status || 'planned',
    attachments: evt.attachments || [],
    forms: evt.forms || [],
    recurrenceType: evt.recurrenceType || 'none',
    recurrenceInterval: evt.recurrenceInterval || 1,
    recurrenceEndType: evt.recurrenceEndType || 'never',
    recurrenceEndDate: evt.recurrenceEndDate || null,
    recurrenceEndCount: evt.recurrenceEndCount || null,
    recurrenceDays: evt.recurrenceDays || [],
    seriesId: evt.seriesId || null,
    seriesOrder: evt.seriesOrder ?? null,
  };
}

/**
 * Génère les occurrences futures d'une série récurrente.
 * Retourne un tableau d'événements "planned" partageant le même seriesId.
 *
 * @param {object} baseEvent - L'événement source (avec date, récurrence, etc.)
 * @param {string} seriesId - L'identifiant de la série
 * @param {number} startOrder - L'index de départ pour seriesOrder
 * @returns {object[]} Tableau d'événements
 */
function generateSeriesEvents(baseEvent, seriesId, startOrder = 1) {
  const events = [];

  // Calculer la date horizon
  const horizon = new Date();
  horizon.setMonth(horizon.getMonth() + MAX_HORIZON_MONTHS);
  const horizonStr = format(horizon, 'yyyy-MM-dd');

  // Nombre max d'occurrences
  let maxCount = MAX_SERIES_COUNT;
  if (baseEvent.recurrenceEndType === 'endCount' && baseEvent.recurrenceEndCount) {
    maxCount = baseEvent.recurrenceEndCount;
  }

  // Date de fin si spécifiée
  let endDateStr = null;
  if (baseEvent.recurrenceEndType === 'endDate' && baseEvent.recurrenceEndDate) {
    endDateStr = baseEvent.recurrenceEndDate;
  }

  let currentDate = baseEvent.date;
  let order = startOrder;

  for (let i = 0; i < maxCount; i++) {
    currentDate = advanceDate(
      currentDate,
      baseEvent.recurrenceType,
      baseEvent.recurrenceInterval || 1
    );

    // Conditions d'arrêt
    if (endDateStr && currentDate > endDateStr) break;
    if (!endDateStr && currentDate > horizonStr) break;

    events.push({
      id: `${seriesId}-${order}`,
      patientId: baseEvent.patientId,
      seriesId,
      seriesOrder: order,
      title: baseEvent.title,
      date: currentDate,
      category: baseEvent.category,
      status: 'planned',
      notes: '',
      attachments: [],
      recurrenceType: baseEvent.recurrenceType,
      recurrenceInterval: baseEvent.recurrenceInterval || 1,
      recurrenceEndType: baseEvent.recurrenceEndType || 'never',
      recurrenceEndDate: baseEvent.recurrenceEndDate || null,
      recurrenceEndCount: baseEvent.recurrenceEndCount || null,
      recurrenceDays: baseEvent.recurrenceDays || [],
    });

    order++;
  }

  return events;
}

// --- Le reducer ---
export function eventReducer(state, action) {
  switch (action.type) {

    // ── Ajouter un événement ──
    // Si récurrent → génère toute la série d'événements réels
    case 'ADD_EVENT': {
      const { patientId, event } = action.payload;
      const patientEvents = state[patientId] || [];

      const id = event.id || Date.now().toString();
      const seriesId = (event.recurrenceType && event.recurrenceType !== 'none')
        ? `series-${id}`
        : null;

      // L'événement source (le premier de la série ou un événement simple)
      const sourceEvent = {
        ...event,
        id,
        patientId,
        seriesId,
        seriesOrder: seriesId ? 0 : null,
        status: event.status || 'planned',
        attachments: event.attachments || [],
        forms: event.forms || [],
        recurrenceType: event.recurrenceType || 'none',
        recurrenceInterval: event.recurrenceInterval || 1,
        recurrenceEndType: event.recurrenceEndType || 'never',
        recurrenceEndDate: event.recurrenceEndDate || null,
        recurrenceEndCount: event.recurrenceEndCount || null,
        recurrenceDays: event.recurrenceDays || [],
      };

      // Générer les occurrences suivantes si récurrent
      let seriesEvents = [];
      if (seriesId) {
        seriesEvents = generateSeriesEvents(sourceEvent, seriesId, 1);
      }

      return {
        ...state,
        [patientId]: [...patientEvents, sourceEvent, ...seriesEvents],
      };
    }

    // ── Modifier un événement existant ──
    case 'UPDATE_EVENT': {
      const { patientId, eventId, changes } = action.payload;
      const patientEvents = state[patientId] || [];
      return {
        ...state,
        [patientId]: patientEvents.map(evt =>
          evt.id === eventId ? { ...evt, ...changes } : evt
        ),
      };
    }

    // ── Supprimer un événement ──
    case 'DELETE_EVENT': {
      const { patientId, eventId } = action.payload;
      const patientEvents = state[patientId] || [];
      return {
        ...state,
        [patientId]: patientEvents.filter(evt => evt.id !== eventId),
      };
    }

    // ── Charger depuis localStorage ──
    case 'LOAD_EVENTS': {
      const migrated = {};
      for (const [pid, events] of Object.entries(action.payload)) {
        migrated[pid] = events.map(migrateEvent);
      }
      return migrated;
    }

    // ── Valider un événement récurrent ──
    // 1. Marque l'événement comme "done"
    // 2. Recalcule les dates de TOUS les événements "planned"
    //    de la même série, à partir de l'événement validé
    case 'VALIDATE_RECURRENCE': {
      const { patientId, eventId } = action.payload;
      const patientEvents = state[patientId] || [];

      // Trouver l'événement validé
      const validatedEvent = patientEvents.find(evt => evt.id === eventId);

      if (!validatedEvent || !validatedEvent.seriesId) {
        // Pas de série → simple passage en "done"
        return {
          ...state,
          [patientId]: patientEvents.map(evt =>
            evt.id === eventId ? { ...evt, status: 'done' } : evt
          ),
        };
      }

      const { seriesId, recurrenceType, recurrenceInterval } = validatedEvent;
      const todayStr = format(new Date(), 'yyyy-MM-dd');

      // Séparer : événements de cette série vs les autres
      const otherEvents = patientEvents.filter(evt => evt.seriesId !== seriesId);
      const seriesEvents = patientEvents.filter(evt => evt.seriesId === seriesId);

      // Parmi la série : ceux déjà faits + l'événement qu'on valide maintenant
      const doneEvents = seriesEvents
        .filter(evt => evt.status === 'done' || evt.id === eventId)
        .map(evt => evt.id === eventId ? { ...evt, status: 'done' } : evt);

      // Les événements "planned" restants (pas celui qu'on valide)
      const plannedEvents = seriesEvents
        .filter(evt => evt.status === 'planned' && evt.id !== eventId);

      // Recalculer les dates des planned à partir de l'événement validé
      let currentDate = validatedEvent.date;
      const updatedPlanned = plannedEvents
        .sort((a, b) => (a.seriesOrder ?? 0) - (b.seriesOrder ?? 0))
        .map(evt => {
          currentDate = advanceDate(
            currentDate,
            recurrenceType,
            recurrenceInterval || 1
          );
          return { ...evt, date: currentDate };
        });

      return {
        ...state,
        [patientId]: [...otherEvents, ...doneEvents, ...updatedPlanned],
      };
    }

    default:
      return state;
  }
}
