/* ===========================================
   FORM TEMPLATE PICKER — Sélecteur de formulaire

   Affiche la liste des templates HTML disponibles
   et permet d'en charger un nouveau (.html).
   Utilisé dans AddEventModal pour associer
   un formulaire à un événement.

   Props :
   - onSelect(template)  : callback quand un template est choisi
   - onClose()           : fermer le picker
   - excludeIds          : IDs de templates déjà associés (à griser)
   =========================================== */

import { useState, useEffect, useRef } from 'react';
import { FileText, Upload, Trash2, X } from 'lucide-react';
import { getAllFormTemplates, saveFormTemplate, deleteFormTemplate } from '../../store/formTemplateStore';
import styles from './FormTemplatePicker.module.css';

export default function FormTemplatePicker({ onSelect, onClose, excludeIds = [] }) {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  // Charger la liste des templates au montage
  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      const list = await getAllFormTemplates();
      setTemplates(list);
    } catch (err) {
      console.error('Erreur chargement templates:', err);
    }
    setLoading(false);
  };

  // Charger un nouveau fichier HTML
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const meta = await saveFormTemplate(file);
      // Ajouter à la liste locale
      setTemplates(prev => [meta, ...prev]);
      // Sélectionner directement le nouveau template
      onSelect({ templateId: meta.id, templateName: meta.name });
    } catch (err) {
      console.error('Erreur upload template:', err);
    }
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Supprimer un template
  const handleDelete = async (e, id) => {
    e.stopPropagation();
    try {
      await deleteFormTemplate(id);
      setTemplates(prev => prev.filter(t => t.id !== id));
    } catch (err) {
      console.error('Erreur suppression template:', err);
    }
  };

  // Sélectionner un template existant
  const handleSelect = (template) => {
    if (excludeIds.includes(template.id)) return;
    onSelect({ templateId: template.id, templateName: template.name });
  };

  return (
    <div className={styles.picker}>
      {/* En-tête */}
      <div className={styles.header}>
        <span className={styles.headerTitle}>Choisir un formulaire</span>
        <button className={styles.closeBtn} onClick={onClose}>
          <X size={14} />
        </button>
      </div>

      {/* Liste des templates */}
      <div className={styles.list}>
        {loading && (
          <div className={styles.empty}>Chargement...</div>
        )}

        {!loading && templates.length === 0 && (
          <div className={styles.empty}>
            Aucun formulaire chargé.
            <br />
            Importez un fichier HTML ci-dessous.
          </div>
        )}

        {templates.map(t => {
          const isExcluded = excludeIds.includes(t.id);
          return (
            <button
              key={t.id}
              className={`${styles.templateItem} ${isExcluded ? styles.templateDisabled : ''}`}
              onClick={() => handleSelect(t)}
              disabled={isExcluded}
            >
              <FileText size={16} className={styles.templateIcon} />
              <div className={styles.templateInfo}>
                <span className={styles.templateName}>{t.name}</span>
                <span className={styles.templateFile}>{t.fileName}</span>
              </div>
              {isExcluded ? (
                <span className={styles.templateBadge}>Déjà ajouté</span>
              ) : (
                <button
                  className={styles.templateDelete}
                  onClick={(e) => handleDelete(e, t.id)}
                  title="Supprimer ce template"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </button>
          );
        })}
      </div>

      {/* Bouton importer un nouveau template */}
      <div className={styles.footer}>
        <input
          ref={fileInputRef}
          type="file"
          accept=".html,.htm"
          onChange={handleFileUpload}
          className={styles.fileInputHidden}
          id="formTemplateInput"
        />
        <label htmlFor="formTemplateInput" className={styles.uploadBtn}>
          {uploading ? (
            <span>Chargement...</span>
          ) : (
            <>
              <Upload size={14} />
              <span>Importer un fichier HTML</span>
            </>
          )}
        </label>
      </div>
    </div>
  );
}
