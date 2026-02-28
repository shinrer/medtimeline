/* ===========================================
   FORM VIEWER — Modal plein écran avec iframe

   Affiche un formulaire HTML dans une iframe (srcdoc).
   Permet de remplir le formulaire et de sauvegarder
   les données saisies.

   Communication iframe ↔ parent via postMessage :
   - Parent → iframe : charger des données sauvegardées
   - iframe → parent : envoyer le HTML rempli

   Props :
   - templateId    : id du template à afficher
   - eventId       : id de l'événement (pour sauvegarder)
   - templateName  : nom affiché dans le header
   - onClose()     : fermer le viewer
   =========================================== */

import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Save, Maximize2, Minimize2 } from 'lucide-react';
import { getFormTemplate } from '../../store/formTemplateStore';
import { getFormData, saveFormData } from '../../store/formDataStore';
import { extractVitals } from '../../utils/vitalsExtractor';
import { saveVitals } from '../../store/vitalsStore';
import styles from './FormViewer.module.css';

// ─── Extraction générique de résumé ───
// Parcourt TOUS les champs du formulaire HTML et génère
// un résumé texte « Label : valeur » pour chaque champ rempli.
// Fonctionne avec n'importe quel formulaire, sans convention spéciale.
function extractGenericSummary(doc) {
  const lines = [];
  const fields = doc.querySelectorAll('input, textarea, select');

  // Pour regrouper les checkboxes/radios par nom
  const groupsSeen = new Set();

  fields.forEach(el => {
    // Ignorer les champs cachés et les boutons submit/reset
    if (el.type === 'hidden' || el.type === 'submit' || el.type === 'reset' || el.type === 'button') return;

    // Trouver le label associé
    const label = findLabel(doc, el);

    if (el.type === 'checkbox') {
      if (!el.checked) return; // ignorer les cases non cochées
      const name = el.name || el.id || '';
      // Regrouper les checkboxes de même nom
      if (name && groupsSeen.has('chk_' + name)) return;
      if (name) {
        // Collecter toutes les valeurs cochées du groupe
        const group = doc.querySelectorAll(`input[type="checkbox"][name="${name}"]`);
        if (group.length > 1) {
          groupsSeen.add('chk_' + name);
          const vals = [];
          group.forEach(cb => {
            if (cb.checked) {
              // Utiliser le label individuel ou la valeur
              const cbLabel = findLabel(doc, cb);
              vals.push(cbLabel || cb.value);
            }
          });
          if (vals.length > 0) {
            const groupLabel = findGroupLabel(doc, group[0]) || name;
            lines.push(groupLabel + ' : ' + vals.join(', '));
          }
          return;
        }
      }
      // Checkbox isolée
      lines.push((label || name || 'Option') + ' : ✓');
      return;
    }

    if (el.type === 'radio') {
      const name = el.name || '';
      if (!name || groupsSeen.has('rad_' + name)) return;
      groupsSeen.add('rad_' + name);
      const selected = doc.querySelector(`input[type="radio"][name="${name}"]:checked`);
      if (!selected) return;
      const selLabel = findLabel(doc, selected);
      const groupLabel = findGroupLabel(doc, el) || name;
      lines.push(groupLabel + ' : ' + (selLabel || selected.value));
      return;
    }

    if (el.tagName === 'SELECT') {
      const val = el.options[el.selectedIndex]?.text;
      if (!val || el.selectedIndex === 0) return; // ignorer le placeholder
      lines.push((label || 'Sélection') + ' : ' + val);
      return;
    }

    // Input texte, number, date, textarea...
    const val = el.value?.trim();
    if (!val) return;
    lines.push((label || 'Champ') + ' : ' + val);
  });

  return lines.length > 0 ? lines.join('\n') : null;
}

// Trouver le label d'un champ (par for=, parent <label>, ou texte précédent)
function findLabel(doc, el) {
  // 1. Label avec for="id"
  if (el.id) {
    const labelEl = doc.querySelector(`label[for="${el.id}"]`);
    if (labelEl) return cleanLabel(labelEl.textContent);
  }

  // 2. Parent <label> direct
  const parentLabel = el.closest('label');
  if (parentLabel) {
    // Récupérer le texte du label sans le contenu de l'input
    const clone = parentLabel.cloneNode(true);
    clone.querySelectorAll('input, textarea, select').forEach(c => c.remove());
    const text = clone.textContent.trim();
    if (text) return cleanLabel(text);
  }

  // 3. Label précédent dans le même parent (frère ou sœur)
  let prev = el.previousElementSibling;
  while (prev) {
    if (prev.tagName === 'LABEL' || prev.tagName === 'SPAN' || prev.tagName === 'STRONG') {
      const text = prev.textContent.trim();
      if (text) return cleanLabel(text);
    }
    prev = prev.previousElementSibling;
  }

  // 4. Placeholder ou aria-label
  if (el.placeholder) return cleanLabel(el.placeholder);
  if (el.getAttribute('aria-label')) return cleanLabel(el.getAttribute('aria-label'));

  // 5. Attribut name en dernier recours
  if (el.name) return cleanLabel(el.name.replace(/[_-]/g, ' '));

  return null;
}

