/* ===========================================
   EVENT CARD — Carte compacte sur la timeline

   Couleurs selon le statut :
   - Vert  : validé (done)
   - Bleu  : planned, pas encore en retard (< 1 mois)
   - Jaune : planned, retard entre 1 et 3 mois
   - Rouge : planned, retard >= 3 mois

   Le bouton ✓ valide l'événement. Pour les récurrents,
   ça décale tous les suivants de la série.
   =========================================== */

import { differenceInDays, parseISO } from 'date-fns';
import { Check, Paperclip } from 'lucide-react';
import { getCategoryById, DEFAULT_CATEGORY_COLOR } from '../../constants/medicalCategories';
import AttachmentTooltip from './AttachmentTooltip';
import CategoryIcon from './CategoryIcon';
import styles from './EventCard.module.css';

// Couleurs des 4 états
const STATUS_COLORS = {
  done:     '#16a34a', // vert
  future:   '#3b82f6', // bleu
  late:     '#f59e0b', // jaune
  critical: '#ef4444', // rouge
};

/**
 * Calcule la couleur selon le statut et le retard.
 * @param {object} event
 * @returns {{ statusColor: string, statusLabel: string }}
 */
function getStatusInfo(event) {
  if (event.status === 'done') {
    return { statusColor: STATUS_COLORS.done, statusLabel: 'Accompli' };
  }

  // Événement planned → calculer le retard
  const today = new Date();
  const eventDate = parseISO(event.date);
  const daysLate = differenceInDays(today, eventDate);

  if (daysLate < 30) {
    // Moins de 1 mois de retard → pas vraiment en retard
    return { statusColor: STATUS_COLORS.future, statusLabel: 'À venir' };
  }

  if (daysLate < 90) {
    // Retard entre 1 et 3 mois → jaune
    return { statusColor: STATUS_COLORS.late, statusLabel: 'En retard' };
  }

  // Retard >= 3 mois → rouge
  return { statusColor: STATUS_COLORS.critical, statusLabel: 'Retard critique' };
}

export default function EventCard({
  event,
  left,
  top,
  onClick,
  onValidate,
  onDragStart,
  isDragging = false,
}) {
  const catInfo = getCategoryById(event.category);
  const catColor = catInfo ? catInfo.color : DEFAULT_CATEGORY_COLOR;
  const label = catInfo ? catInfo.label : 'Non classé';
  const isPlanned = event.status === 'planned';
  const isRecurrent = !!event.seriesId;
  const hasAttachments = event.attachments && event.attachments.length > 0;

  // Couleur selon statut/retard
  const { statusColor, statusLabel } = getStatusInfo(event);

  // Valider rapidement sans ouvrir la modal
  const handleValidateClick = (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (onValidate) {
      onValidate(event);
    }
  };

  // MouseDown : le parent gère la distinction clic vs drag
  const handleMouseDown = (e) => {
    if (e.target.closest('button')) return;
    if (e.button !== 0) return;
    if (onDragStart) onDragStart(event, e);
  };

  // Classe CSS
  let cardClass = styles.card;
  if (isDragging) {
    cardClass += ` ${styles.dragging}`;
  }

  // Tooltip texte
  const tooltipText = `${event.title}\n${label}${catInfo ? ' (' + catInfo.groupLabel + ')' : ''}\n${event.date}\n${statusLabel}${isRecurrent ? '\nRécurrence' : ''}${event.notes ? '\n' + event.notes : ''}`;

  return (
    <div
      className={cardClass}
      style={{
        left,
        top,
        borderColor: statusColor,
        borderStyle: isPlanned ? 'dashed' : 'solid',
      }}
      data-no-drag
      title={isDragging ? '' : tooltipText}
      onMouseDown={handleMouseDown}
    >
      {/* Icône de catégorie — couleur = statut */}
      <div
        className={styles.iconBox}
        style={{ backgroundColor: statusColor }}
      >
        <CategoryIcon
          groupId={catInfo ? catInfo.groupId : null}
          size={16}
          color="white"
        />
      </div>

      {/* Contenu — fond teinté par la couleur catégorie */}
      <div
        className={styles.content}
        style={{ backgroundColor: catColor + '42' }}
      >
        <span className={styles.title}>{event.title}</span>
        <span className={styles.category} style={{ color: catColor }}>
          {label}
        </span>
        {/* Indicateurs en ligne */}
        <div className={styles.badges}>
          {isRecurrent && isPlanned && (
            <span className={styles.recurrenceBadge}>Récurrence</span>
          )}
          {!isRecurrent && isPlanned && (
            <span className={styles.plannedBadge}>Prévu</span>
          )}
          {hasAttachments && (
            <AttachmentTooltip attachments={event.attachments}>
              <span className={styles.attachmentBadge}>
                <Paperclip size={10} />
                {event.attachments.length}
              </span>
            </AttachmentTooltip>
          )}
        </div>
      </div>

      {/* Bouton de validation rapide */}
      {isPlanned && (
        <button
          className={styles.validateBtn}
          onClick={handleValidateClick}
          title={isRecurrent ? 'Valider (décale les suivants)' : 'Marquer comme accompli'}
          data-no-drag
        >
          <Check size={12} />
        </button>
      )}
    </div>
  );
}
