/* ===========================================
   PATIENT DASHBOARD — Page d'accueil

   Grille de cartes patients + recherche +
   bouton "Nouveau patient". C'est ce qu'on
   voit quand aucun patient n'est sélectionné.

   Note : le bouton Carte Vitale est dans la
   TopBar (accessible depuis toutes les pages).
   =========================================== */

import { useState } from 'react';
import { Search, UserPlus } from 'lucide-react';
import { useApp } from '../../store/AppProvider';
import PatientCard from './PatientCard';
import AddPatientModal from './AddPatientModal';
import AlertsPanel from './AlertsPanel';
import styles from './PatientDashboard.module.css';

export default function PatientDashboard() {
  const { patients, patientDispatch, alertsData } = useApp();

  // État local : recherche + modal
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);

  // Filtrer les patients par nom ou date de naissance
  const filtered = patients.filter(patient => {
    const term = search.toLowerCase();
    return (
      patient.name.toLowerCase().includes(term) ||
      patient.birthDate.includes(term)
    );
  });

  // Sélectionner un patient → on passe à la timeline
  const handleSelect = (patient) => {
    patientDispatch({ type: 'SELECT_PATIENT', payload: patient });
  };

  // Sélectionner un patient depuis le panneau d'alertes (par id)
  const handleSelectFromAlert = (patientId) => {
    const patient = patients.find(p => p.id === patientId);
    if (patient) {
      patientDispatch({ type: 'SELECT_PATIENT', payload: patient });
    }
  };

  return (
    <div className={styles.dashboard}>
      {/* Panneau d'alertes global */}
      <AlertsPanel
        alertsData={alertsData}
        onSelectPatient={handleSelectFromAlert}
      />

      {/* En-tête : titre + barre de recherche */}
      <div className={styles.header}>
        <h2 className={styles.title}>Mes patients</h2>
        <div className={styles.searchBar}>
          <Search size={16} className={styles.searchIcon} />
          <input
            type="text"
            placeholder="Rechercher par nom ou date de naissance..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={styles.searchInput}
          />
        </div>
      </div>

      {/* Grille de cartes */}
      <div className={styles.grid}>
        {/* Carte "Nouveau patient" */}
        <button
          className={styles.newCard}
          onClick={() => setShowModal(true)}
        >
          <UserPlus size={32} />
          <span>Nouveau patient</span>
        </button>

        {/* Cartes des patients existants */}
        {filtered.map(patient => (
          <PatientCard
            key={patient.id}
            patient={patient}
            onClick={() => handleSelect(patient)}
            alerts={alertsData.byPatient[patient.id] || []}
          />
        ))}
      </div>

      {/* Modal d'ajout manuel */}
      {showModal && (
        <AddPatientModal onClose={() => setShowModal(false)} />
      )}
    </div>
  );
}
