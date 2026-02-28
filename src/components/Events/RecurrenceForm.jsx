/* ===========================================
   RECURRENCE FORM — Section récurrence dans la modal

   Permet de configurer la récurrence d'un événement :
   - Type : aucune, quotidien, hebdo, mensuel, annuel
   - Intervalle : tous les N jour(s)/semaine(s)/mois/an(s)
   - Fin : jamais, jusqu'à une date, après N occurrences

   Props :
   - recurrenceType, recurrenceInterval,
     recurrenceEndType, recurrenceEndDate, recurrenceEndCount
   - onChange(changes) : callback avec les champs modifiés
   =========================================== */

import { Repeat } from 'lucide-react';
import styles from './RecurrenceForm.module.css';

// Types de récurrence avec labels
const RECURRENCE_TYPES = [
  { value: 'none', label: 'Aucune' },
  { value: 'daily', label: 'Quotidien' },
  { value: 'weekly', label: 'Hebdomadaire' },
  { value: 'monthly', label: 'Mensuel' },
  { value: 'yearly', label: 'Annuel' },
];

// Unité affichée selon le type (singulier / pluriel)
const UNIT_LABELS = {
  daily: ['jour', 'jours'],
  weekly: ['semaine', 'semaines'],
  monthly: ['mois', 'mois'],
  yearly: ['an', 'ans'],
};

export default function RecurrenceForm({
  recurrenceType,
  recurrenceInterval,
  recurrenceEndType,
  recurrenceEndDate,
  recurrenceEndCount,
  onChange,
}) {
  const isActive = recurrenceType !== 'none';
  const unit = UNIT_LABELS[recurrenceType];

  // Mettre à jour un ou plusieurs champs
  const update = (changes) => onChange(changes);

  return (
    <div className={styles.container}>
      <label className={styles.label}>
        <Repeat size={14} />
        Récurrence
      </label>

      {/* Sélecteur de type */}
      <div className={styles.typeRow}>
        {RECURRENCE_TYPES.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            className={`${styles.typeBtn} ${recurrenceType === value ? styles.typeBtnActive : ''}`}
            onClick={() => update({
              recurrenceType: value,
              // Reset l'intervalle à 1 quand on change de type
              recurrenceInterval: value === 'none' ? 1 : recurrenceInterval,
            })}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Options détaillées (seulement si récurrence active) */}
      {isActive && (
        <div className={styles.details}>

          {/* Intervalle : "Répéter tous les [N] [unité]" */}
          <div className={styles.intervalRow}>
            <span className={styles.intervalLabel}>Tous les</span>
            <input
              type="number"
              className={styles.intervalInput}
              value={recurrenceInterval}
              min={1}
              max={999}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                if (!isNaN(val) && val >= 1) {
                  update({ recurrenceInterval: val });
                }
              }}
            />
            <span className={styles.intervalUnit}>
              {unit ? (recurrenceInterval > 1 ? unit[1] : unit[0]) : ''}
            </span>
          </div>

          {/* Condition de fin */}
          <div className={styles.endSection}>
            <span className={styles.endLabel}>Fin :</span>

            {/* Jamais */}
            <label className={styles.endOption}>
              <input
                type="radio"
                name="recurrenceEnd"
                checked={recurrenceEndType === 'never'}
                onChange={() => update({ recurrenceEndType: 'never' })}
              />
              <span>Jamais</span>
            </label>

            {/* Jusqu'à une date */}
            <label className={styles.endOption}>
              <input
                type="radio"
                name="recurrenceEnd"
                checked={recurrenceEndType === 'endDate'}
                onChange={() => update({ recurrenceEndType: 'endDate' })}
              />
              <span>Jusqu&apos;au</span>
              {recurrenceEndType === 'endDate' && (
                <input
                  type="date"
                  className={styles.endDateInput}
                  value={recurrenceEndDate || ''}
                  onChange={(e) => update({ recurrenceEndDate: e.target.value })}
                />
              )}
            </label>

            {/* Après N occurrences */}
            <label className={styles.endOption}>
              <input
                type="radio"
                name="recurrenceEnd"
                checked={recurrenceEndType === 'endCount'}
                onChange={() => update({ recurrenceEndType: 'endCount' })}
              />
              <span>Après</span>
              {recurrenceEndType === 'endCount' && (
                <>
                  <input
                    type="number"
                    className={styles.endCountInput}
                    value={recurrenceEndCount || 2}
                    min={2}
                    max={999}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (!isNaN(val) && val >= 2) {
                        update({ recurrenceEndCount: val });
                      }
                    }}
                  />
                  <span>occurrences</span>
                </>
              )}
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
