/* ===========================================
   TIMELINE TRACK — Marqueurs temporels

   Génère les lignes verticales selon le zoom :
   - Dézoomé : seulement les années
   - Moyen : + les mois
   - Zoomé : + les semaines (S1, S2...)
   - Très zoomé : + les jours (1, 2, 3...)

   Les marqueurs s'adaptent automatiquement
   au niveau de zoom pour rester lisibles.
   =========================================== */

import { useMemo } from 'react';
import {
  format,
  addMonths,
  addWeeks,
  addDays,
  startOfMonth,
  startOfWeek,
  differenceInMonths,
  differenceInWeeks,
  differenceInDays,
  getISOWeek,
} from 'date-fns';
import { fr } from 'date-fns/locale';
import { RANGE_YEARS, HEADER_HEIGHT } from '../../constants/timeline';
import styles from './TimelineTrack.module.css';

export default function TimelineTrack({ zoomLevel, dateToPosition }) {

  // --- Niveaux de détail selon le zoom ---
  // Plus on zoome, plus on affiche de détails
  const showMonths = zoomLevel > 2;    // mois visibles au-dessus de 2 px/jour
  const showWeeks = zoomLevel > 8;     // semaines visibles au-dessus de 8 px/jour
  const showDays = zoomLevel > 40;     // jours visibles au-dessus de 40 px/jour

  // --- Marqueurs de MOIS et ANNÉES (toujours générés) ---
  const monthMarkers = useMemo(() => {
    const today = new Date();
    const startDate = addMonths(today, -RANGE_YEARS * 12);
    const endDate = addMonths(today, RANGE_YEARS * 12);
    const totalMonths = differenceInMonths(endDate, startDate);

    const result = [];
    let currentDate = startOfMonth(startDate);

    for (let i = 0; i <= totalMonths; i++) {
      const dateStr = format(currentDate, 'yyyy-MM-dd');
      const position = dateToPosition(dateStr);
      const isJanuary = currentDate.getMonth() === 0;

      result.push({
        id: `m-${dateStr}`,
        position,
        isJanuary,
        monthLabel: format(currentDate, 'MMM', { locale: fr }),
        yearLabel: format(currentDate, 'yyyy'),
      });

      currentDate = addMonths(currentDate, 1);
    }
    return result;
  }, [zoomLevel, dateToPosition]);

  // --- Marqueurs de SEMAINES (générés seulement si zoomé assez) ---
  const weekMarkers = useMemo(() => {
    if (!showWeeks) return [];

    const today = new Date();
    // On réduit la plage pour les semaines (5 ans suffit, sinon trop de marqueurs)
    const rangeYears = Math.min(RANGE_YEARS, 5);
    const startDate = addMonths(today, -rangeYears * 12);
    const endDate = addMonths(today, rangeYears * 12);
    const totalWeeks = differenceInWeeks(endDate, startDate);

    const result = [];
    let currentDate = startOfWeek(startDate, { locale: fr });

    for (let i = 0; i <= totalWeeks; i++) {
      const dateStr = format(currentDate, 'yyyy-MM-dd');
      const position = dateToPosition(dateStr);
      const weekNum = getISOWeek(currentDate);

      result.push({
        id: `w-${dateStr}`,
        position,
        label: `S${weekNum}`,
      });

      currentDate = addWeeks(currentDate, 1);
    }
    return result;
  }, [zoomLevel, dateToPosition, showWeeks]);

  // --- Marqueurs de JOURS (générés seulement si très zoomé) ---
  const dayMarkers = useMemo(() => {
    if (!showDays) return [];

    const today = new Date();
    // Plage encore plus réduite pour les jours (1 an)
    const startDate = addMonths(today, -6);
    const endDate = addMonths(today, 6);
    const totalDays = differenceInDays(endDate, startDate);

    const result = [];
    let currentDate = startDate;

    for (let i = 0; i <= totalDays; i++) {
      const dateStr = format(currentDate, 'yyyy-MM-dd');
      const position = dateToPosition(dateStr);
      const dayNum = currentDate.getDate();
      const isMonday = currentDate.getDay() === 1;

      result.push({
        id: `d-${dateStr}`,
        position,
        label: `${dayNum}`,
        dayName: format(currentDate, 'EEE', { locale: fr }),
        isMonday,
      });

      currentDate = addDays(currentDate, 1);
    }
    return result;
  }, [zoomLevel, dateToPosition, showDays]);

  return (
    <div className={styles.trackHeader} style={{ height: HEADER_HEIGHT }}>

      {/* --- Marqueurs de jours --- */}
      {showDays && dayMarkers.map(marker => (
        <div
          key={marker.id}
          className={styles.marker}
          style={{ left: marker.position }}
        >
          <div className={`${styles.line} ${styles.dayLine}`} />
          <div className={styles.label}>
            <span className={styles.dayLabel}>
              {marker.dayName} {marker.label}
            </span>
          </div>
        </div>
      ))}

      {/* --- Marqueurs de semaines --- */}
      {showWeeks && !showDays && weekMarkers.map(marker => (
        <div
          key={marker.id}
          className={styles.marker}
          style={{ left: marker.position }}
        >
          <div className={`${styles.line} ${styles.weekLine}`} />
          <div className={styles.label}>
            <span className={styles.weekLabel}>{marker.label}</span>
          </div>
        </div>
      ))}

      {/* --- Marqueurs de mois et années --- */}
      {monthMarkers.map(marker => (
        <div
          key={marker.id}
          className={styles.marker}
          style={{ left: marker.position }}
        >
          <div
            className={`${styles.line} ${marker.isJanuary ? styles.yearLine : styles.monthLine}`}
          />
          <div className={styles.label}>
            {marker.isJanuary ? (
              <span className={styles.yearLabel}>{marker.yearLabel}</span>
            ) : showMonths ? (
              <span className={styles.monthLabel}>{marker.monthLabel}</span>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}
