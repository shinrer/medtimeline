/* ===========================================
   APP PROVIDER — Le "cerveau" de l'app

   Ce composant combine tous les reducers et
   fournit l'état + les actions à toute l'app.

   Grâce à React Context, n'importe quel
   composant enfant peut accéder aux données
   sans devoir les passer manuellement.

   Usage dans un composant :
     const { patients, dispatch } = useApp();
   =========================================== */

import { createContext, useContext, useReducer, useEffect, useState, useMemo } from 'react';
import { patientReducer, initialPatientState } from './patientReducer';
import { eventReducer, initialEventState } from './eventReducer';
import { computeAllAlerts } from '../services/alertService';

// --- Création du Context ---
// C'est comme un "canal" qui transmet les données
const AppContext = createContext(null);

// --- Le Provider : enveloppe toute l'app ---
export function AppProvider({ children }) {

  // useReducer retourne [état, dispatch]
  // "dispatch" est la fonction pour envoyer des actions
  const [patientState, patientDispatch] = useReducer(
    patientReducer,
    initialPatientState
  );

  const [eventState, eventDispatch] = useReducer(
    eventReducer,
    initialEventState
  );

  // --- Thème clair/sombre ---
  // On le gère simplement avec un attribut sur <html>
  const [theme, setThemeState] = useReducer(
    (_prev, next) => {
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('fresque_theme', next);
      return next;
    },
    localStorage.getItem('fresque_theme') || 'light'
  );

  // Appliquer le thème au premier chargement
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, []);

  // --- Chargement des données depuis localStorage ---
  useEffect(() => {
    try {
      const savedPatients = localStorage.getItem('fresque_patients');
      if (savedPatients) {
        patientDispatch({
          type: 'LOAD_PATIENTS',
          payload: JSON.parse(savedPatients),
        });
      }

      // Charger les événements de chaque patient
      const savedEvents = {};
      const patients = savedPatients ? JSON.parse(savedPatients) : [];
      patients.forEach(patient => {
        const key = `fresque_events_${patient.id}`;
        const data = localStorage.getItem(key);
        if (data) {
          savedEvents[patient.id] = JSON.parse(data);
        }
      });
      if (Object.keys(savedEvents).length > 0) {
        eventDispatch({ type: 'LOAD_EVENTS', payload: savedEvents });
      }
    } catch (error) {
      console.error('Erreur lors du chargement des données:', error);
    }
  }, []);

  // --- Sauvegarde automatique dans localStorage ---
  useEffect(() => {
    localStorage.setItem(
      'fresque_patients',
      JSON.stringify(patientState.patients)
    );
  }, [patientState.patients]);

  useEffect(() => {
    Object.entries(eventState).forEach(([patientId, events]) => {
      localStorage.setItem(
        `fresque_events_${patientId}`,
        JSON.stringify(events)
      );
    });
  }, [eventState]);

  // --- Calcul réactif des alertes ---
  // Recalcule automatiquement quand les patients ou les événements changent
  const alertsData = useMemo(() => {
    return computeAllAlerts(patientState.patients, eventState);
  }, [patientState.patients, eventState]);

  // --- Mode de vue : 'timeline' ou 'calendar' ---
  const [viewMode, setViewMode] = useState('timeline');

  // --- Panneau fiche patient (partagé entre TopBar et Timeline) ---
  const [showPatientPanel, setShowPatientPanel] = useState(false);

  // --- Valeur exposée à tous les composants ---
  const value = {
    // Patients
    patients: patientState.patients,
    currentPatient: patientState.currentPatient,
    patientDispatch,

    // Événements
    events: eventState,
    eventDispatch,

    // Alertes
    alertsData,

    // Vue
    viewMode,
    setViewMode,

    // Panneau fiche patient
    showPatientPanel,
    setShowPatientPanel,

    // Thème
    theme,
    toggleTheme: () => setThemeState(theme === 'light' ? 'dark' : 'light'),
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

// --- Hook personnalisé pour accéder au contexte ---
// Au lieu de useContext(AppContext), on écrit juste useApp()
export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp doit être utilisé dans un AppProvider');
  }
  return context;
}
