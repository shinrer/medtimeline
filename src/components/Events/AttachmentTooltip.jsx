/* ===========================================
   ATTACHMENT TOOLTIP — Aperçu au survol

   Affiché quand on survole le badge trombone
   sur une carte de la timeline.

   Charge le contenu réel depuis IndexedDB et
   affiche un aperçu intégré :
   - PDF     → iframe
   - Image   → image pleine taille
   - Texte   → contenu texte brut
   - Autres  → icône + nom (pas de preview)

   Si un seul fichier → aperçu direct.
   Si plusieurs → liste avec clic pour preview.

   Portail React → s'affiche dans <body>,
   pas clippé par le overflow:hidden de la carte.
   =========================================== */

import { useState, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { FileText, Image, FileSpreadsheet, File, Presentation, Loader } from 'lucide-react';
import { getAttachment, formatFileSize, getFileCategory } from '../../store/attachmentStore';
import styles from './AttachmentTooltip.module.css';

// Icône selon le type de fichier
function FileIcon({ category, size = 14 }) {
  switch (category) {
    case 'image': return <Image size={size} />;
    case 'pdf': return <FileText size={size} style={{ color: '#ef4444' }} />;
    case 'text': return <FileText size={size} />;
    case 'spreadsheet': return <FileSpreadsheet size={size} style={{ color: '#16a34a' }} />;
    case 'presentation': return <Presentation size={size} style={{ color: '#f59e0b' }} />;
    case 'document': return <FileText size={size} style={{ color: '#3b82f6' }} />;
    default: return <File size={size} />;
  }
}

// Composant d'aperçu d'un fichier
function FilePreview({ data, type, name }) {
  const cat = getFileCategory(type);

  if (cat === 'pdf' && data) {
    return (
      <iframe
        src={data}
        className={styles.previewIframe}
        title={name}
      />
    );
  }

  if (cat === 'image' && data) {
    return (
      <img src={data} alt={name} className={styles.previewImage} />
    );
  }

  if (cat === 'text' && data) {
    // Décoder le base64 data URL en texte
    try {
      const base64 = data.split(',')[1];
      const text = atob(base64);
      return (
        <pre className={styles.previewText}>{text.slice(0, 2000)}</pre>
      );
    } catch {
      return null;
    }
  }

  // Pas de preview possible
  return (
    <div className={styles.previewFallback}>
      <FileIcon category={cat} size={32} />
      <span>Aperçu non disponible</span>
      <span className={styles.previewFallbackHint}>
        Cliquez sur la carte pour ouvrir
      </span>
    </div>
  );
}

export default function AttachmentTooltip({ attachments, children }) {
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [fileData, setFileData] = useState({});   // { id: dataURL }
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  // Fichier actuellement prévisualisé (par défaut le premier)
  const [activeId, setActiveId] = useState(null);
  const hideTimeout = useRef(null);
  const wrapperRef = useRef(null);

  // Charger TOUT le contenu au premier survol
  const loadFileData = async () => {
    if (loaded) return;
    setLoading(true);
    setLoaded(true);

    const results = {};
    for (const att of attachments) {
      try {
        const record = await getAttachment(att.id);
        if (record) results[att.id] = record.data;
      } catch (err) {
        console.error('Erreur chargement fichier:', err);
      }
    }
    setFileData(results);
    setLoading(false);
    // Activer le premier fichier par défaut
    if (attachments.length > 0 && !activeId) {
      setActiveId(attachments[0].id);
    }
  };

  // Position du tooltip par rapport au viewport
  // On place le tooltip à côté du badge, pas au-dessus,
  // pour avoir assez de place pour un aperçu A4
  const updatePosition = useCallback(() => {
    if (!wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const tooltipW = 460;
    const tooltipH = 680;
    const margin = 12;

    // Par défaut : à droite du badge
    let left = rect.right + margin;
    let top = rect.top - 40;

    // Si ça dépasse à droite → placer à gauche
    if (left + tooltipW > window.innerWidth - margin) {
      left = rect.left - tooltipW - margin;
    }
    // Si ça dépasse encore à gauche → centrer
    if (left < margin) {
      left = Math.max(margin, (window.innerWidth - tooltipW) / 2);
    }
    // Si ça dépasse en bas → remonter
    if (top + tooltipH > window.innerHeight - margin) {
      top = window.innerHeight - tooltipH - margin;
    }
    // Si ça dépasse en haut
    if (top < margin) top = margin;

    setPosition({ top, left });
  }, []);

  const handleMouseEnter = () => {
    clearTimeout(hideTimeout.current);
    updatePosition();
    setVisible(true);
    loadFileData();
    if (attachments.length > 0 && !activeId) {
      setActiveId(attachments[0].id);
    }
  };

  const handleMouseLeave = () => {
    hideTimeout.current = setTimeout(() => setVisible(false), 250);
  };

  const activeAtt = attachments.find(a => a.id === activeId);

  // Rendu portail
  const tooltipContent = visible ? createPortal(
    <div
      className={styles.tooltip}
      style={{ top: position.top, left: position.left }}
      onMouseEnter={() => clearTimeout(hideTimeout.current)}
      onMouseLeave={() => {
        hideTimeout.current = setTimeout(() => setVisible(false), 200);
      }}
    >
      {/* Zone d'aperçu */}
      <div className={styles.previewArea}>
        {loading ? (
          <div className={styles.previewLoading}>
            <Loader size={20} className={styles.spinner} />
            <span>Chargement...</span>
          </div>
        ) : activeAtt ? (
          <FilePreview
            data={fileData[activeAtt.id]}
            type={activeAtt.type}
            name={activeAtt.name}
          />
        ) : null}
      </div>

      {/* Liste des fichiers (si plusieurs) */}
      <div className={styles.fileList}>
        {attachments.map(att => {
          const cat = getFileCategory(att.type);
          const isActive = att.id === activeId;
          return (
            <div
              key={att.id}
              className={`${styles.fileItem} ${isActive ? styles.fileItemActive : ''}`}
              onMouseEnter={() => setActiveId(att.id)}
            >
              <div className={styles.fileIcon}>
                <FileIcon category={cat} />
              </div>
              <div className={styles.fileInfo}>
                <span className={styles.fileName}>{att.name}</span>
                <span className={styles.fileSize}>{formatFileSize(att.size)}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className={styles.arrow} />
    </div>,
    document.body
  ) : null;

  return (
    <div
      ref={wrapperRef}
      className={styles.wrapper}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {children}
      {tooltipContent}
    </div>
  );
}
