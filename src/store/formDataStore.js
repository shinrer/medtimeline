/* ===========================================
   FORM DATA STORE — Données des formulaires remplis

   Quand l'assistante remplit un formulaire HTML
   associé à un événement, les valeurs saisies
   sont sauvegardées ici (IndexedDB).

   Chaque enregistrement :
   {
     id:          "eventId__templateId"
     eventId:     id de l'événement
     templateId:  id du template HTML
     data:        HTML complet avec les valeurs remplies
     updatedAt:   date ISO de dernière modification
   }
   =========================================== */

const DB_NAME = 'fresque-form-data';
const DB_VERSION = 1;
const STORE_NAME = 'formdata';

// --- Ouvrir / créer la base ---
function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// --- Clé composite ---
function makeId(eventId, templateId) {
  return `${eventId}__${templateId}`;
}

// --- Sauvegarder les données d'un formulaire rempli ---
// summaryText est optionnel : le résumé synthétique extrait du formulaire
export async function saveFormData(eventId, templateId, htmlData, summaryText = null) {
  const record = {
    id: makeId(eventId, templateId),
    eventId,
    templateId,
    data: htmlData,
    summaryText: summaryText || null,
    updatedAt: new Date().toISOString(),
  };

  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve(record);
    tx.onerror = () => reject(tx.error);
  });
}

// --- Récupérer les données d'un formulaire ---
export async function getFormData(eventId, templateId) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).get(makeId(eventId, templateId));
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

// --- Supprimer les données d'un formulaire ---
export async function deleteFormData(eventId, templateId) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(makeId(eventId, templateId));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// --- Récupérer uniquement le résumé d'un formulaire ---
export async function getFormSummary(eventId, templateId) {
  const record = await getFormData(eventId, templateId);
  return record ? record.summaryText || null : null;
}

// --- Supprimer toutes les données d'un événement ---
export async function deleteEventFormData(eventId) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.openCursor();
    request.onsuccess = (e) => {
      const cursor = e.target.result;
      if (cursor) {
        if (cursor.value.eventId === eventId) {
          cursor.delete();
        }
        cursor.continue();
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
