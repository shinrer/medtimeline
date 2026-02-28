/* ===========================================
   ALERTS PANEL — Panneau d'alertes du Dashboard

   Vue compacte : alertes regroupées par patient.
   Chaque ligne-patient est cliquable et montre
   un résumé (ex: "3 🔴  2 🟡").
   On peut déplier un patient pour voir le détail.

   Limité à 5 patients visibles par défaut,
   avec un bouton "Voir les X autres".
   =========================================== */

import { useState, useMemo } from 'react';
import {
  Bell, AlertTriangle, CreditCard, CalendarClock,
  ChevronDown, ChevronRight, ExternalLink
} from 'lucide-react';
import { ALERT_SEVERITY_CONFIG } from '../../services/alertService';
import styles from './AlertsPanel.module.css';

const TYPE_ICONS = {
  event: CalendarClock,
  droits: CreditCard,
};

// Nombre de patients affichés par défaut
const DEFAULT_VISIBLE = 5;

export default function AlertsPanel({ alertsData, onSelectPatient }) {
  const [isOpen, setIsOpen] = useState(true);
  const [expandedPatients, setExpandedPatients] = useState(new Set());
  const [showAll, setShowAll] = useState(false);

  if (!alertsData || alertsData.all.length === 0) return null;

  const { byPatient, counts } = alertsData;

  // Regrouper par patient, trier par sévérité max (rouge d'abord)
  const patientGroups = useMemo(() => {
    const groups = [];
    for (const [patientId, alerts] of Object.entries(byPatient)) {
      if (alerts.length === 0) continue;
      const critCount = alerts.filter(a => a.severity === 'critical').length;
      const warnCount = alerts.filter(a => a.severity === 'warning').length;
      groups.push({
        patientId,
        patientName: alerts[0].patientName,
        alerts,
        critCount,
        warnCount,
        total: alerts.length,
        // Score de tri : rouge pèse plus que jaune
        score: critCount * 1000 + warnCount,
      });
    }
    groups.sort((a, b) => b.score - a.score);
    return groups;
  }, [byPatient]);

  const visibleGroups = showAll ? patientGroups : patientGroups.slice(0, DEFAULT_VISIBLE);
  const hiddenCount = patientGroups.length - DEFAULT_VISIBLE;

  const togglePatient = (patientId) => {
    setExpandedPatients(prev => {
      const next = new Set(prev);
      next.has(patientId) ? next.delete(patientId) : next.add(patientId);
      return next;
    });
  };

  return (
    <div className={styles.panel}>
      {/* Header */}
      <button className={styles.header} onClick={() => setIsOpen(!isOpen)}>
        <div className={styles.headerLeft}>
          {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          <Bell size={18} className={styles.bellIcon} />
          <span className={styles.headerTitle}>Alertes</span>
          <div className={styles.severityCounts}>
            {counts.critical > 0 && (
              <span className={`${styles.severityBadge} ${styles.badgeCritical}`}>
                {counts.critical}
              </span>
            )}
            {counts.warning > 0 && (
              <span className={`${styles.severityBadge} ${styles.badgeWarning}`}>
                {counts.warning}
              </span>
            )}
          </div>
        </div>
        <span className={styles.headerCount}>
          {patientGroups.length} patient{patientGroups.length > 1 ? 's' : ''} · {counts.total} alerte{counts.total > 1 ? 's' : ''}
        </span>
      </button>

      {/* Contenu */}
      {isOpen && (
        <div className={styles.content}>
          {/* Liste groupée par patient */}
          <div className={styles.patientList}>
            {visibleGroups.map(group => {
              const isExpanded = expandedPatients.has(group.patientId);

              return (
                <div key={group.patientId} className={styles.patientGroup}>
                  {/* Ligne résumé patient */}
                  <div className={styles.patientRow}>
                    <button
                      className={styles.patientExpandBtn}
                      onClick={() => togglePatient(group.patientId)}
                    >
                      {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>

                    <button
                      className={styles.patientInfo}
                      onClick={() => onSelectPatient?.(group.patientId)}
                      title={`Ouvrir la fiche de ${group.patientName}`}
                    >
                      <span className={styles.patientName}>{group.patientName}</span>
                      <div className={styles.patientBadges}>
                        {group.critCount > 0 && (
                          <span className={styles.countBadgeCritical}>
                            {group.critCount} 🔴
                          </span>
                        )}
                        {group.warnCount > 0 && (
                          <span className={styles.countBadgeWarning}>
                            {group.warnCount} 🟡
                          </span>
                        )}
                      </div>
                      <ExternalLink size={12} className={styles.patientGoIcon} />
                    </button>
                  </div>

                  {/* Détail des alertes (déplié) */}
                  {isExpanded && (
                    <div className={styles.alertDetails}>
                      {group.alerts.map(alert => {
                        const Icon = TYPE_ICONS[alert.type] || AlertTriangle;
                        const sevConfig = ALERT_SEVERITY_CONFIG[alert.severity];
                        return (
                          <div
                            key={alert.id}
                            className={styles.alertDetailItem}
                            style={{
                              '--alert-bg': sevConfig.bgColor,
                              '--alert-border': sevConfig.borderColor,
                            }}
                          >
                            <Icon size={14} style={{ color: sevConfig.color, flexShrink: 0 }} />
                            <div className={styles.alertDetailText}>
                              <span className={styles.alertDetailTitle}>{alert.title}</span>
                              <span className={styles.alertDetailDesc}>{alert.description}</span>
                            </div>
                            <span
                              className={styles.alertSeverityDot}
                              style={{ backgroundColor: sevConfig.color }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Bouton "Voir les X autres" */}
          {!showAll && hiddenCount > 0 && (
            <button className={styles.showMoreBtn} onClick={() => setShowAll(true)}>
              Voir {hiddenCount} autre{hiddenCount > 1 ? 's' : ''} patient{hiddenCount > 1 ? 's' : ''}
            </button>
          )}
          {showAll && hiddenCount > 0 && (
            <button className={styles.showMoreBtn} onClick={() => setShowAll(false)}>
              Réduire
            </button>
          )}
        </div>
      )}
    </div>
  );
}
