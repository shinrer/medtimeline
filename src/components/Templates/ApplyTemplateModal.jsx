/* ===========================================
   APPLY TEMPLATE — Appliquer un modèle à un patient

   Étapes :
   1. Choisir un modèle dans la liste
   2. Choisir une date de référence (T0)
   3. Voir l'aperçu avec la mini-timeline
   4. Clic "Appliquer" → crée les événements
      à T0 + offset pour chaque item

   Depuis ici on peut aussi ouvrir le
   TemplateManagerModal pour gérer les modèles.
   =========================================== */

import { useState } from 'react';
import { X, Layers, Calendar, Check, Settings, Repeat } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useApp } from '../../store/AppProvider';
import { loadTemplates } from '../../store/templateStore';
import { getCategoryById } from '../../constants/medicalCategories';
import { calculateEventDate, offsetToLabel } from '../../lib/offsetCalculation';
import MiniTimeline from './MiniTimeline';
import TemplateManagerModal from './TemplateManagerModal';
import styles from './ApplyTemplateModal.module.css';

export default function ApplyTemplateModal({ onClose }) {
  const { currentPatient, eventDispatch } = useApp();

  // Liste des modèles
  const [templates, setTemplates] = useState(() => loadTemplates());

  // Modèle sélectionné
  const [selectedId, setSelectedId] = useState(null);

  // Date de référence (T0)
  const [refDate, setRefDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  // Sous-modal de gestion
  const [showManager, setShowManager] = useState(false);

  // Confirmation après application
  const [applied, setApplied] = useState(false);
  const [appliedCount, setAppliedCount] = useState(0);

  const selectedTemplate = templates.find(t => t.id === selectedId);

  // --- Appliquer le modèle ---
  const handleApply = () => {
    if (!selectedTemplate || !currentPatient || !refDate) return;

    // Créer un événement pour chaque item du modèle
    // avec la date calculée = T0 + offset
    selectedTemplate.items.forEach((item, index) => {
      const eventDate = calculateEventDate(
        refDate,
        item.offsetValue || 0,
        item.offsetUnit || 'months'
      );

      eventDispatch({
        type: 'ADD_EVENT',
        payload: {
          patientId: currentPatient.id,
          event: {
            id: `${Date.now()}-${index}`,
            title: item.title,
            date: eventDate,
            category: item.category,
            status: 'planned',
            notes: '',
            attachments: [],
            recurrenceType: item.recurrenceType || 'none',
            recurrenceInterval: item.recurrenceInterval || 1,
            recurrenceEndType: item.recurrenceEndType || 'never',
            recurrenceEndDate: item.recurrenceEndDate || null,
            recurrenceEndCount: item.recurrenceEndCount || null,
          },
        },
      });
    });

    setAppliedCount(selectedTemplate.items.length);
    setApplied(true);
  };

  // --- Fermer le gestionnaire et rafraîchir la liste ---
  const handleManagerClose = () => {
    setShowManager(false);
    setTemplates(loadTemplates());
  };

  // Fermer si clic sur le fond
  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <>
      <div className="modal-overlay" onClick={handleOverlayClick}>
        <div className="modal-content" style={{ width: 560, padding: 24 }}>

          {/* En-tête */}
          <div className={styles.header}>
            <Layers size={20} className={styles.headerIcon} />
            <h3>Appliquer un modèle</h3>
            <button className={styles.closeBtn} onClick={onClose}>
              <X size={18} />
            </button>
          </div>

          {/* ── Message de confirmation ── */}
          {applied ? (
            <div className={styles.successView}>
              <div className={styles.successIcon}>
                <Check size={32} />
              </div>
              <p className={styles.successText}>
                {appliedCount} événement{appliedCount > 1 ? 's' : ''} ajouté{appliedCount > 1 ? 's' : ''} à la timeline !
              </p>
              <button className="btn-primary" onClick={onClose}>
                Fermer
              </button>
            </div>
          ) : (
            <>
              {/* ── Sélection du modèle ── */}
              <div className={styles.section}>
                <div className={styles.sectionHeader}>
                  <label>Choisir un modèle</label>
                  <button
                    type="button"
                    className={styles.manageLink}
                    onClick={() => setShowManager(true)}
                  >
                    <Settings size={13} />
                    Gérer les modèles
                  </button>
                </div>

                {templates.length === 0 ? (
                  <div className={styles.emptyState}>
                    <p>Aucun modèle disponible.</p>
                    <button
                      type="button"
                      className={styles.createLink}
                      onClick={() => setShowManager(true)}
                    >
                      Créer votre premier modèle
                    </button>
                  </div>
                ) : (
                  <div className={styles.templateGrid}>
                    {templates.map(tpl => (
                      <button
                        key={tpl.id}
                        className={`${styles.templateOption} ${selectedId === tpl.id ? styles.templateSelected : ''}`}
                        onClick={() => setSelectedId(tpl.id)}
                      >
                        <span className={styles.templateName}>{tpl.name}</span>
                        <span className={styles.templateCount}>
                          {tpl.items.length} évt{tpl.items.length > 1 ? 's' : ''}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* ── Date de référence (T0) ── */}
              {selectedTemplate && (
                <div className={styles.section}>
                  <label htmlFor="refDate">Date de référence (T0)</label>
                  <div className={styles.dateRow}>
                    <Calendar size={16} className={styles.dateIcon} />
                    <input
                      id="refDate"
                      type="date"
                      value={refDate}
                      onChange={(e) => setRefDate(e.target.value)}
                      className={styles.dateInput}
                    />
                  </div>
                  <span className={styles.dateHint}>
                    Les événements seront répartis autour de cette date selon leurs décalages.
                  </span>
                </div>
              )}

              {/* ── Mini-timeline de prévisualisation ── */}
              {selectedTemplate && (
                <div className={styles.section}>
                  <label>Aperçu sur la timeline</label>
                  <MiniTimeline
                    items={selectedTemplate.items}
                    baseDate={refDate}
                  />
                </div>
              )}

              {/* ── Aperçu détaillé des événements ── */}
              {selectedTemplate && (
                <div className={styles.section}>
                  <label>Événements qui seront créés</label>
                  <div className={styles.previewList}>
                    {selectedTemplate.items.map((item, i) => {
                      const catInfo = getCategoryById(item.category);
                      const eventDate = calculateEventDate(
                        refDate,
                        item.offsetValue || 0,
                        item.offsetUnit || 'months'
                      );
                      const dateFormatted = format(
                        parseISO(eventDate),
                        'dd MMM yyyy',
                        { locale: fr }
                      );
                      const label = offsetToLabel(
                        item.offsetValue || 0,
                        item.offsetUnit || 'months'
                      );

                      const hasRecurrence = item.recurrenceType && item.recurrenceType !== 'none';

                      return (
                        <div key={i} className={styles.previewItem}>
                          {catInfo && (
                            <span
                              className={styles.previewDot}
                              style={{ backgroundColor: catInfo.color }}
                            />
                          )}
                          <span className={styles.previewTitle}>
                            {item.title}
                            {hasRecurrence && (
                              <Repeat size={11} className={styles.previewRecurrenceIcon} />
                            )}
                          </span>
                          <span className={styles.previewOffset}>{label}</span>
                          <span className={styles.previewDate}>{dateFormatted}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ── Actions ── */}
              <div className={styles.actions}>
                <div className={styles.actionsSpacer} />
                <button type="button" className="btn-secondary" onClick={onClose}>
                  Annuler
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={!selectedTemplate || !refDate}
                  onClick={handleApply}
                >
                  Appliquer ({selectedTemplate ? selectedTemplate.items.length : 0} événements)
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Sous-modal de gestion des modèles */}
      {showManager && (
        <TemplateManagerModal onClose={handleManagerClose} />
      )}
    </>
  );
}
