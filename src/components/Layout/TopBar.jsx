/* ===========================================
   TOP BAR — Barre de navigation supérieure

   Affiche le nom de l'app, le patient en cours,
   un bouton retour, et le toggle thème.
   =========================================== */

import { useState } from 'react';
import { ArrowLeft, Sun, Moon, CalendarDays, GanttChart, CreditCard, ChevronRight } from 'lucide-react';
import { useApp } from '../../store/AppProvider';
import CarteVitaleModal from '../Dashboard/CarteVitaleModal';
import styles from './TopBar.module.css';

export default function TopBar() {
  const { currentPatient, patientDispatch, theme, toggleTheme, viewMode, setViewMode, showPatientPanel, setShowPatientPanel } = useApp();

  // État local pour le modal Carte Vitale
  const [showCarteVitale, setShowCarteVitale] = useState(false);

  // Retour au dashboard
  const handleBack = () => {
    patientDispatch({ type: 'CLEAR_PATIENT' });
  };

  // Bascule entre timeline et calendrier
  const toggleView = () => {
    setViewMode(viewMode === 'timeline' ? 'calendar' : 'timeline');
  };

  return (
    <header className={styles.topbar}>
      {/* Partie gauche : logo + retour */}
      <div className={styles.left}>
        {currentPatient ? (
          <button className={styles.backBtn} onClick={handleBack}>
            <ArrowLeft size={18} />
            Retour
          </button>
        ) : null}
        <h1 className={styles.title}>Fresque Temporelle</h1>
        {currentPatient && (
          <button
            className={`${styles.patientNameBtn} ${showPatientPanel ? styles.patientNameBtnActive : ''}`}
            onClick={() => setShowPatientPanel(prev => !prev)}
            title="Ouvrir la fiche patient"
          >
            <ChevronRight size={14} className={styles.patientNameChevron} />
            {currentPatient.name}
          </button>
        )}
      </div>

      {/* Partie droite : carte vitale + vue + thème */}
      <div className={styles.right}>
        {/* Bouton Carte Vitale — toujours visible */}
        <button
          className={styles.carteVitaleBtn}
          onClick={() => setShowCarteVitale(true)}
          title="Lire Carte Vitale"
        >
          <CreditCard size={18} />
          <span className={styles.carteVitaleLabel}>Carte Vitale</span>
        </button>

        {/* Bascule calendrier/timeline (seulement quand un patient est sélectionné) */}
        {currentPatient && (
          <button
            className={styles.themeBtn}
            onClick={toggleView}
            title={viewMode === 'timeline' ? 'Vue Calendrier' : 'Vue Timeline'}
          >
            {viewMode === 'timeline' ? <CalendarDays size={18} /> : <GanttChart size={18} />}
          </button>
        )}
        <button
          className={styles.themeBtn}
          onClick={toggleTheme}
          title={theme === 'light' ? 'Mode sombre' : 'Mode clair'}
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>
      </div>

      {/* Modal Carte Vitale */}
      {showCarteVitale && (
        <CarteVitaleModal onClose={() => setShowCarteVitale(false)} />
      )}
    </header>
  );
}
