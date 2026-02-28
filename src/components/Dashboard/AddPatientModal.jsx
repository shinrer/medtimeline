/* ===========================================
   ADD PATIENT MODAL — Formulaire nouveau patient

   Un formulaire simple avec 3 champs :
   prénom, nom, date de naissance.
   =========================================== */

import { useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../../store/AppProvider';
import styles from './AddPatientModal.module.css';

export default function AddPatientModal({ onClose }) {
  const { patientDispatch } = useApp();

  // État du formulaire
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDate, setBirthDate] = useState('');

  // Soumettre le formulaire
  const handleSubmit = (e) => {
    e.preventDefault(); // Empêche le rechargement de la page

    // Vérification basique
    if (!firstName.trim() || !lastName.trim() || !birthDate) {
      return;
    }

    // Envoyer l'action au reducer
    patientDispatch({
      type: 'ADD_PATIENT',
      payload: { firstName: firstName.trim(), lastName: lastName.trim(), birthDate },
    });

    onClose(); // Fermer la modal
  };

  // Fermer si on clique sur le fond sombre
  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="modal-content" style={{ width: 420, padding: 24 }}>
        {/* En-tête */}
        <div className={styles.header}>
          <h3>Nouveau patient</h3>
          <button className={styles.closeBtn} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Formulaire */}
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <label htmlFor="firstName">Prénom</label>
            <input
              id="firstName"
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="ex: Jean"
              autoFocus
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="lastName">Nom</label>
            <input
              id="lastName"
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="ex: Dupont"
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="birthDate">Date de naissance</label>
            <input
              id="birthDate"
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
            />
          </div>

          {/* Boutons */}
          <div className={styles.actions}>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Annuler
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={!firstName.trim() || !lastName.trim() || !birthDate}
            >
              Créer le patient
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
