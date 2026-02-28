/* ===========================================
   ATTACHMENT PREVIEW — Aperçu des pièces jointes

   Affiche chaque fichier différemment selon son type :
   - PDF     → iframe intégrée
   - Image   → aperçu image
   - Texte   → contenu texte brut
   - Autres  → icône + nom du fichier

   Utilisé dans la modal d'édition.
   =========================================== */

import { useState, useEffect } from 'react';
import { FileText, Image, File, X, Eye, Download, Loader } from 'lucide-react';
import { getAttachment, formatFileSize, getFileCategory } from '../../store/attachmentStore';
import styles from './AttachmentPreview.module.css';

export default function AttachmentPreview({ attachment, onRemove }) {
  const [previewData, setPreviewData] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [loading, setLoading] = useState(false);
  const [textContent, setTextContent] = useState(null);

  const category = getFileCategory(attachment.type);

  // Icône selon le type
  const TypeIcon = category === 'image' ? Image
    : category === 'text' ? FileText
    : File;

  // Charger le contenu depuis IndexedDB pour la prévisualisation
  const loadPreview = async () => {
    setLoading(true);
    try {
      const record = await getAttachment(attachment.id);
      if (record) {
        setPreviewData(record.data);

        // Pour les fichiers texte, décoder le contenu
        if (category === 'text') {
          const response = await fetch(record.data);
          const text = await response.text();
          setTextContent(text);
        }
      }
    } catch (err) {
      console.error('Erreur chargement pièce jointe:', err);
    }
    setLoading(false);
  };

  // Ouvrir la prévisualisation
  const handlePreview = async () => {
    if (!previewData) await loadPreview();
    setShowPreview(true);
  };

  // Télécharger le fichier
  const handleDownload = async () => {
    let data = previewData;
    if (!data) {
      const record = await getAttachment(attachment.id);
      if (record) data = record.data;
    }
    if (!data) return;

    const link = document.createElement('a');
    link.href = data;
    link.download = attachment.name;
    link.click();
  };

  return (
    <>
      {/* Ligne résumé du fichier */}
      <div className={styles.item}>
        <TypeIcon size={16} className={styles.icon} />
        <div className={styles.info}>
          <span className={styles.name} title={attachment.name}>
            {attachment.name}
          </span>
          <span className={styles.size}>
            {formatFileSize(attachment.size)}
          </span>
        </div>
        <div className={styles.actions}>
          {/* Bouton aperçu (PDF, images, texte) */}
          {(category === 'pdf' || category === 'image' || category === 'text') && (
            <button
              type="button"
              className={styles.actionBtn}
              onClick={handlePreview}
              title="Aperçu"
            >
              <Eye size={14} />
            </button>
          )}
          {/* Bouton télécharger */}
          <button
            type="button"
            className={styles.actionBtn}
            onClick={handleDownload}
            title="Télécharger"
          >
            <Download size={14} />
          </button>
          {/* Bouton supprimer */}
          {onRemove && (
            <button
              type="button"
              className={`${styles.actionBtn} ${styles.removeBtn}`}
              onClick={() => onRemove(attachment.id)}
              title="Retirer"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Modal de prévisualisation */}
      {showPreview && previewData && (
        <div
          className={styles.previewOverlay}
          onClick={() => setShowPreview(false)}
        >
          <div
            className={styles.previewContent}
            onClick={(e) => e.stopPropagation()}
          >
            {/* En-tête */}
            <div className={styles.previewHeader}>
              <span className={styles.previewTitle}>{attachment.name}</span>
              <button
                className={styles.previewClose}
                onClick={() => setShowPreview(false)}
              >
                <X size={18} />
              </button>
            </div>

            {/* Contenu selon le type */}
            <div className={styles.previewBody}>
              {loading && (
                <div className={styles.previewLoading}>
                  <Loader size={24} className={styles.spinner} />
                  Chargement...
                </div>
              )}

              {!loading && category === 'pdf' && (
                <iframe
                  src={previewData}
                  className={styles.previewIframe}
                  title={attachment.name}
                />
              )}

              {!loading && category === 'image' && (
                <img
                  src={previewData}
                  alt={attachment.name}
                  className={styles.previewImage}
                />
              )}

              {!loading && category === 'text' && textContent && (
                <pre className={styles.previewText}>{textContent}</pre>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
