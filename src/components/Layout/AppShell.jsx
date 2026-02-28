/* ===========================================
   APP SHELL — Structure principale de l'app

   C'est le "squelette" : une barre en haut
   et le contenu en dessous. Le contenu change
   selon qu'un patient est sélectionné ou non.
   =========================================== */

import { useApp } from '../../store/AppProvider';
import TopBar from './TopBar';
import PatientDashboard from '../Dashboard/PatientDashboard';
import Timeline from '../Timeline/Timeline';
import CalendarYear from '../Calendar/CalendarYear';
import styles from './AppShell.module.css';

export default function AppShell() {
  const { currentPatient, viewMode } = useApp();

  // Choisir la vue patient selon le mode
  const renderPatientView = () => {
    switch (viewMode) {
      case 'calendar':
        return <CalendarYear />;
      case 'timeline':
      default:
        return <Timeline />;
    }
  };

  return (
    <div className={styles.shell}>
      {/* Barre de navigation en haut */}
      <TopBar />

      {/* Contenu principal */}
      <main className={styles.main}>
        {currentPatient ? (
          // Patient sélectionné → Timeline ou Calendrier
          renderPatientView()
        ) : (
          // Aucun patient → Dashboard
          <PatientDashboard />
        )}
      </main>
    </div>
  );
}
