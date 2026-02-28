/* ===========================================
   CARTE VITALE MODAL — Lecture et import patient

   Ce composant gère le flux complet :
   1. "Lecture en cours..." (animation)
   2. Données lues → affichage résumé
   3. Matching : patient trouvé ou nouveau ?
   4. Action : créer le patient OU ouvrir l'existant

   C'est une "state machine" simple avec 4 étapes :
   - 'reading'  → on lit la carte (chargement)
   - 'result'   → données lues, on montre le résultat
   - 'error'    → erreur de lecture
   =========================================== */

import { useState, useEffect } from 'react';
import { X, CreditCard, UserCheck, UserPlus, RefreshCw, AlertCircle, Shield } from 'lucide-react';
import { useApp } from '../../store/AppProvider';
import {
  readCarteVitale,
  matchPatient,
  formatNIR,
  getSexLabel,
  getRegimeName,
} from '../../services/carteVitaleService';
import styles from './CarteVitaleModal.module.css';

export default function CarteVitaleModal({ onClose }) {
  const { patients, patientDispatch } = useApp();

  // --- État de la machine ---
  const [step, setStep] = useState('reading'); // 'reading' | 'result' | 'error'
  const [carteData, setCarteData] = useState(null);
  const [matchResult, setMatchResult] = useState(null); // { patient, matchType } ou null
  const [errorMsg, setErrorMsg] = useState('');

  // --- Lancer la lecture au montage ---
  useEffect(() => {
    doRead();
  }, []);

  // Fonction de lecture
  async function doRead() {
    setStep('reading');
    setCarteData(null);
    setMatchResult(null);
    setErrorMsg('');

    try {
      const data = await readCarteVitale();
      setCarteData(data);

      // Matching automatique
      const match = matchPatient(patients, data);
      setMatchResult(match);

      setStep('result');
    } catch (err) {
      setErrorMsg(err.message || 'Erreur de lecture de la carte');
      setStep('error');
    }
  }

  // --- Actions utilisateur ---

  // Créer un nouveau patient avec les données carte
  function handleCreatePatient() {
    patientDispatch({
      type: 'ADD_PATIENT_FROM_CARTE',
      payload: carteData,
    });
    onClose();
  }

  // Ouvrir le patient existant (et mettre à jour ses données carte)
  function handleOpenExisting() {
    if (!matchResult?.patient) return;

    // D'abord, mettre à jour les données carte du patient
    patientDispatch({
      type: 'UPDATE_PATIENT_FROM_CARTE',
      payload: {
        patientId: matchResult.patient.id,
        carteData,
      },
    });

    // Puis sélectionner ce patient (ouvre la timeline)
    // On doit récupérer le patient mis à jour
    const updatedPatient = {
      ...matchResult.patient,
      nir: carteData.nir,
      sex: carteData.sex,
      regime: carteData.regime,
      caisse: carteData.caisse,
      droits: carteData.droits,
      carteVitaleLastRead: new Date().toISOString(),
    };
    patientDispatch({
      type: 'SELECT_PATIENT',
      payload: updatedPatient,
    });

    onClose();
  }

  // Fermer si clic sur le fond
  function handleOverlayClick(e) {
    if (e.target === e.currentTarget) onClose();
  }

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="modal-content" style={{ width: 500, padding: 0 }}>

        {/* En-tête vert avec icône carte */}
        <div className={styles.modalHeader}>
          <div className={styles.headerLeft}>
            <CreditCard size={20} />
            <h3>Carte Vitale</h3>
          </div>
          <button className={styles.closeBtn} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className={styles.body}>
          {/* --- ÉTAPE 1 : Lecture en cours --- */}
          {step === 'reading' && (
            <div className={styles.readingState}>
              <div className={styles.spinner} />
              <p className={styles.readingText}>Lecture de la Carte Vitale...</p>
              <p className={styles.readingHint}>
                Insérez la carte dans le lecteur
              </p>
            </div>
          )}

          {/* --- ÉTAPE 2 : Résultat de la lecture --- */}
          {step === 'result' && carteData && (
            <>
              {/* Résumé des données lues */}
              <div className={styles.carteInfo}>
                <div className={styles.patientName}>
                  {carteData.firstName} {carteData.lastName}
                </div>

                <div className={styles.infoGrid}>
                  <div className={styles.infoItem}>
                    <span className={styles.infoLabel}>NIR</span>
                    <span className={styles.infoValue}>
                      {formatNIR(carteData.nir, carteData.nirKey)}
                    </span>
                  </div>
                  <div className={styles.infoItem}>
                    <span className={styles.infoLabel}>Né(e) le</span>
                    <span className={styles.infoValue}>{carteData.birthDate}</span>
                  </div>
                  <div className={styles.infoItem}>
                    <span className={styles.infoLabel}>Sexe</span>
                    <span className={styles.infoValue}>{getSexLabel(carteData.sex)}</span>
                  </div>
                  <div className={styles.infoItem}>
                    <span className={styles.infoLabel}>Régime</span>
                    <span className={styles.infoValue}>{getRegimeName(carteData.regime)}</span>
                  </div>
                </div>

                {/* Droits */}
                {carteData.droits && (
                  <div className={styles.droitsSection}>
                    <div className={styles.droitsTitle}>
                      <Shield size={14} />
                      <span>Droits</span>
                    </div>
                    <div className={styles.droitsTags}>
                      {carteData.droits.amo && <span className={styles.droitTag}>AMO</span>}
                      {carteData.droits.amc && <span className={styles.droitTag}>AMC</span>}
                      {carteData.droits.cmuC && <span className={styles.droitTagSpecial}>CMU-C</span>}
                      {carteData.droits.acs && <span className={styles.droitTagSpecial}>ACS</span>}
                    </div>
                    {carteData.droits.dateFinDroits && (
                      <span className={styles.droitsExpiry}>
                        Fin de droits : {carteData.droits.dateFinDroits}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* --- Résultat du matching --- */}
              {matchResult ? (
                // Patient trouvé !
                <div className={styles.matchFound}>
                  <div className={styles.matchIcon}>
                    <UserCheck size={20} />
                  </div>
                  <div className={styles.matchInfo}>
                    <span className={styles.matchTitle}>Patient existant trouvé</span>
                    <span className={styles.matchDetail}>
                      {matchResult.matchType === 'nir'
                        ? 'Correspondance par numéro de sécurité sociale'
                        : 'Correspondance par nom et date de naissance'}
                    </span>
                  </div>
                </div>
              ) : (
                // Aucun patient trouvé
                <div className={styles.matchNotFound}>
                  <div className={styles.matchIcon}>
                    <UserPlus size={20} />
                  </div>
                  <div className={styles.matchInfo}>
                    <span className={styles.matchTitle}>Nouveau patient</span>
                    <span className={styles.matchDetail}>
                      Aucun dossier existant pour ce NIR
                    </span>
                  </div>
                </div>
              )}

              {/* --- Boutons d'action --- */}
              <div className={styles.actions}>
                {matchResult ? (
                  // Patient existant → ouvrir son dossier
                  <>
                    <button className="btn-secondary" onClick={handleCreatePatient}>
                      Créer un nouveau quand même
                    </button>
                    <button className="btn-primary" onClick={handleOpenExisting}>
                      Ouvrir le dossier
                    </button>
                  </>
                ) : (
                  // Nouveau patient → créer
                  <>
                    <button className="btn-secondary" onClick={onClose}>
                      Annuler
                    </button>
                    <button className="btn-primary" onClick={handleCreatePatient}>
                      Créer le patient
                    </button>
                  </>
                )}
              </div>
            </>
          )}

          {/* --- ÉTAPE 3 : Erreur --- */}
          {step === 'error' && (
            <div className={styles.errorState}>
              <AlertCircle size={32} className={styles.errorIcon} />
              <p className={styles.errorText}>{errorMsg}</p>
              <button className="btn-secondary" onClick={doRead}>
                <RefreshCw size={16} />
                Réessayer
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
