/* ===========================================
   VITALS STORE — Constantes numériques structurées

   Stocke les valeurs numériques extraites des
   formulaires HTML, organisées par patient et date.

   Chaque enregistrement :
   {
     id:        "patientId__date__key"
     patientId: id du patient
     eventId:   id de l'événement source
     date:      "yyyy-MM-dd"
     key:       slug normalisé (ex: "tension-systolique")
     label:     label humain (ex: "Tension systolique")
     value:     nombre (ex: 14)
     unit:      unité (ex: "cmHg")
   }

   IndexedDB avec index sur patientId pour requêtes rapides.
   =========================================== */

const DB_NAME = 'fresque-vitals';
const DB_VERSION = 1;
const STORE_NAME = 'vitals';

// --- Ouvrir / créer la base ---
function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        // Index pour requêter par patient (essentiel pour les graphiques)
        store.createIndex('byPatient', 'patientId', { unique: false });
        // Index pour requêter par événement (pour suppression)
        store.createIndex('byEvent', 'eventId', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// --- Clé composite ---
function makeId(patientId, date, key) {
  return `${patientId}__${date}__${key}`;
}

// --- Sauvegarder les constantes d'un formulaire ---
// vitalsArray = [{ key, label, value, unit }, ...]
export async function saveVitals(patientId, eventId, date, vitalsArray) {
  if (!vitalsArray || vitalsArray.length === 0) return;

  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);

    vitalsArray.forEach(v => {
      store.put({
        id: makeId(patientId, date, v.key),
        patientId,
        eventId,
        date,
        key: v.key,
        label: v.label,
        value: v.value,
        unit: v.unit || '',
      });
    });

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// --- Récupérer toutes les constantes d'un patient ---
// Retourne un tableau trié par date, regroupable par key
export async function getPatientVitals(patientId) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const index = tx.objectStore(STORE_NAME).index('byPatient');
    const request = index.getAll(patientId);

    request.onsuccess = () => {
      // Trier par date croissante
      const results = (request.result || []).sort((a, b) =>
        a.date.localeCompare(b.date)
      );
      resolve(results);
    };
    request.onerror = () => reject(request.error);
  });
}

// --- Récupérer les constantes d'un patient pour une clé spécifique ---
export async function getPatientVitalsByKey(patientId, key) {
  const all = await getPatientVitals(patientId);
  return all.filter(v => v.key === key);
}

// --- Supprimer les constantes d'un événement ---
export async function deleteEventVitals(eventId) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const index = store.index('byEvent');
    const request = index.openCursor(eventId);

    request.onsuccess = (e) => {
      const cursor = e.target.result;
      if (cursor) {
        cursor.delete();
        cursor.continue();
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// --- Récupérer la liste des types de constantes d'un patient ---
// Retourne [{ key, label, unit, count }]
export async function getPatientVitalKeys(patientId) {
  const all = await getPatientVitals(patientId);
  const map = new Map();

  all.forEach(v => {
    if (!map.has(v.key)) {
      map.set(v.key, { key: v.key, label: v.label, unit: v.unit, count: 0 });
    }
    map.get(v.key).count++;
  });

  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}
