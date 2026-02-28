/* ===========================================
   ATTACHMENT STORE — Stockage fichiers en IndexedDB

   Les fichiers joints (PDF, DOCX, images, etc.)
   sont trop lourds pour localStorage.
   On utilise IndexedDB pour les stocker en binaire.

   Chaque pièce jointe est un objet :
   {
     id:        identifiant unique (timestamp)
     eventId:   id de l'événement parent
     name:      nom du fichier original
     type:      MIME type (application/pdf, etc.)
     size:      taille en octets
     data:      contenu du fichier (base64 data URL)
   }

   L'événement ne stocke que les métadonnées :
   attachments: [{ id, name, type, size }]
   Le contenu réel est dans IndexedDB.
   =========================================== */

const DB_NAME = 'fresque-attachments';
const DB_VERSION = 1;
const STORE_NAME = 'files';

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

// --- Sauvegarder un fichier ---
// Prend un File (de l'input) et retourne les métadonnées
export async function saveAttachment(file, eventId) {
  const id = Date.now().toString() + '-' + Math.random().toString(36).slice(2, 8);

  // Lire le fichier en base64
  const data = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

  const record = {
    id,
    eventId,
    name: file.name,
    type: file.type || 'application/octet-stream',
    size: file.size,
    data,
  };

  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve({
      id: record.id,
      name: record.name,
      type: record.type,
      size: record.size,
    });
    tx.onerror = () => reject(tx.error);
  });
}

// --- Récupérer un fichier par son id ---
export async function getAttachment(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).get(id);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

// --- Supprimer un fichier ---
export async function deleteAttachment(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// --- Supprimer tous les fichiers d'un événement ---
export async function deleteEventAttachments(eventId) {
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

// --- Formater la taille pour l'affichage ---
export function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' o';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' Ko';
  return (bytes / (1024 * 1024)).toFixed(1) + ' Mo';
}

// --- Types de fichiers acceptés ---
export const ACCEPTED_TYPES = [
  '.pdf',
  '.txt', '.csv', '.json',
  '.doc', '.docx',
  '.xls', '.xlsx',
  '.ppt', '.pptx',
  '.png', '.jpg', '.jpeg', '.gif', '.webp',
  '.rtf', '.odt',
].join(',');

// --- Détecter le type pour l'aperçu ---
export function getFileCategory(type) {
  if (type === 'application/pdf') return 'pdf';
  if (type.startsWith('image/')) return 'image';
  if (type.startsWith('text/') || type === 'application/json') return 'text';
  if (type.includes('word') || type.includes('document') || type === 'application/rtf') return 'document';
  if (type.includes('sheet') || type.includes('excel') || type === 'text/csv') return 'spreadsheet';
  if (type.includes('presentation') || type.includes('powerpoint')) return 'presentation';
  return 'other';
}
