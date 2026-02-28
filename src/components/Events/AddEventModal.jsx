/* ===========================================
   EVENT MODAL — Formulaire ajout / édition événement

   Champs minimum viable :
   - Titre (texte libre)
   - Date (date picker)
   - Catégorie (groupe → sous-catégorie)
   - Notes (textarea optionnel)

   Le sélecteur de catégorie fonctionne en 2 temps :
   1. Choisir un groupe (Spécialités, Examens, etc.)
   2. Choisir la sous-catégorie dans ce groupe

   Props :
   - onClose : fermer la modal
   - initialDate : date pré-remplie (clic droit)
   - editingEvent : événement existant à modifier (optionnel)
   =========================================== */

import { useState, useEffect, useRef } from 'react';
import { X, ChevronLeft, Trash2, CheckCircle, Clock, Upload, Paperclip, FileText, Plus, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';
import { useApp } from '../../store/AppProvider';
import { CATEGORY_GROUPS } from '../../constants/medicalCategories';
import { saveAttachment, deleteAttachment, ACCEPTED_TYPES } from '../../store/attachmentStore';
import { getFormSummary } from '../../store/formDataStore';
import AttachmentPreview from './AttachmentPreview';
import RecurrenceForm from './RecurrenceForm';
import FormTemplatePicker from './FormTemplatePicker';
import FormViewer from './FormViewer';
import styles from './AddEventModal.module.css';

export default function AddEventModal({ onClose, initialDate, editingEvent }) {
  const { currentPatient, eventDispatch } = useApp();

  // Mode édition ?
  const isEditing = !!editingEvent;

  // État du formulaire (pré-rempli si édition)
  const [title, setTitle] = useState(isEditing ? editingEvent.title : '');
  const [date, setDate] = useState(
    isEditing ? editingEvent.date : (initialDate || format(new Date(), 'yyyy-MM-dd'))
  );
  const [category, setCategory] = useState(isEditing ? editingEvent.category : null);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [notes, setNotes] = useState(isEditing ? (editingEvent.notes || '') : '');
  const [status, setStatus] = useState(isEditing ? (editingEvent.status || 'planned') : 'planned');

  // Récurrence
  const [recurrenceType, setRecurrenceType] = useState(
    isEditing ? (editingEvent.recurrenceType || 'none') : 'none'
  );
  const [recurrenceInterval, setRecurrenceInterval] = useState(
    isEditing ? (editingEvent.recurrenceInterval || 1) : 1
  );
  const [recurrenceEndType, setRecurrenceEndType] = useState(
    isEditing ? (editingEvent.recurrenceEndType || 'never') : 'never'
  );
  const [recurrenceEndDate, setRecurrenceEndDate] = useState(
    isEditing ? (editingEvent.recurrenceEndDate || null) : null
  );
  const [recurrenceEndCount, setRecurrenceEndCount] = useState(
    isEditing ? (editingEvent.recurrenceEndCount || null) : null
  );

  // Callback pour le RecurrenceForm
  const handleRecurrenceChange = (changes) => {
    if ('recurrenceType' in changes) setRecurrenceType(changes.recurrenceType);
    if ('recurrenceInterval' in changes) setRecurrenceInterval(changes.recurrenceInterval);
    if ('recurrenceEndType' in changes) setRecurrenceEndType(changes.recurrenceEndType);
    if ('recurrenceEndDate' in changes) setRecurrenceEndDate(changes.recurrenceEndDate);
    if ('recurrenceEndCount' in changes) setRecurrenceEndCount(changes.recurrenceEndCount);
  };

  // Pièces jointes : métadonnées { id, name, type, size }
  const [attachments, setAttachments] = useState(
    isEditing ? (editingEvent.attachments || []) : []
  );
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  // Formulaires HTML associés : [{ templateId, templateName }]
  const [forms, setForms] = useState(
    isEditing ? (editingEvent.forms || []) : []
  );
  const [showFormPicker, setShowFormPicker] = useState(false);
  // Pour ouvrir un formulaire dans le viewer
  const [viewingForm, setViewingForm] = useState(null);
  // eventId stable pour le FormViewer (en mode création, on utilise un id temporaire)
  const [tempEventId] = useState(
    isEditing ? editingEvent.id : 'temp-' + Date.now()
  );

  // Résumés synthétiques des formulaires (chargés depuis IndexedDB)
  // { templateId: "texte résumé..." }
  const [formSummaries, setFormSummaries] = useState({});

  // Charger les résumés quand les formulaires changent ou qu'on ferme le viewer
  useEffect(() => {
    if (!isEditing || forms.length === 0) return;
    const loadSummaries = async () => {
      const summaries = {};
      for (const f of forms) {
        const summary = await getFormSummary(editingEvent.id, f.templateId);
        if (summary) summaries[f.templateId] = summary;
      }
      setFormSummaries(summaries);
    };
    loadSummaries();
  }, [isEditing, forms, viewingForm]); // re-charge quand on ferme le viewer

  // Infos du groupe sélectionné (pour affichage)
  const activeGroup = CATEGORY_GROUPS.find(g => g.id === selectedGroup);

  // Label de la catégorie sélectionnée (pour le résumé)
  const categoryLabel = (() => {
    if (!category) return null;
    for (const group of CATEGORY_GROUPS) {
      const item = group.items.find(i => i.id === category);
      if (item) return { group: group.label, color: group.color, label: item.label };
    }
    return null;
  })();

  // --- Gestion des fichiers joints ---

  // Ajouter des fichiers
  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    setUploading(true);
    // eventId temporaire pour les nouveaux événements
    const tempEventId = isEditing ? editingEvent.id : 'temp-' + Date.now();

    try {
      const newAttachments = [];
      for (const file of files) {
        const meta = await saveAttachment(file, tempEventId);
        newAttachments.push(meta);
      }
      setAttachments(prev => [...prev, ...newAttachments]);
    } catch (err) {
      console.error('Erreur upload:', err);
    }
    setUploading(false);
    // Reset l'input pour pouvoir re-sélectionner le même fichier
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Retirer un fichier
  const handleRemoveAttachment = async (attachmentId) => {
    await deleteAttachment(attachmentId);
    setAttachments(prev => prev.filter(a => a.id !== attachmentId));
  };

  // Soumettre le formulaire
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !date || !category || !currentPatient) return;

    if (isEditing) {
      // Mode édition : mettre à jour l'événement existant
      eventDispatch({
        type: 'UPDATE_EVENT',
        payload: {
          patientId: currentPatient.id,
          eventId: editingEvent.id,
          changes: {
            title: title.trim(),
            date,
            category,
            notes: notes.trim(),
            status,
            attachments,
            forms,
            recurrenceType,
            recurrenceInterval,
            recurrenceEndType,
            recurrenceEndDate,
            recurrenceEndCount,
          },
        },
      });
    } else {
      // Mode ajout : créer un nouvel événement
      eventDispatch({
        type: 'ADD_EVENT',
        payload: {
          patientId: currentPatient.id,
          event: {
            id: Date.now().toString(),
            title: title.trim(),
            date,
            category,
            notes: notes.trim(),
            status,
            attachments,
            forms,
            recurrenceType,
            recurrenceInterval,
            recurrenceEndType,
            recurrenceEndDate,
            recurrenceEndCount,
          },
        },
      });
    }

    onClose();
  };

  // Supprimer l'événement (mode édition uniquement)
  const handleDelete = () => {
    if (!isEditing || !currentPatient) return;
    eventDispatch({
      type: 'DELETE_EVENT',
      payload: {
        patientId: currentPatient.id,
        eventId: editingEvent.id,
      },
    });
    onClose();
  };

  // Sélectionner une sous-catégorie → fermer le sélecteur
  const handleSelectCategory = (itemId) => {
    setCategory(itemId);
    setSelectedGroup(null);
  };

  // Fermer si clic sur le fond
  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="modal-content" style={{ width: 520, padding: 24 }}>

        {/* En-tête */}
        <div className={styles.header}>
          <h3>{isEditing ? 'Modifier l\'événement' : 'Nouvel événement'}</h3>
          <button className={styles.closeBtn} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Formulaire */}
        <form onSubmit={handleSubmit} className={styles.form}>

          {/* Titre */}
          <div className={styles.field}>
            <label htmlFor="eventTitle">Titre</label>
            <input
              id="eventTitle"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="ex: Prise de sang, Radio thorax..."
              autoFocus
            />
          </div>

          {/* Date */}
          <div className={styles.field}>
            <label htmlFor="eventDate">Date</label>
            <input
              id="eventDate"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          {/* Statut : prévu ou accompli */}
          <div className={styles.field}>
            <label>Statut</label>
            <div className={styles.statusToggle}>
              <button
                type="button"
                className={`${styles.statusBtn} ${status === 'planned' ? styles.statusActive : ''}`}
                data-status="planned"
                onClick={() => setStatus('planned')}
              >
                <Clock size={14} />
                Prévu
              </button>
              <button
                type="button"
                className={`${styles.statusBtn} ${status === 'done' ? styles.statusActive : ''}`}
                data-status="done"
                onClick={() => setStatus('done')}
              >
                <CheckCircle size={14} />
                Accompli
              </button>
            </div>
          </div>

          {/* ── Récurrence ── */}
          <div className={styles.field}>
            <RecurrenceForm
              recurrenceType={recurrenceType}
              recurrenceInterval={recurrenceInterval}
              recurrenceEndType={recurrenceEndType}
              recurrenceEndDate={recurrenceEndDate}
              recurrenceEndCount={recurrenceEndCount}
              onChange={handleRecurrenceChange}
            />
          </div>

          {/* ── Catégorie : sélecteur en 2 temps ── */}
          <div className={styles.field}>
            <label>Catégorie</label>

            {/* Résumé de la catégorie choisie (si déjà sélectionnée) */}
            {categoryLabel && !selectedGroup && (
              <button
                type="button"
                className={styles.categorySelected}
                style={{ '--cat-color': categoryLabel.color }}
                onClick={() => setSelectedGroup(null)}
              >
                <span
                  className={styles.categoryDot}
                  style={{ backgroundColor: categoryLabel.color }}
                />
                <span className={styles.categorySelectedText}>
                  {categoryLabel.group} → {categoryLabel.label}
                </span>
                <span
                  className={styles.categoryChange}
                  onClick={(e) => { e.stopPropagation(); setCategory(null); }}
                >
                  Changer
                </span>
              </button>
            )}

            {/* Étape 1 : choisir un groupe */}
            {!category && !selectedGroup && (
              <div className={styles.groupGrid}>
                {CATEGORY_GROUPS.map(group => (
                  <button
                    key={group.id}
                    type="button"
                    className={styles.groupBtn}
                    style={{ '--cat-color': group.color }}
                    onClick={() => setSelectedGroup(group.id)}
                  >
                    <span
                      className={styles.categoryDot}
                      style={{ backgroundColor: group.color }}
                    />
                    {group.label}
                    <span className={styles.groupCount}>
                      {group.items.length}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Étape 2 : choisir la sous-catégorie dans le groupe */}
            {selectedGroup && activeGroup && (
              <div className={styles.subcategoryPanel}>
                <button
                  type="button"
                  className={styles.backBtn}
                  onClick={() => setSelectedGroup(null)}
                >
                  <ChevronLeft size={16} />
                  {activeGroup.label}
                </button>
                <div className={styles.subcategoryList}>
                  {activeGroup.items.map(item => (
                    <button
                      key={item.id}
                      type="button"
                      className={`${styles.subcategoryBtn} ${category === item.id ? styles.subcategoryActive : ''}`}
                      style={{ '--cat-color': activeGroup.color }}
                      onClick={() => handleSelectCategory(item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Notes */}
          <div className={styles.field}>
            <label htmlFor="eventNotes">Notes (optionnel)</label>
            <textarea
              id="eventNotes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Résultats, remarques..."
              rows={3}
            />
          </div>

          {/* ── Pièces jointes ── */}
          <div className={styles.field}>
            <label>Documents joints</label>

            {/* Liste des fichiers déjà attachés */}
            {attachments.length > 0 && (
              <div className={styles.attachmentList}>
                {attachments.map(att => (
                  <AttachmentPreview
                    key={att.id}
                    attachment={att}
                    onRemove={handleRemoveAttachment}
                  />
                ))}
              </div>
            )}

            {/* Zone d'ajout de fichier */}
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_TYPES}
              multiple
              onChange={handleFileSelect}
              className={styles.fileInputHidden}
              id="fileInput"
            />
            <label htmlFor="fileInput" className={styles.uploadZone}>
              {uploading ? (
                <span className={styles.uploadText}>Chargement...</span>
              ) : (
                <>
                  <Upload size={18} />
                  <span className={styles.uploadText}>
                    Ajouter un document
                  </span>
                  <span className={styles.uploadHint}>
                    PDF, images, Word, Excel, texte...
                  </span>
                </>
              )}
            </label>
          </div>

          {/* ── Formulaires HTML ── */}
          <div className={styles.field}>
            <label>Formulaires</label>

            {/* Liste des formulaires déjà associés */}
            {forms.length > 0 && (
              <div className={styles.formList}>
                {forms.map(f => (
                  <div key={f.templateId} className={styles.formChipWrapper}>
                    <div className={styles.formChip}>
                      <FileText size={14} className={styles.formChipIcon} />
                      <span className={styles.formChipName}>{f.templateName}</span>
                      <button
                        type="button"
                        className={styles.formChipOpen}
                        onClick={() => setViewingForm(f)}
                        title="Ouvrir le formulaire"
                      >
                        <ExternalLink size={13} />
                      </button>
                      <button
                        type="button"
                        className={styles.formChipRemove}
                        onClick={() => setForms(prev => prev.filter(x => x.templateId !== f.templateId))}
                        title="Retirer"
                      >
                        <X size={13} />
                      </button>
                    </div>
                    {/* Résumé synthétique affiché directement */}
                    {formSummaries[f.templateId] && (
                      <div className={styles.formSummary}>
                        <div className={styles.formSummaryLabel}>Note résumée :</div>
                        <pre className={styles.formSummaryText}>
                          {formSummaries[f.templateId]}
                        </pre>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Picker ou bouton pour l'ouvrir */}
            {showFormPicker ? (
              <FormTemplatePicker
                onSelect={(template) => {
                  setForms(prev => [...prev, template]);
                  setShowFormPicker(false);
                }}
                onClose={() => setShowFormPicker(false)}
                excludeIds={forms.map(f => f.templateId)}
              />
            ) : (
              <button
                type="button"
                className={styles.addFormBtn}
                onClick={() => setShowFormPicker(true)}
              >
                <Plus size={16} />
                <span>Ajouter un formulaire</span>
              </button>
            )}
          </div>

          {/* Boutons */}
          <div className={styles.actions}>
            {/* Bouton supprimer (mode édition uniquement) */}
            {isEditing && (
              <button
                type="button"
                className={styles.deleteBtn}
                onClick={handleDelete}
              >
                <Trash2 size={15} />
                Supprimer
              </button>
            )}
            <div className={styles.actionsSpacer} />
            <button type="button" className="btn-secondary" onClick={onClose}>
              Annuler
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={!title.trim() || !date || !category}
            >
              {isEditing ? 'Enregistrer' : 'Ajouter'}
            </button>
          </div>
        </form>
      </div>
      {/* ── FormViewer (modal par-dessus) ── */}
      {viewingForm && (
        <FormViewer
          templateId={viewingForm.templateId}
          eventId={isEditing ? editingEvent.id : tempEventId}
          templateName={viewingForm.templateName}
          patientId={currentPatient?.id}
          eventDate={date}
          onClose={() => setViewingForm(null)}
        />
      )}
    </div>
  );
}