// Trouver le label d'un groupe (fieldset > legend, ou heading précédent)
function findGroupLabel(doc, el) {
  const fieldset = el.closest('fieldset');
  if (fieldset) {
    const legend = fieldset.querySelector('legend');
    if (legend) return cleanLabel(legend.textContent);
  }
  // Chercher un heading dans le parent
  const parent = el.closest('div, section, fieldset');
  if (parent) {
    const heading = parent.querySelector('h1, h2, h3, h4, h5, h6, legend, .label');
    if (heading && !heading.querySelector('input')) {
      return cleanLabel(heading.textContent);
    }
  }
  return null;
}

// Nettoyer un label (trim, retirer les : finaux, limiter la longueur)
function cleanLabel(text) {
  return text.trim().replace(/\s+/g, ' ').replace(/:+\s*$/, '').substring(0, 60);
}

export default function FormViewer({ templateId, eventId, templateName, patientId, eventDate, onClose }) {
  const [html, setHtml] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const iframeRef = useRef(null);

  // Charger le template + les données sauvegardées
  useEffect(() => {
    loadContent();
  }, [templateId, eventId]);

  const loadContent = async () => {
    try {
      // D'abord, vérifier s'il y a des données déjà remplies
      const existingData = await getFormData(eventId, templateId);
      if (existingData) {
        // Utiliser le HTML avec les données remplies
        setHtml(existingData.data);
      } else {
        // Sinon, charger le template vierge
        const template = await getFormTemplate(templateId);
        if (template) {
          setHtml(template.html);
        }
      }
    } catch (err) {
      console.error('Erreur chargement formulaire:', err);
    }
    setLoading(false);
  };

  // Sauvegarder les données remplies dans l'iframe
  const handleSave = useCallback(async () => {
    if (!iframeRef.current) return;

    setSaving(true);
    try {
      const iframeDoc = iframeRef.current.contentDocument;
      if (!iframeDoc) {
        console.error('Impossible d\'accéder au contenu de l\'iframe');
        setSaving(false);
        return;
      }

      // Capturer l'état actuel des champs du formulaire
      // en mettant à jour les attributs value/checked dans le HTML
      const inputs = iframeDoc.querySelectorAll('input, textarea, select');
      inputs.forEach(el => {
        if (el.type === 'checkbox' || el.type === 'radio') {
          if (el.checked) {
            el.setAttribute('checked', 'checked');
          } else {
            el.removeAttribute('checked');
          }
        } else if (el.tagName === 'SELECT') {
          // Mettre à jour les options selected
          Array.from(el.options).forEach(opt => {
            if (opt.selected) {
              opt.setAttribute('selected', 'selected');
            } else {
              opt.removeAttribute('selected');
            }
          });
        } else if (el.tagName === 'TEXTAREA') {
          el.textContent = el.value;
        } else {
          el.setAttribute('value', el.value);
        }
      });

      // Sérialiser le HTML complet avec les valeurs
      const serializedHtml = '<!DOCTYPE html>\n' + iframeDoc.documentElement.outerHTML;

      // Générer automatiquement un résumé à partir de TOUS les champs remplis
      const summaryText = extractGenericSummary(iframeDoc);

      await saveFormData(eventId, templateId, serializedHtml, summaryText);

      // Extraire et sauvegarder les constantes numériques
      if (patientId && eventDate) {
        try {
          const vitalsArray = extractVitals(iframeDoc);
          if (vitalsArray.length > 0) {
            await saveVitals(patientId, eventId, eventDate, vitalsArray);
          }
        } catch (vitalsErr) {
          console.warn('Extraction constantes échouée:', vitalsErr);
        }
      }

      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error('Erreur sauvegarde formulaire:', err);
    }
    setSaving(false);
  }, [eventId, templateId, patientId, eventDate]);

  // Fermer la modal si clic sur le fond
  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div className={styles.overlay} onClick={handleOverlayClick}>
      <div className={styles.viewer}>
        {/* Barre du haut */}
        <div className={styles.toolbar}>
          <div className={styles.toolbarLeft}>
            <span className={styles.toolbarTitle}>{templateName}</span>
          </div>
          <div className={styles.toolbarRight}>
            {saved && (
              <span className={styles.savedBadge}>Sauvegardé ✓</span>
            )}
            <button
              className={styles.toolbarBtn}
              onClick={handleSave}
              disabled={saving || loading}
              title="Sauvegarder"
            >
              <Save size={16} />
              <span>{saving ? 'Sauvegarde...' : 'Sauvegarder'}</span>
            </button>
            <button
              className={styles.toolbarBtnClose}
              onClick={onClose}
              title="Fermer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Iframe avec le formulaire */}
        <div className={styles.iframeContainer}>
          {loading ? (
            <div className={styles.loading}>Chargement du formulaire...</div>
          ) : html ? (
            <iframe
              ref={iframeRef}
              srcDoc={html}
              className={styles.iframe}
              title={templateName}
              sandbox="allow-scripts allow-same-origin"
            />
          ) : (
            <div className={styles.loading}>Formulaire introuvable.</div>
          )}
        </div>
      </div>
    </div>
  );
}
