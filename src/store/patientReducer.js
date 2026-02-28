/* ===========================================
   PATIENT REDUCER — Gestion des patients

   Un "reducer" c'est une fonction qui prend
   l'état actuel + une action, et retourne
   un NOUVEL état. C'est comme une machine
   à café : tu appuies sur un bouton (action),
   et tu obtiens un résultat (nouvel état).

   Règle d'or : JAMAIS modifier l'état directement.
   On crée toujours une copie avec le spread {...}
   =========================================== */

// --- Structure médicale par défaut pour chaque patient ---
// Utilisée quand on crée un patient ou quand on accède à un ancien patient
export const defaultMedicalData = {
  // Allergies : tableau d'objets { name, severity, type, notes }
  // severity: 'low' | 'moderate' | 'severe' | 'life-threatening'
  // type: 'medication' | 'food' | 'environment' | 'other'
  allergies: [],

  // Antécédents personnels : tableau d'objets { label, date, notes, active }
  antecedentsPersonnels: [],

  // Antécédents familiaux : tableau d'objets { label, relation, notes }
  antecedentsFamiliaux: [],

  // Traitements en cours : tableau d'objets { name, dosage, frequency, startDate, prescriber, notes, active }
  traitements: [],

  // Médecin traitant : { name, rpps, phone, email, address }
  medecinTraitant: null,

  // Notes libres (zone de texte)
  notesLibres: '',
};

// --- État initial : aucun patient, rien de sélectionné ---
export const initialPatientState = {
  patients: [],          // Liste de tous les patients
  currentPatient: null,  // Le patient actuellement sélectionné (ou null)
};

// --- Le reducer : gère toutes les actions possibles ---
export function patientReducer(state, action) {
  switch (action.type) {

    // Ajouter un nouveau patient
    case 'ADD_PATIENT': {
      const newPatient = {
        id: Date.now().toString(),
        firstName: action.payload.firstName,
        lastName: action.payload.lastName,
        name: `${action.payload.firstName} ${action.payload.lastName}`,
        birthDate: action.payload.birthDate,
        createdAt: new Date().toISOString(),
      };
      return {
        ...state,
        patients: [...state.patients, newPatient],
      };
    }

    // --- CARTE VITALE : Créer un patient depuis les données de la carte ---
    // payload = { nir, firstName, lastName, birthDate, sex, regime, caisse, droits }
    case 'ADD_PATIENT_FROM_CARTE': {
      const carteData = action.payload;
      const newPatient = {
        id: Date.now().toString(),
        firstName: carteData.firstName,
        lastName: carteData.lastName,
        name: `${carteData.firstName} ${carteData.lastName}`,
        birthDate: carteData.birthDate,
        createdAt: new Date().toISOString(),
        // Données Carte Vitale
        nir: carteData.nir,
        sex: carteData.sex,
        regime: carteData.regime,
        caisse: carteData.caisse,
        droits: carteData.droits || null,
        carteVitaleLastRead: new Date().toISOString(),
      };
      return {
        ...state,
        patients: [...state.patients, newPatient],
      };
    }

    // --- CARTE VITALE : Mettre à jour un patient existant avec les données carte ---
    // payload = { patientId, carteData }
    case 'UPDATE_PATIENT_FROM_CARTE': {
      const { patientId, carteData } = action.payload;
      const updatedPatients = state.patients.map(p => {
        if (p.id !== patientId) return p;
        return {
          ...p,
          nir: carteData.nir,
          sex: carteData.sex,
          regime: carteData.regime,
          caisse: carteData.caisse,
          droits: carteData.droits || p.droits,
          carteVitaleLastRead: new Date().toISOString(),
        };
      });
      const updatedCurrent = state.currentPatient?.id === patientId
        ? updatedPatients.find(p => p.id === patientId)
        : state.currentPatient;
      return {
        ...state,
        patients: updatedPatients,
        currentPatient: updatedCurrent,
      };
    }

    // Sélectionner un patient (clic sur sa carte)
    case 'SELECT_PATIENT': {
      return {
        ...state,
        currentPatient: action.payload,
      };
    }

    // Retour au dashboard (désélectionner)
    case 'CLEAR_PATIENT': {
      return {
        ...state,
        currentPatient: null,
      };
    }

    // Charger des patients depuis la sauvegarde
    case 'LOAD_PATIENTS': {
      return {
        ...state,
        patients: action.payload,
      };
    }

    // --- DONNÉES MÉDICALES : Mettre à jour un champ médical ---
    // payload = { patientId, field, value }
    // field = 'allergies' | 'antecedentsPersonnels' | 'antecedentsFamiliaux' | 'traitements' | 'medecinTraitant' | 'notesLibres'
    case 'UPDATE_PATIENT_MEDICAL': {
      const { patientId: medPatientId, field, value } = action.payload;
      const updatedMedPatients = state.patients.map(p => {
        if (p.id !== medPatientId) return p;
        return { ...p, [field]: value };
      });
      const updatedMedCurrent = state.currentPatient?.id === medPatientId
        ? updatedMedPatients.find(p => p.id === medPatientId)
        : state.currentPatient;
      return {
        ...state,
        patients: updatedMedPatients,
        currentPatient: updatedMedCurrent,
      };
    }

    // Supprimer un patient
    case 'DELETE_PATIENT': {
      return {
        ...state,
        patients: state.patients.filter(p => p.id !== action.payload),
        // Si on supprime le patient sélectionné, on revient au dashboard
        currentPatient: state.currentPatient?.id === action.payload
          ? null
          : state.currentPatient,
      };
    }

    // Action inconnue → on ne change rien
    default:
      return state;
  }
}
