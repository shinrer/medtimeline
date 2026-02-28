/* ===========================================
   MINI TIMELINE — Aperçu visuel des événements
   d'un modèle par rapport à T0.

   Barre horizontale avec :
   - Un marqueur T0
   - Des pastilles colorées pour chaque événement
   - Tooltip au survol (titre + date si baseDate fourni)

   Non interactif (lecture seule).
   =========================================== */

import { useMemo } from 'react';
import { getCategoryById } from '../../constants/medicalCategories';
import { offsetToDays, offsetToLabel, calculateEventDate } from '../../lib/offsetCalculation';
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import styles from './MiniTimeline.module.css';

// Marge minimum en jours si tout est à T0
const MIN_RANGE_DAYS = 90;
// Marge autour du min/max (en % de la plage)
const PADDING_RATIO = 0.15;

export default function MiniTimeline({ items, baseDate }) {
  // Calculer les positions de chaque événement
  const { events, minDay, maxDay, t0Position } = useMemo(() => {
    // Filtrer les items valides (titre + catégorie)
    const validItems = (items || []).filter(item => item.title && item.category);

    if (validItems.length === 0) {
      return { events: [], minDay: -MIN_RANGE_DAYS, maxDay: MIN_RANGE_DAYS, t0Position: 50 };
    }

    // Convertir tous les offsets en jours
    const eventsWithDays = validItems.map(item => ({
      ...item,
      days: offsetToDays(item.offsetValue || 0, item.offsetUnit || 'months'),
    }));

    // Trouver min/max
    let min = Math.min(0, ...eventsWithDays.map(e => e.days));
    let max = Math.max(0, ...eventsWithDays.map(e => e.days));

    // S'assurer d'une plage minimale
    if (max - min < MIN_RANGE_DAYS) {
      const center = (min + max) / 2;
      min = center - MIN_RANGE_DAYS / 2;
      max = center + MIN_RANGE_DAYS / 2;
    }

    // Ajouter du padding
    const padding = (max - min) * PADDING_RATIO;
    min -= padding;
    max += padding;

    const range = max - min;

    // Position de T0 en pourcentage
    const t0Pos = ((0 - min) / range) * 100;

    // Position de chaque événement en pourcentage
    const positioned = eventsWithDays.map(item => {
      const catInfo = getCategoryById(item.category);
      return {
        ...item,
        position: ((item.days - min) / range) * 100,
        color: catInfo ? catInfo.color : '#6b7280',
        catLabel: catInfo ? catInfo.label : '',
        offsetLabel: offsetToLabel(item.offsetValue || 0, item.offsetUnit || 'months'),
        dateLabel: baseDate
          ? format(parseISO(calculateEventDate(baseDate, item.offsetValue || 0, item.offsetUnit || 'months')), 'dd MMM yyyy', { locale: fr })
          : null,
      };
    });

    return { events: positioned, minDay: min, maxDay: max, t0Position: t0Pos };
  }, [items, baseDate]);

  // Générer des repères (ticks) sur la timeline
  // (Hook appelé avant tout return conditionnel pour respecter les règles React)
  const ticks = useMemo(() => {
    if (events.length === 0) return [];

    const range = maxDay - minDay;
    const result = [];

    // Déterminer le pas entre les ticks (en jours)
    let step;
    if (range <= 60)       step = 7;    // tous les 7 jours
    else if (range <= 180) step = 30;   // tous les mois
    else if (range <= 730) step = 90;   // tous les 3 mois
    else                   step = 365;  // tous les ans

    // Aligner le premier tick
    const firstTick = Math.ceil(minDay / step) * step;

    for (let d = firstTick; d <= maxDay; d += step) {
      const pos = ((d - minDay) / range) * 100;
      let label;
      if (step <= 7) label = `${d}j`;
      else if (step <= 30) label = `${Math.round(d / 30)}m`;
      else if (step <= 90) label = `${Math.round(d / 30)}m`;
      else label = `${Math.round(d / 365)}a`;

      // Label spécial pour 0
      if (d === 0) label = 'T0';

      result.push({ position: pos, label, isT0: d === 0 });
    }

    return result;
  }, [events.length, minDay, maxDay]);

  // Si aucun événement valide, ne rien afficher
  if (events.length === 0) return null;

  return (
    <div className={styles.container}>
      {/* Barre horizontale */}
      <div className={styles.track}>
        {/* Ligne de base */}
        <div className={styles.line} />

        {/* Repères */}
        {ticks.map((tick, i) => (
          <div
            key={i}
            className={`${styles.tick} ${tick.isT0 ? styles.tickT0 : ''}`}
            style={{ left: `${tick.position}%` }}
          >
            <div className={styles.tickLine} />
            <span className={styles.tickLabel}>{tick.label}</span>
          </div>
        ))}

        {/* Marqueur T0 */}
        <div
          className={styles.t0Marker}
          style={{ left: `${t0Position}%` }}
        >
          <div className={styles.t0Line} />
          <span className={styles.t0Label}>T0</span>
        </div>

        {/* Pastilles d'événements */}
        {events.map((evt, i) => (
          <div
            key={i}
            className={styles.eventDot}
            style={{
              left: `${evt.position}%`,
              backgroundColor: evt.color,
            }}
            title={`${evt.title}\n${evt.catLabel}\n${evt.offsetLabel}${evt.dateLabel ? '\n' + evt.dateLabel : ''}`}
          >
            {/* Ligne verticale reliant le dot à la barre */}
            <div
              className={styles.eventStem}
              style={{ backgroundColor: evt.color }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
