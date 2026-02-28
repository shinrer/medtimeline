/* ===========================================
   FORM TEMPLATE STORE — Templates HTML en IndexedDB

   Stocke les fichiers HTML chargés par l'utilisateur
   (ex: préconsultation.html) pour les réutiliser
   comme formulaires dans les événements.

   Chaque template :
   {
     id:        identifiant unique
     name:      nom affiché (ex: "Préconsultation")
     fileName:  nom du fichier original
     html:      contenu HTML complet
     createdAt: date ISO de création
   }
   =========================================== */

const DB_NAME = 'fresque-form-templates';
const DB_VERSION = 1;
const STORE_NAME = 'templates';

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

// --- Sauvegarder un template depuis un fichier HTML ---
export async function saveFormTemplate(file) {
  const id = Date.now().toString() + '-' + Math.random().toString(36).slice(2, 8);

  // Lire le fichier HTML en texte
  const html = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });

  // Extraire le nom depuis le <title> ou le nom de fichier
  const titleMatch = html.match(/<title>(.*?)<\/title>/i);
  const name = titleMatch
    ? titleMatch[1].trim()
    : file.name.replace(/\.(html?|htm)$/i, '');

  const record = {
    id,
    name,
    fileName: file.name,
    html,
    createdAt: new Date().toISOString(),
  };

  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve({
      id: record.id,
      name: record.name,
      fileName: record.fileName,
      createdAt: record.createdAt,
    });
    tx.onerror = () => reject(tx.error);
  });
}

// --- Récupérer un template par son id ---
export async function getFormTemplate(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).get(id);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

// --- Lister tous les templates (métadonnées sans le HTML) ---
export async function getAllFormTemplates() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).getAll();
    request.onsuccess = () => {
      // Retourner sans le HTML pour alléger
      const templates = (request.result || []).map(t => ({
        id: t.id,
        name: t.name,
        fileName: t.fileName,
        createdAt: t.createdAt,
      }));
      // Trier par date de création (plus récent en premier)
      templates.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      resolve(templates);
    };
    request.onerror = () => reject(request.error);
  });
}

// --- Supprimer un template ---
export async function deleteFormTemplate(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// --- Renommer un template ---
export async function renameFormTemplate(id, newName) {
  const db = await openDB();
  const template = await getFormTemplate(id);
  if (!template) return null;

  template.name = newName;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(template);
    tx.oncomplete = () => resolve({ id, name: newName });
    tx.onerror = () => reject(tx.error);
  });
}
