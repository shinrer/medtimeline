/* ===========================================
   TODAY MARKER — Ligne rouge "Aujourd'hui"

   Une simple ligne verticale rouge avec un
   label, positionnée à la date du jour.
   =========================================== */

import styles from './TodayMarker.module.css';

export default function TodayMarker({ position }) {
  return (
    <div className={styles.marker} style={{ left: position }}>
      <div className={styles.label}>AUJOURD'HUI</div>
      <div className={styles.line} />
    </div>
  );
}
