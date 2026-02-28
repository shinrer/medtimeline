/* ===========================================
   VITALS EXTRACTOR — Extraction générique
   des constantes numériques depuis un formulaire HTML

   Parcourt tous les champs d'un document iframe,
   identifie ceux qui contiennent une valeur numérique,
   et retourne un tableau structuré :
   [
     { key: "tension-systolique", label: "Tension systolique", value: 14, unit: "cmHg" },
     ...
   ]

   Fonctionne avec N'IMPORTE QUEL formulaire HTML.
   =========================================== */

// ─── Fonction principale ───
export function extractVitals(doc) {
  const vitals = [];
  const fields = doc.querySelectorAll('input, select');

  fields.forEach(el => {
    // Ignorer les champs non pertinents
    if (el.type === 'hidden' || el.type === 'submit' || el.type === 'reset' ||
        el.type === 'button' || el.type === 'checkbox' || el.type === 'radio' ||
        el.type === 'file' || el.type === 'password' || el.type === 'email') return;

    const rawValue = el.value?.trim();
    if (!rawValue) return;

    // Vérifier que la valeur est numérique
    const numValue = parseFloat(rawValue.replace(',', '.'));
    if (isNaN(numValue)) return;

    // Trouver le label
    const label = findFieldLabel(doc, el);
    if (!label) return;

    // Ignorer les champs qui ne ressemblent pas à des constantes
    // (ex: champs "année", "code postal", etc.)
    if (shouldIgnore(label, numValue)) return;

    // Détecter l'unité
    const unit = detectUnit(doc, el, label);

    // Générer une clé normalisée
    const key = slugify(label);

    vitals.push({ key, label, value: numValue, unit });
  });

  return vitals;
}

// ─── Trouver le label d'un champ ───
function findFieldLabel(doc, el) {
  // 1. Label avec for="id"
  if (el.id) {
    const labelEl = doc.querySelector(`label[for="${el.id}"]`);
    if (labelEl) return cleanText(labelEl.textContent);
  }

  // 2. Parent <label>
  const parentLabel = el.closest('label');
  if (parentLabel) {
    const clone = parentLabel.cloneNode(true);
    clone.querySelectorAll('input, select, textarea').forEach(c => c.remove());
    const text = clone.textContent.trim();
    if (text) return cleanText(text);
  }

  // 3. Élément précédent (label, span, strong, td)
  let prev = el.previousElementSibling;
  while (prev) {
    if (['LABEL', 'SPAN', 'STRONG', 'B', 'TD', 'TH'].includes(prev.tagName)) {
      const text = prev.textContent.trim();
      if (text && text.length < 60) return cleanText(text);
    }
    prev = prev.previousElementSibling;
  }

  // 4. Si dans un <td>, chercher le <td> précédent ou le <th> correspondant
  const td = el.closest('td');
  if (td) {
    const prevTd = td.previousElementSibling;
    if (prevTd && prevTd.tagName === 'TD') {
      const text = prevTd.textContent.trim();
      if (text && text.length < 60) return cleanText(text);
    }
    // Chercher le <th> de la même colonne
    const tr = td.closest('tr');
    const table = td.closest('table');
    if (tr && table) {
      const colIndex = Array.from(tr.children).indexOf(td);
      const thead = table.querySelector('thead tr, tr:first-child');
      if (thead) {
        const th = thead.children[colIndex];
        if (th) {
          const text = th.textContent.trim();
          if (text && text.length < 60) return cleanText(text);
        }
      }
    }
  }

  // 5. Placeholder ou aria-label
  if (el.placeholder) return cleanText(el.placeholder);
  if (el.getAttribute('aria-label')) return cleanText(el.getAttribute('aria-label'));

  // 6. Attribut name
  if (el.name) return cleanText(el.name.replace(/[_-]/g, ' '));

  return null;
}

// ─── Détecter l'unité depuis le contexte ───
function detectUnit(doc, el, label) {
  // 1. Chercher un suffixe texte juste après le champ
  let next = el.nextSibling;
  while (next) {
    if (next.nodeType === Node.TEXT_NODE) {
      const text = next.textContent.trim();
      if (text && text.length < 15) return text.replace(/^[:/\s]+/, '').trim();
    }
    if (next.nodeType === Node.ELEMENT_NODE) {
      if (['SPAN', 'SMALL', 'EM', 'STRONG', 'SUP'].includes(next.tagName)) {
        const text = next.textContent.trim();
        if (text && text.length < 15) return text;
      }
      break; // Arrêter à un autre élément
    }
    next = next.nextSibling;
  }

  // 2. Chercher un sibling direct élément
  const nextEl = el.nextElementSibling;
  if (nextEl && ['SPAN', 'SMALL', 'EM', 'SUP'].includes(nextEl.tagName)) {
    const text = nextEl.textContent.trim();
    if (text && text.length < 15) return text;
  }

  // 3. Déduire de l'attribut placeholder
  if (el.placeholder) {
    const match = el.placeholder.match(/\(([^)]+)\)/);
    if (match) return match[1];
  }

  // 4. Déduire du label avec des patterns connus
  return guessUnitFromLabel(label);
}

// ─── Deviner l'unité depuis le label ───
const UNIT_PATTERNS = [
  [/temp[ée]rature/i, '°C'],
  [/poids/i, 'kg'],
  [/taille/i, 'cm'],
  [/tension|systol|diastol|ta\b/i, 'mmHg'],
  [/pouls|fr[ée]quence\s*card|fc\b|bpm/i, 'bpm'],
  [/spo2|saturation|sat\b/i, '%'],
  [/glyc[ée]mie/i, 'g/L'],
  [/imc|bmi/i, 'kg/m²'],
  [/fr[ée]quence\s*resp|fr\b/i, '/min'],
  [/diur[èe]se/i, 'mL'],
  [/créatinine/i, 'µmol/L'],
  [/hémoglobine|hb\b/i, 'g/dL'],
  [/leucocytes/i, '/mm³'],
  [/plaquettes/i, '/mm³'],
  [/crp/i, 'mg/L'],
  [/p[ée]rim[èe]tre/i, 'cm'],
];

function guessUnitFromLabel(label) {
  if (!label) return '';
  for (const [regex, unit] of UNIT_PATTERNS) {
    if (regex.test(label)) return unit;
  }
  return '';
}

// ─── Filtrer les champs non pertinents ───
const IGNORE_PATTERNS = [
  /ann[ée]e/i,
  /code\s*postal/i,
  /t[ée]l[ée]phone/i,
  /num[ée]ro/i,
  /s[ée]cu/i,
  /nir\b/i,
  /page/i,
  /quantit[ée]/i,
  /nombre\s*de\s*(jours|mois|comprim)/i,
];

function shouldIgnore(label, value) {
  // Ignorer les valeurs qui ressemblent à des identifiants
  if (value > 10000) return true; // Probablement pas une constante
  if (label && IGNORE_PATTERNS.some(r => r.test(label))) return true;
  return false;
}

// ─── Utilitaires ───
function cleanText(text) {
  return text
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/:+\s*$/, '')
    .replace(/\*+/g, '')
    .substring(0, 60);
}

function slugify(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Retirer les accents
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 50);
}
