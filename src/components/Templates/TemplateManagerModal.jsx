/* ===========================================
   TEMPLATE MANAGER — Créer / Éditer / Supprimer
   des modèles d'événements.

   Deux vues :
   1. Liste des modèles existants
   2. Formulaire d'édition (créer ou modifier)

   Chaque item du modèle = titre + catégorie
   + décalage par rapport à T0 (offsetValue + offsetUnit).
   =========================================== */

import { useState } from 'react';
import { X, Plus, Trash2, ChevronLeft, Edit3, Repeat } from 'lucide-react';
import { CATEGORY_GROUPS, getCategoryById } from '../../constants/medicalCategories';
import {
  loadTemplates,
  addTemplate,
  updateTemplate,
  deleteTemplate,
} from '../../store/templateStore';
import RecurrenceForm from '../Events/RecurrenceForm';
import MiniTimeline from './MiniTimeline';
import styles from './TemplateManagerModal.module.css';

// Options d'unité de décalage
const OFFSET_UNITS = [
  { value: 'days',   label: 'jours' },
  { value: 'weeks',  label: 'sem.' },
  { value: 'months', label: 'mois' },
  { value: 'years',  label: 'ans' },
];

export default function TemplateManagerModal({ onClose }) {
  // Liste des modèles (chargée depuis localStorage)
  const [templates, setTemplates] = useState(() => loadTemplates());

  // Mode : 'list' ou 'edit'
  const [mode, setMode] = useState('list');

  // Modèle en cours d'édition (null = nouveau)
  const [editingId, setEditingId] = useState(null);

  // Champs du formulaire
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [items, setItems] = useState([]);

  // Sélecteur de catégorie : quel item est en train de choisir ?
  const [selectingIndex, setSelectingIndex] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState(null);

  // Index de l'item dont on affiche le formulaire de récurrence (-1 = aucun)
  const [recurrenceOpenIndex, setRecurrenceOpenIndex] = useState(-1);

  // --- Passer en mode édition ---
  const startEditing = (template) => {
    setEditingId(template.id);
    setName(template.name);
    setDescription(template.description || '');
    setItems([...template.items]);
    setMode('edit');
  };

  // --- Passer en mode création ---
  const startCreating = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setItems([{
      title: '', category: null, offsetValue: 0, offsetUnit: 'months',
      recurrenceType: 'none', recurrenceInterval: 1,
      recurrenceEndType: 'never', recurrenceEndDate: null, recurrenceEndCount: null,
    }]);
    setRecurrenceOpenIndex(-1);
    setMode('edit');
  };

  // --- Retour à la liste ---
  const backToList = () => {
    setMode('list');
    setSelectingIndex(null);
    setSelectedGroup(null);
    setRecurrenceOpenIndex(-1);
  };

  // --- Ajouter une ligne d'événement ---
  const addItem = () => {
    setItems(prev => [...prev, {
      title: '', category: null, offsetValue: 0, offsetUnit: 'months',
      recurrenceType: 'none', recurrenceInterval: 1,
      recurrenceEndType: 'never', recurrenceEndDate: null, recurrenceEndCount: null,
    }]);
  };

  // --- Modifier un item ---
  const updateItem = (index, field, value) => {
    setItems(prev => prev.map((item, i) =>
      i === index ? { ...item, [field]: value } : item
    ));
  };

  // --- Supprimer un item ---
  const removeItem = (index) => {
    setItems(prev => prev.filter((_, i) => i !== index));
  };

  // --- Sélectionner une catégorie pour un item ---
  const handleSelectCategory = (itemId) => {
    if (selectingIndex !== null) {
      updateItem(selectingIndex, 'category', itemId);
      setSelectingIndex(null);
      setSelectedGroup(null);
    }
  };

  // --- Sauvegarder le modèle ---
  const handleSave = () => {
    // Filtrer les items vides
    const validItems = items.filter(item => item.title.trim() && item.category);
    if (!name.trim() || validItems.length === 0) return;

    const templateData = {
      name: name.trim(),
      description: description.trim(),
      items: validItems.map(item => ({
        title: item.title.trim(),
        category: item.category,
        offsetValue: item.offsetValue || 0,
        offsetUnit: item.offsetUnit || 'months',
        recurrenceType: item.recurrenceType || 'none',
        recurrenceInterval: item.recurrenceInterval || 1,
        recurrenceEndType: item.recurrenceEndType || 'never',
        recurrenceEndDate: item.recurrenceEndDate || null,
        recurrenceEndCount: item.recurrenceEndCount || null,
      })),
    };

    let updated;
    if (editingId) {
      updated = updateTemplate(editingId, templateData);
    } else {
      updated = addTemplate(templateData);
    }

    setTemplates(updated);
    backToList();
  };

  // --- Supprimer un modèle ---
  const handleDelete = (id) => {
    const updated = deleteTemplate(id);
    setTemplates(updated);
  };

  // Fermer si clic sur le fond
  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  // Info groupe sélectionné (pour le sélecteur de catégorie)
  const activeGroup = CATEGORY_GROUPS.find(g => g.id === selectedGroup);

  // Le formulaire peut-il être sauvegardé ?
  const canSave = name.trim() && items.some(item => item.title.trim() && item.category);

  // Items valides pour la mini-timeline
  const validItemsForPreview = items.filter(item => item.title.trim() && item.category);

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="modal-content" style={{ width: 620, padding: 24, maxHeight: '90vh', overflowY: 'auto' }}>

        {/* En-tête */}
        <div className={styles.header}>
          {mode === 'edit' && (
            <button className={styles.backBtn} onClick={backToList}>
              <ChevronLeft size={18} />
            </button>
          )}
          <h3>
            {mode === 'list'
              ? 'Gérer les modèles'
              : editingId
                ? 'Modifier le modèle'
                : 'Nouveau modèle'}
          </h3>
          <button className={styles.closeBtn} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* ══════ MODE LISTE ══════ */}
        {mode === 'list' && (
          <div className={styles.listView}>
            {templates.length === 0 ? (
              <div className={styles.emptyState}>
                <p>Aucun modèle créé pour l'instant.</p>
                <p className={styles.emptyHint}>
                  Créez un modèle pour ajouter rapidement plusieurs événements d'un coup.
                </p>
              </div>
            ) : (
              <div className={styles.templateList}>
                {templates.map(tpl => (
                  <div key={tpl.id} className={styles.templateCard}>
                    <div className={styles.templateInfo}>
                      <span className={styles.templateName}>{tpl.name}</span>
                      {tpl.description && (
                        <span className={styles.templateDesc}>{tpl.description}</span>
                      )}
                      <span className={styles.templateCount}>
                        {tpl.items.length} événement{tpl.items.length > 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className={styles.templateActions}>
                      <button
                        className={styles.editBtn}
                        onClick={() => startEditing(tpl)}
                        title="Modifier"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        className={styles.deleteBtnSmall}
                        onClick={() => handleDelete(tpl.id)}
                        title="Supprimer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button className={styles.newBtn} onClick={startCreating}>
              <Plus size={16} />
              Nouveau modèle
            </button>
          </div>
        )}

        {/* ══════ MODE ÉDITION ══════ */}
        {mode === 'edit' && (
          <div className={styles.editView}>

            {/* Nom du modèle */}
            <div className={styles.field}>
              <label>Nom du modèle</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ex: Vaccins enfant, Suivi diabète..."
                autoFocus
              />
            </div>

            {/* Description */}
            <div className={styles.field}>
              <label>Description (optionnel)</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Courte description du modèle"
              />
            </div>

            {/* Liste des événements */}
            <div className={styles.field}>
              <label>Événements du modèle</label>
              <div className={styles.itemsList}>
                {items.map((item, index) => {
                  const catInfo = item.category ? getCategoryById(item.category) : null;
                  const hasRecurrence = item.recurrenceType && item.recurrenceType !== 'none';
                  const isRecurrenceOpen = recurrenceOpenIndex === index;

                  return (
                    <div key={index} className={styles.itemBlock}>
                      <div className={styles.itemRow}>
                        <span className={styles.itemNumber}>{index + 1}</span>

                        {/* Titre */}
                        <input
                          type="text"
                          className={styles.itemTitle}
                          value={item.title}
                          onChange={(e) => updateItem(index, 'title', e.target.value)}
                          placeholder="Titre"
                        />

                        {/* Décalage : valeur + unité */}
                        <div className={styles.offsetGroup}>
                          <input
                            type="number"
                            className={styles.offsetValue}
                            value={item.offsetValue ?? 0}
                            onChange={(e) => updateItem(index, 'offsetValue', parseInt(e.target.value) || 0)}
                            title="Décalage par rapport à T0"
                          />
                          <select
                            className={styles.offsetUnit}
                            value={item.offsetUnit || 'months'}
                            onChange={(e) => updateItem(index, 'offsetUnit', e.target.value)}
                          >
                            {OFFSET_UNITS.map(u => (
                              <option key={u.value} value={u.value}>{u.label}</option>
                            ))}
                          </select>
                        </div>

                        {/* Bouton récurrence */}
                        <button
                          type="button"
                          className={`${styles.recurrenceBtn} ${hasRecurrence ? styles.recurrenceBtnActive : ''}`}
                          onClick={() => setRecurrenceOpenIndex(isRecurrenceOpen ? -1 : index)}
                          title={hasRecurrence ? 'Récurrence active' : 'Ajouter une récurrence'}
                        >
                          <Repeat size={13} />
                        </button>

                        {/* Bouton catégorie */}
                        {catInfo ? (
                          <button
                            type="button"
                            className={styles.itemCat}
                            style={{ '--cat-color': catInfo.color }}
                            onClick={() => {
                              setSelectingIndex(index);
                              setSelectedGroup(null);
                            }}
                          >
                            <span
                              className={styles.catDot}
                              style={{ backgroundColor: catInfo.color }}
                            />
                            <span className={styles.catLabel}>{catInfo.label}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            className={styles.itemCatEmpty}
                            onClick={() => {
                              setSelectingIndex(index);
                              setSelectedGroup(null);
                            }}
                          >
                            Catégorie...
                          </button>
                        )}

                        {/* Bouton supprimer */}
                        <button
                          type="button"
                          className={styles.itemRemove}
                          onClick={() => removeItem(index)}
                          title="Retirer"
                        >
                          <X size={14} />
                        </button>
                      </div>

                      {/* Formulaire de récurrence (dépliable) */}
                      {isRecurrenceOpen && (
                        <div className={styles.recurrencePanel}>
                          <RecurrenceForm
                            recurrenceType={item.recurrenceType || 'none'}
                            recurrenceInterval={item.recurrenceInterval || 1}
                            recurrenceEndType={item.recurrenceEndType || 'never'}
                            recurrenceEndDate={item.recurrenceEndDate || null}
                            recurrenceEndCount={item.recurrenceEndCount || null}
                            onChange={(changes) => {
                              setItems(prev => prev.map((it, i) =>
                                i === index ? { ...it, ...changes } : it
                              ));
                            }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Bouton ajouter un événement */}
              <button
                type="button"
                className={styles.addItemBtn}
                onClick={addItem}
              >
                <Plus size={14} />
                Ajouter un événement
              </button>
            </div>

            {/* ── Mini-timeline de prévisualisation ── */}
            {validItemsForPreview.length > 0 && (
              <div className={styles.field}>
                <label>Aperçu sur la timeline</label>
                <MiniTimeline items={items} />
              </div>
            )}

            {/* ── Sélecteur de catégorie (si un item est en cours de sélection) ── */}
            {selectingIndex !== null && (
              <div className={styles.catSelector}>
                <div className={styles.catSelectorHeader}>
                  <span className={styles.catSelectorLabel}>
                    Catégorie pour l'événement {selectingIndex + 1}
                  </span>
                  <button
                    type="button"
                    className={styles.catSelectorClose}
                    onClick={() => { setSelectingIndex(null); setSelectedGroup(null); }}
                  >
                    <X size={14} />
                  </button>
                </div>

                {/* Étape 1 : groupes */}
                {!selectedGroup && (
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
                          className={styles.catDot}
                          style={{ backgroundColor: group.color }}
                        />
                        {group.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Étape 2 : sous-catégories */}
                {selectedGroup && activeGroup && (
                  <div className={styles.subcatPanel}>
                    <button
                      type="button"
                      className={styles.subcatBack}
                      onClick={() => setSelectedGroup(null)}
                    >
                      <ChevronLeft size={14} />
                      {activeGroup.label}
                    </button>
                    <div className={styles.subcatList}>
                      {activeGroup.items.map(sub => (
                        <button
                          key={sub.id}
                          type="button"
                          className={styles.subcatBtn}
                          style={{ '--cat-color': activeGroup.color }}
                          onClick={() => handleSelectCategory(sub.id)}
                        >
                          {sub.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Boutons d'action */}
            <div className={styles.actions}>
              <div className={styles.actionsSpacer} />
              <button type="button" className="btn-secondary" onClick={backToList}>
                Annuler
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={!canSave}
                onClick={handleSave}
              >
                Sauvegarder
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
