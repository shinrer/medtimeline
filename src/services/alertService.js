/* ===========================================
   SERVICE ALERTES — Détection automatique

   Analyse les données patients + événements pour
   générer des alertes sur TOUT événement :

   🟡 JAUNE (warning) :
      - Événement "planned" en retard de 1 à 3 mois
      - Droits Carte Vitale < 90 jours

   🔴 ROUGE (critical) :
      - Événement "planned" en retard de plus de 3 mois
      - Droits Carte Vitale expirés ou < 30 jours

   Avant 1 mois de retard → pas d'alerte.

   Chaque alerte a la structure :
   {
     id,              // identifiant unique
     type,            // 'event' | 'droits'
     severity,        // 'critical' | 'warning'
     patientId,
     patientName,
     title,           // Titre court
     description,     // Description détaillée
     dueDate,         // Date concernée (ISO string ou null)
     category,        // Catégorie de l'événement (pour l'icône)
   }
   =========================================== */

import { differenceInDays, parseISO, format } from 'date-fns';
import { fr } from 'date-fns/locale';

// ─── Configuration des seuils ────────────────

// Événements — seuil de retard en jours
const EVENT_OVERDUE_WARNING_DAYS = 30;   // > 1 mois de retard = jaune
const EVENT_OVERDUE_CRITICAL_DAYS = 90;  // > 3 mois de retard = rouge

// Droits Carte Vitale
const DROITS_CRITICAL_DAYS = 30;
const DROITS_WARNING_DAYS = 90;

/* -------------------------------------------
   computePatientAlerts(patient, patientEvents)

   Calcule toutes les alertes pour UN patient.
   ------------------------------------------- */
export function computePatientAlerts(patient, patientEvents = []) {
  const alerts = [];
  const today = new Date();
  const todayStr = format(today, 'yyyy-MM-dd');

  // ── 1. Alertes sur TOUS les événements "planned" ──
  const plannedEvents = patientEvents.filter(evt => evt.status === 'planned');

  plannedEvents.forEach(evt => {
    if (!evt.date) return;

    const evtDate = parseISO(evt.date);
    const daysDiff = differenceInDays(evtDate, today);

    // On ne s'intéresse qu'aux événements en retard (date passée)
    if (daysDiff >= 0) return; // pas encore passé, pas d'alerte

    const daysOverdue = Math.abs(daysDiff);

    // Moins de 1 mois de retard → pas d'alerte
    if (daysOverdue < EVENT_OVERDUE_WARNING_DAYS) return;

    // ── ÉVÉNEMENT EN RETARD ≥ 1 MOIS ──
    const severity = daysOverdue >= EVENT_OVERDUE_CRITICAL_DAYS ? 'critical' : 'warning';

    // Afficher en mois/années pour plus de lisibilité
    const monthsOverdue = Math.floor(daysOverdue / 30);
    const yearsOverdue = Math.floor(daysOverdue / 365);
    const remainingMonths = monthsOverdue - (yearsOverdue * 12);

    let delayText;
    if (yearsOverdue >= 2) {
      delayText = `${yearsOverdue} ans`;
    } else if (yearsOverdue === 1 && remainingMonths > 0) {
      delayText = `1 an et ${remainingMonths} mois`;
    } else {
      delayText = `${monthsOverdue} mois`;
    }

    alerts.push({
      id: `event-overdue-${evt.id}`,
      type: 'event',
      severity,
      patientId: patient.id,
      patientName: patient.name,
      title: evt.title || 'Événement sans titre',
      description: `En retard de ${delayText} — prévu le ${formatDateFr(evt.date)}.`,
      dueDate: evt.date,
      category: evt.category || null,
    });
  });

  // ── 2. Alertes fin de droits Carte Vitale ──
  if (patient.droits && patient.droits.dateFinDroits) {
    const endDate = parseISO(patient.droits.dateFinDroits);
    const daysLeft = differenceInDays(endDate, today);

    if (daysLeft < 0) {
      alerts.push({
        id: `droits-expired-${patient.id}`,
        type: 'droits',
        severity: 'critical',
        patientId: patient.id,
        patientName: patient.name,
        title: 'Droits Carte Vitale expirés',
        description: `Expirés depuis le ${formatDateFr(patient.droits.dateFinDroits)}. Mise à jour nécessaire.`,
        dueDate: patient.droits.dateFinDroits,
        category: null,
      });
    } else if (daysLeft <= DROITS_CRITICAL_DAYS) {
      alerts.push({
        id: `droits-critical-${patient.id}`,
        type: 'droits',
        severity: 'critical',
        patientId: patient.id,
        patientName: patient.name,
        title: 'Droits Carte Vitale — expiration imminente',
        description: `Expiration dans ${daysLeft} jour${daysLeft > 1 ? 's' : ''} (${formatDateFr(patient.droits.dateFinDroits)}).`,
        dueDate: patient.droits.dateFinDroits,
        category: null,
      });
    } else if (daysLeft <= DROITS_WARNING_DAYS) {
      alerts.push({
        id: `droits-warning-${patient.id}`,
        type: 'droits',
        severity: 'warning',
        patientId: patient.id,
        patientName: patient.name,
        title: 'Droits Carte Vitale à renouveler',
        description: `Expiration dans ${daysLeft} jours (${formatDateFr(patient.droits.dateFinDroits)}).`,
        dueDate: patient.droits.dateFinDroits,
        category: null,
      });
    }
  }

  return alerts;
}

/* -------------------------------------------
   computeAllAlerts(patients, allEvents)

   Calcule les alertes pour TOUS les patients.
   Retourne :
   {
     byPatient: { [patientId]: [...alerts] },
     all: [...toutes les alertes triées],
     counts: { critical, warning, total },
   }
   ------------------------------------------- */
export function computeAllAlerts(patients, allEvents) {
  const byPatient = {};
  const all = [];

  patients.forEach(patient => {
    const patientEvents = allEvents[patient.id] || [];
    const patientAlerts = computePatientAlerts(patient, patientEvents);
    byPatient[patient.id] = patientAlerts;
    all.push(...patientAlerts);
  });

  // Trier : critiques (rouge) d'abord, puis warning (jaune)
  const severityOrder = { critical: 0, warning: 1 };
  all.sort((a, b) => {
    const sev = severityOrder[a.severity] - severityOrder[b.severity];
    if (sev !== 0) return sev;
    // À sévérité égale, trier par date (plus urgent en premier)
    if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    return 0;
  });

  const counts = {
    critical: all.filter(a => a.severity === 'critical').length,
    warning: all.filter(a => a.severity === 'warning').length,
    total: all.length,
  };

  return { byPatient, all, counts };
}

/* -------------------------------------------
   Utilitaires
   ------------------------------------------- */

function formatDateFr(dateStr) {
  if (!dateStr) return '';
  try {
    return format(parseISO(dateStr), 'd MMM yyyy', { locale: fr });
  } catch {
    return dateStr;
  }
}

/* -------------------------------------------
   Constantes exportées (pour les composants UI)
   ------------------------------------------- */
export const ALERT_TYPE_CONFIG = {
  event: {
    label: 'Événement',
    color: '#3b82f6',
  },
  droits: {
    label: 'Carte Vitale',
    color: '#f59e0b',
  },
};

export const ALERT_SEVERITY_CONFIG = {
  critical: {
    label: 'Critique',
    color: '#ef4444',
    bgColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  warning: {
    label: 'En retard',
    color: '#f59e0b',
    bgColor: 'rgba(245, 158, 11, 0.1)',
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
};
