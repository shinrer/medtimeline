/* ===========================================
   PATIENT CARD — Carte individuelle d'un patient

   Affiche le nom, la date de naissance, un
   avatar avec l'initiale du prénom, et des
   badges d'alertes (rouge / jaune).
   =========================================== */

import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { AlertTriangle, CreditCard, CalendarClock } from 'lucide-react';
import styles from './PatientCard.module.css';

// Icônes par type d'alerte
const ALERT_ICONS = {
  event: CalendarClock,
  droits: CreditCard,
};

const SEVERITY_COLORS = {
  critical: '#ef4444',
  warning: '#f59e0b',
};

export default function PatientCard({ patient, onClick, alerts = [] }) {
  // Première lettre du prénom pour l'avatar
  const initial = patient.firstName
    ? patient.firstName[0].toUpperCase()
    : '?';

  // Formater la date de naissance en français
  const birthFormatted = patient.birthDate
    ? format(parseISO(patient.birthDate), 'd MMMM yyyy', { locale: fr })
    : 'Date inconnue';

  // Compter les alertes par sévérité
  const criticalCount = alerts.filter(a => a.severity === 'critical').length;
  const warningCount = alerts.filter(a => a.severity === 'warning').length;

  // Sévérité max pour le style de la carte
  const maxSeverity = criticalCount > 0 ? 'critical' : warningCount > 0 ? 'warning' : null;

  // Types d'alertes uniques pour les badges
  const alertTypes = [...new Set(alerts.map(a => a.type))];

  return (
    <button
      className={`${styles.card} ${maxSeverity ? styles[`card_${maxSeverity}`] : ''}`}
      onClick={onClick}
    >
      {/* Avatar rond avec initiale */}
      <div className={styles.avatar}>
        {initial}
        {/* Badge compteur sur l'avatar */}
        {alerts.length > 0 && (
          <span
            className={styles.alertCountBadge}
            style={{ backgroundColor: SEVERITY_COLORS[maxSeverity] }}
          >
            {alerts.length}
          </span>
        )}
      </div>

      {/* Infos */}
      <div className={styles.info}>
        <span className={styles.name}>{patient.name}</span>
        <span className={styles.birth}>Né(e) le {birthFormatted}</span>

        {/* Badges d'alertes */}
        {alertTypes.length > 0 && (
          <div className={styles.alertBadges}>
            {alertTypes.map(type => {
              const Icon = ALERT_ICONS[type] || AlertTriangle;
              const typeAlerts = alerts.filter(a => a.type === type);
              const typeSeverity = typeAlerts.some(a => a.severity === 'critical')
                ? 'critical'
                : 'warning';
              return (
                <span
                  key={type}
                  className={styles.alertBadge}
                  style={{
                    backgroundColor: `${SEVERITY_COLORS[typeSeverity]}15`,
                    borderColor: `${SEVERITY_COLORS[typeSeverity]}40`,
                    color: SEVERITY_COLORS[typeSeverity],
                  }}
                  title={typeAlerts.map(a => a.title).join('\n')}
                >
                  <Icon size={12} />
                  <span>{typeAlerts.length}</span>
                </span>
              );
            })}
          </div>
        )}
      </div>
    </button>
  );
}
