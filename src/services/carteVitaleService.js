/* ===========================================
   SERVICE CARTE VITALE — Lecture et matching

   Ce service gère :
   1. La "lecture" de la Carte Vitale (simulée pour l'instant)
   2. Le matching : trouver un patient existant par NIR
   3. Plus tard : connexion au vrai lecteur PC/SC

   --- Comment ça marchera avec un vrai lecteur ---
   Quand tu passeras à Electron, tu remplaceras
   readCarteVitale() par un appel au module PC/SC
   (librairie "pcsclite" ou "smartcard" en Node.js).
   Le reste du code ne changera pas !
   =========================================== */

// --- Données simulées pour tester ---
// En vrai, ces données viennent de la puce de la carte
const MOCK_CARTES = [
  {
    nir: '1850675123456',   // 1 = homme, 85 = année, 06 = mois, 75 = département
    nirKey: '42',           // Clé de contrôle (2 chiffres)
    firstName: 'Jean',
    lastName: 'DUPONT',
    birthDate: '1985-06-15',
    sex: 1,                 // 1 = homme, 2 = femme
    regime: '01',           // 01 = régime général
    caisse: '751',          // Caisse de Paris
    droits: {
      amo: true,            // Assurance Maladie Obligatoire
      amc: true,            // Assurance Maladie Complémentaire
      cmuC: false,          // CMU Complémentaire
      acs: false,           // Aide Complémentaire Santé
      dateFinDroits: '2026-12-31',
    },
  },
  {
    nir: '2900169234567',
    nirKey: '18',
    firstName: 'Marie',
    lastName: 'MARTIN',
    birthDate: '1990-01-22',
    sex: 2,
    regime: '01',
    caisse: '751',
    droits: {
      amo: true,
      amc: false,
      cmuC: true,
      acs: false,
      dateFinDroits: '2026-06-30',
    },
  },
  {
    nir: '1750513345678',
    nirKey: '55',
    firstName: 'Pierre',
    lastName: 'BERNARD',
    birthDate: '1975-05-03',
    sex: 1,
    regime: '02',           // 02 = MSA (agricole)
    caisse: '013',
    droits: {
      amo: true,
      amc: true,
      cmuC: false,
      acs: false,
      dateFinDroits: '2027-03-15',
    },
  },
];

// Compteur pour cycler entre les cartes simulées
let mockIndex = 0;

/* -------------------------------------------
   readCarteVitale()

   Simule la lecture d'une Carte Vitale.
   Retourne une Promise qui se résout avec
   les données de la carte après un délai
   (comme si on attendait le lecteur).

   --- POUR PLUS TARD ---
   Avec Electron + PC/SC, cette fonction
   deviendra quelque chose comme :

   async function readCarteVitale() {
     const reader = await pcsc.waitForReader();
     const card = await reader.connect();
     const data = await card.transmit(APDU_READ);
     return parseCarteData(data);
   }
   ------------------------------------------- */
export async function readCarteVitale() {
  // Simule un temps de lecture (1-2 secondes)
  await new Promise(resolve => setTimeout(resolve, 1200));

  // Retourne la prochaine carte simulée (cycle)
  const carte = MOCK_CARTES[mockIndex % MOCK_CARTES.length];
  mockIndex++;

  return { ...carte }; // Copie pour éviter les mutations
}

/* -------------------------------------------
   findPatientByNIR(patients, nir)

   Cherche un patient existant par son NIR
   (numéro de sécurité sociale).

   Le NIR est l'identifiant unique parfait
   pour matcher un patient : chaque personne
   en France a un NIR unique et permanent.

   Retourne le patient trouvé ou null.
   ------------------------------------------- */
export function findPatientByNIR(patients, nir) {
  if (!nir || !patients || patients.length === 0) return null;
  return patients.find(p => p.nir === nir) || null;
}

/* -------------------------------------------
   findPatientByNameAndBirth(patients, lastName, birthDate)

   Plan B : si le patient n'a pas de NIR enregistré
   (créé manuellement avant la lecture carte),
   on essaie de matcher par nom + date de naissance.

   C'est moins fiable que le NIR mais ça permet
   de lier un patient existant à sa carte.
   ------------------------------------------- */
export function findPatientByNameAndBirth(patients, lastName, birthDate) {
  if (!lastName || !birthDate || !patients) return null;

  const normalizedName = lastName.trim().toUpperCase();

  return patients.find(p => {
    const patientLastName = (p.lastName || '').trim().toUpperCase();
    return patientLastName === normalizedName && p.birthDate === birthDate;
  }) || null;
}

/* -------------------------------------------
   matchPatient(patients, carteData)

   Stratégie de matching complète :
   1. D'abord par NIR (fiable à 100%)
   2. Puis par nom + date de naissance (fallback)
   3. Si rien trouvé → null (il faudra créer)

   Retourne : { patient, matchType } ou null
   - matchType: 'nir' | 'name_birth' | null
   ------------------------------------------- */
export function matchPatient(patients, carteData) {
  // 1. Recherche par NIR
  const byNIR = findPatientByNIR(patients, carteData.nir);
  if (byNIR) {
    return { patient: byNIR, matchType: 'nir' };
  }

  // 2. Recherche par nom + date de naissance
  const byName = findPatientByNameAndBirth(
    patients,
    carteData.lastName,
    carteData.birthDate
  );
  if (byName) {
    return { patient: byName, matchType: 'name_birth' };
  }

  // 3. Aucun match
  return null;
}

/* -------------------------------------------
   Utilitaires d'affichage
   ------------------------------------------- */

// Nom du régime en clair
export function getRegimeName(code) {
  const regimes = {
    '01': 'Régime général',
    '02': 'MSA (agricole)',
    '03': 'RSI (indépendants)',
    '04': 'SNCF',
    '05': 'RATP',
    '06': 'Mines',
    '07': 'Militaire',
    '08': 'Clercs de notaires',
    '09': 'Marins',
    '10': 'Assemblée nationale',
    '99': 'Régime étranger',
  };
  return regimes[code] || `Régime ${code}`;
}

// Sexe en texte
export function getSexLabel(code) {
  return code === 1 ? 'Homme' : code === 2 ? 'Femme' : 'Non renseigné';
}

// Formater le NIR pour l'affichage : 1 85 06 75 123 456 42
export function formatNIR(nir, key) {
  if (!nir) return '—';
  const n = nir.replace(/\s/g, '');
  const parts = [
    n[0],           // sexe
    n.slice(1, 3),  // année
    n.slice(3, 5),  // mois
    n.slice(5, 7),  // département
    n.slice(7, 10), // commune
    n.slice(10, 13),// numéro d'ordre
  ];
  const formatted = parts.join(' ');
  return key ? `${formatted} ${key}` : formatted;
}
