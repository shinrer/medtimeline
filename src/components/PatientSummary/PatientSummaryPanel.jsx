/* ===========================================
   PATIENT SUMMARY PANEL — Fiche patient enrichie

   Panneau latéral rétractable (même pattern que VitalsPanel)
   accessible depuis la timeline.

   Sections :
   1. Alertes (allergies graves en bandeau rouge)
   2. Allergies (liste éditable)
   3. Antécédents personnels
   4. Antécédents familiaux
   5. Traitements en cours
   6. Médecin traitant
   7. Notes libres

   Props :
   - patientId  : id du patient courant
   - patient    : objet patient complet
   - onClose()  : fermer le panneau
   =========================================== */

import { useState, useCallback } from 'react';
import {
  X, UserRound, AlertTriangle, Pill, HeartPulse, Users,
  Stethoscope, StickyNote, Plus, Trash2, ChevronDown, ChevronRight, Edit3, Check
} from 'lucide-react';
import { useApp } from '../../store/AppProvider';
import { defaultMedicalData } from '../../store/patientReducer';
import { formatNIR, getSexLabel, getRegimeName } from '../../services/carteVitaleService';
import styles from './PatientSummaryPanel.module.css';

// ─── Utilitaires ───

const SEVERITY_LABELS = {
  'low': 'Faible',
  'moderate': 'Modérée',
  'severe': 'Sévère',
  'life-threatening': 'Vitale',
};

const SEVERITY_COLORS = {
  'low': '#22c55e',
  'moderate': '#eab308',
  'severe': '#f97316',
  'life-threatening': '#ef4444',
};

const ALLERGY_TYPES = {
  'medication': 'Médicament',
  'food': 'Alimentaire',
  'environment': 'Environnement',
  'other': 'Autre',
};

// ═══════════════════════════════════════════
// COMPOSANT PRINCIPAL
// ═══════════════════════════════════════════

export default function PatientSummaryPanel({ patientId, patient, onClose }) {
  const { patientDispatch } = useApp();

  // Sections ouvertes/fermées
  const [openSections, setOpenSections] = useState(new Set([
    'allergies', 'antecedentsPerso', 'traitements', 'medecinTraitant'
  ]));

  const toggleSection = (key) => {
    setOpenSections(prev => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  };

  // Helper pour dispatch les mises à jour médicales
  const updateField = useCallback((field, value) => {
    patientDispatch({
      type: 'UPDATE_PATIENT_MEDICAL',
      payload: { patientId, field, value },
    });
  }, [patientDispatch, patientId]);

  // Récupérer les données médicales (avec fallback sur défaut)
  const allergies = patient.allergies || defaultMedicalData.allergies;
  const antecedentsPerso = patient.antecedentsPersonnels || defaultMedicalData.antecedentsPersonnels;
  const antecedentsFam = patient.antecedentsFamiliaux || defaultMedicalData.antecedentsFamiliaux;
  const traitements = patient.traitements || defaultMedicalData.traitements;
  const medecinTraitant = patient.medecinTraitant || defaultMedicalData.medecinTraitant;
  const notesLibres = patient.notesLibres || defaultMedicalData.notesLibres;

  // Allergies critiques pour le bandeau d'alerte
  const criticalAllergies = allergies.filter(
    a => a.severity === 'severe' || a.severity === 'life-threatening'
  );

  // Calcul de l'âge
  const age = patient.birthDate ? calculateAge(patient.birthDate) : null;

  return (
    <div className={styles.panel}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerTitle}>
          <UserRound size={18} />
          <span>Fiche Patient</span>
        </div>
        <button className={styles.closeBtn} onClick={onClose} title="Fermer">
          <X size={18} />
        </button>
      </div>

      {/* Contenu scrollable */}
      <div className={styles.content}>

        {/* === Identité rapide === */}
        <div className={styles.identityCard}>
          <div className={styles.identityName}>{patient.name}</div>
          <div className={styles.identityDetails}>
            {patient.sex && <span>{getSexLabel(patient.sex)}</span>}
            {age !== null && <span>{age} ans</span>}
            {patient.birthDate && <span>Né(e) le {formatDate(patient.birthDate)}</span>}
          </div>
          {patient.nir && (
            <div className={styles.identityNir}>
              NIR : {formatNIR(patient.nir)}
            </div>
          )}
          {patient.regime && (
            <div className={styles.identityRegime}>
              {getRegimeName(patient.regime)}
              {patient.caisse && ` — Caisse ${patient.caisse}`}
            </div>
          )}
        </div>

        {/* === Bandeau d'alerte allergies critiques === */}
        {criticalAllergies.length > 0 && (
          <div className={styles.alertBanner}>
            <AlertTriangle size={16} />
            <div className={styles.alertContent}>
              <strong>Allergies critiques</strong>
              <span>
                {criticalAllergies.map(a => a.name).join(', ')}
              </span>
            </div>
          </div>
        )}

        {/* === Section Allergies === */}
        <CollapsibleSection
          icon={<AlertTriangle size={16} />}
          label="Allergies"
          count={allergies.length}
          isOpen={openSections.has('allergies')}
          onToggle={() => toggleSection('allergies')}
          accentColor="#ef4444"
        >
          <AllergiesEditor
            allergies={allergies}
            onChange={(val) => updateField('allergies', val)}
          />
        </CollapsibleSection>

        {/* === Section Antécédents personnels === */}
        <CollapsibleSection
          icon={<HeartPulse size={16} />}
          label="Antécédents personnels"
          count={antecedentsPerso.length}
          isOpen={openSections.has('antecedentsPerso')}
          onToggle={() => toggleSection('antecedentsPerso')}
          accentColor="#8b5cf6"
        >
          <AntecedentsEditor
            items={antecedentsPerso}
            onChange={(val) => updateField('antecedentsPersonnels', val)}
            showDate
            showActive
          />
        </CollapsibleSection>

        {/* === Section Antécédents familiaux === */}
        <CollapsibleSection
          icon={<Users size={16} />}
          label="Antécédents familiaux"
          count={antecedentsFam.length}
          isOpen={openSections.has('antecedentsFam')}
          onToggle={() => toggleSection('antecedentsFam')}
          accentColor="#06b6d4"
        >
          <FamilyAntecedentsEditor
            items={antecedentsFam}
            onChange={(val) => updateField('antecedentsFamiliaux', val)}
          />
        </CollapsibleSection>

        {/* === Section Traitements en cours === */}
        <CollapsibleSection
          icon={<Pill size={16} />}
          label="Traitements en cours"
          count={traitements.filter(t => t.active !== false).length}
          isOpen={openSections.has('traitements')}
          onToggle={() => toggleSection('traitements')}
          accentColor="#22c55e"
        >
          <TraitementsEditor
            items={traitements}
            onChange={(val) => updateField('traitements', val)}
          />
        </CollapsibleSection>

        {/* === Section Médecin traitant === */}
        <CollapsibleSection
          icon={<Stethoscope size={16} />}
          label="Médecin traitant"
          count={medecinTraitant ? 1 : 0}
          isOpen={openSections.has('medecinTraitant')}
          onToggle={() => toggleSection('medecinTraitant')}
          accentColor="#3b82f6"
        >
          <MedecinTraitantEditor
            data={medecinTraitant}
            onChange={(val) => updateField('medecinTraitant', val)}
          />
        </CollapsibleSection>

        {/* === Section Notes libres === */}
        <CollapsibleSection
          icon={<StickyNote size={16} />}
          label="Notes"
          isOpen={openSections.has('notes')}
          onToggle={() => toggleSection('notes')}
          accentColor="#f59e0b"
        >
          <textarea
            className={styles.notesArea}
            value={notesLibres}
            onChange={(e) => updateField('notesLibres', e.target.value)}
            placeholder="Notes libres sur le patient..."
            rows={4}
          />
        </CollapsibleSection>

      </div>
    </div>
  );
}

// ═══════════════════════════════════════════
// SECTION DÉPLIABLE (réutilisable)
// ═══════════════════════════════════════════

function CollapsibleSection({ icon, label, count, isOpen, onToggle, accentColor, children }) {
  return (
    <div className={styles.section}>
      <button
        className={styles.sectionHeader}
        onClick={onToggle}
        style={{ '--section-accent': accentColor }}
      >
        {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        <span className={styles.sectionIcon}>{icon}</span>
        <span className={styles.sectionLabel}>{label}</span>
        {count !== undefined && count > 0 && (
          <span className={styles.sectionBadge}>{count}</span>
        )}
      </button>
      {isOpen && (
        <div className={styles.sectionBody}>
          {children}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════
// ÉDITEUR ALLERGIES
// ═══════════════════════════════════════════

function AllergiesEditor({ allergies, onChange }) {
  const [adding, setAdding] = useState(false);
  const [newAllergy, setNewAllergy] = useState({ name: '', severity: 'moderate', type: 'medication', notes: '' });

  const addAllergy = () => {
    if (!newAllergy.name.trim()) return;
    onChange([...allergies, { ...newAllergy, id: Date.now().toString() }]);
    setNewAllergy({ name: '', severity: 'moderate', type: 'medication', notes: '' });
    setAdding(false);
  };

  const removeAllergy = (index) => {
    onChange(allergies.filter((_, i) => i !== index));
  };

  return (
    <div className={styles.editorList}>
      {allergies.length === 0 && !adding && (
        <div className={styles.emptyHint}>Aucune allergie enregistrée</div>
      )}

      {allergies.map((allergy, i) => (
        <div key={allergy.id || i} className={styles.allergyItem}>
          <div className={styles.allergyMain}>
            <span
              className={styles.severityDot}
              style={{ backgroundColor: SEVERITY_COLORS[allergy.severity] }}
              title={SEVERITY_LABELS[allergy.severity]}
            />
            <span className={styles.allergyName}>{allergy.name}</span>
            <span className={styles.allergyType}>{ALLERGY_TYPES[allergy.type] || allergy.type}</span>
            <button className={styles.deleteBtn} onClick={() => removeAllergy(i)} title="Supprimer">
              <Trash2 size={12} />
            </button>
          </div>
          {allergy.notes && (
            <div className={styles.allergyNotes}>{allergy.notes}</div>
          )}
        </div>
      ))}

      {adding ? (
        <div className={styles.addForm}>
          <input
            className={styles.input}
            placeholder="Nom de l'allergène"
            value={newAllergy.name}
            onChange={(e) => setNewAllergy({ ...newAllergy, name: e.target.value })}
            autoFocus
          />
          <div className={styles.addFormRow}>
            <select
              className={styles.select}
              value={newAllergy.severity}
              onChange={(e) => setNewAllergy({ ...newAllergy, severity: e.target.value })}
            >
              {Object.entries(SEVERITY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            <select
              className={styles.select}
              value={newAllergy.type}
              onChange={(e) => setNewAllergy({ ...newAllergy, type: e.target.value })}
            >
              {Object.entries(ALLERGY_TYPES).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          <input
            className={styles.input}
            placeholder="Notes (optionnel)"
            value={newAllergy.notes}
            onChange={(e) => setNewAllergy({ ...newAllergy, notes: e.target.value })}
          />
          <div className={styles.addFormActions}>
            <button className={styles.confirmBtn} onClick={addAllergy}>
              <Check size={14} /> Ajouter
            </button>
            <button className={styles.cancelBtn} onClick={() => setAdding(false)}>
              Annuler
            </button>
          </div>
        </div>
      ) : (
        <button className={styles.addBtn} onClick={() => setAdding(true)}>
          <Plus size={14} /> Ajouter une allergie
        </button>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════
// ÉDITEUR ANTÉCÉDENTS PERSONNELS
// ═══════════════════════════════════════════

function AntecedentsEditor({ items, onChange, showDate, showActive }) {
  const [adding, setAdding] = useState(false);
  const [newItem, setNewItem] = useState({ label: '', date: '', notes: '', active: true });

  const addItem = () => {
    if (!newItem.label.trim()) return;
    onChange([...items, { ...newItem, id: Date.now().toString() }]);
    setNewItem({ label: '', date: '', notes: '', active: true });
    setAdding(false);
  };

  const removeItem = (index) => {
    onChange(items.filter((_, i) => i !== index));
  };

  const toggleActive = (index) => {
    onChange(items.map((item, i) => i === index ? { ...item, active: !item.active } : item));
  };

  return (
    <div className={styles.editorList}>
      {items.length === 0 && !adding && (
        <div className={styles.emptyHint}>Aucun antécédent enregistré</div>
      )}

      {items.map((item, i) => (
        <div key={item.id || i} className={`${styles.listItem} ${item.active === false ? styles.listItemInactive : ''}`}>
          <div className={styles.listItemMain}>
            {showActive && (
              <button
                className={`${styles.activeDot} ${item.active !== false ? styles.activeDotOn : ''}`}
                onClick={() => toggleActive(i)}
                title={item.active !== false ? 'Actif' : 'Résolu'}
              />
            )}
            <span className={styles.listItemLabel}>{item.label}</span>
            {showDate && item.date && (
              <span className={styles.listItemDate}>{formatDate(item.date)}</span>
            )}
            <button className={styles.deleteBtn} onClick={() => removeItem(i)} title="Supprimer">
              <Trash2 size={12} />
            </button>
          </div>
          {item.notes && <div className={styles.listItemNotes}>{item.notes}</div>}
        </div>
      ))}

      {adding ? (
        <div className={styles.addForm}>
          <input
            className={styles.input}
            placeholder="Antécédent (ex: Diabète type 2)"
            value={newItem.label}
            onChange={(e) => setNewItem({ ...newItem, label: e.target.value })}
            autoFocus
          />
          {showDate && (
            <input
              className={styles.input}
              type="date"
              value={newItem.date}
              onChange={(e) => setNewItem({ ...newItem, date: e.target.value })}
            />
          )}
          <input
            className={styles.input}
            placeholder="Notes (optionnel)"
            value={newItem.notes}
            onChange={(e) => setNewItem({ ...newItem, notes: e.target.value })}
          />
          <div className={styles.addFormActions}>
            <button className={styles.confirmBtn} onClick={addItem}>
              <Check size={14} /> Ajouter
            </button>
            <button className={styles.cancelBtn} onClick={() => setAdding(false)}>
              Annuler
            </button>
          </div>
        </div>
      ) : (
        <button className={styles.addBtn} onClick={() => setAdding(true)}>
          <Plus size={14} /> Ajouter un antécédent
        </button>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════
// ÉDITEUR ANTÉCÉDENTS FAMILIAUX
// ═══════════════════════════════════════════

function FamilyAntecedentsEditor({ items, onChange }) {
  const [adding, setAdding] = useState(false);
  const [newItem, setNewItem] = useState({ label: '', relation: '', notes: '' });

  const RELATIONS = ['Père', 'Mère', 'Frère', 'Sœur', 'Grand-père', 'Grand-mère', 'Oncle', 'Tante', 'Autre'];

  const addItem = () => {
    if (!newItem.label.trim()) return;
    onChange([...items, { ...newItem, id: Date.now().toString() }]);
    setNewItem({ label: '', relation: '', notes: '' });
    setAdding(false);
  };

  const removeItem = (index) => {
    onChange(items.filter((_, i) => i !== index));
  };

  return (
    <div className={styles.editorList}>
      {items.length === 0 && !adding && (
        <div className={styles.emptyHint}>Aucun antécédent familial enregistré</div>
      )}

      {items.map((item, i) => (
        <div key={item.id || i} className={styles.listItem}>
          <div className={styles.listItemMain}>
            <span className={styles.listItemLabel}>{item.label}</span>
            {item.relation && (
              <span className={styles.relationBadge}>{item.relation}</span>
            )}
            <button className={styles.deleteBtn} onClick={() => removeItem(i)} title="Supprimer">
              <Trash2 size={12} />
            </button>
          </div>
          {item.notes && <div className={styles.listItemNotes}>{item.notes}</div>}
        </div>
      ))}

      {adding ? (
        <div className={styles.addForm}>
          <input
            className={styles.input}
            placeholder="Pathologie (ex: Cancer du sein)"
            value={newItem.label}
            onChange={(e) => setNewItem({ ...newItem, label: e.target.value })}
            autoFocus
          />
          <select
            className={styles.select}
            value={newItem.relation}
            onChange={(e) => setNewItem({ ...newItem, relation: e.target.value })}
          >
            <option value="">Lien de parenté...</option>
            {RELATIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <input
            className={styles.input}
            placeholder="Notes (optionnel)"
            value={newItem.notes}
            onChange={(e) => setNewItem({ ...newItem, notes: e.target.value })}
          />
          <div className={styles.addFormActions}>
            <button className={styles.confirmBtn} onClick={addItem}>
              <Check size={14} /> Ajouter
            </button>
            <button className={styles.cancelBtn} onClick={() => setAdding(false)}>
              Annuler
            </button>
          </div>
        </div>
      ) : (
        <button className={styles.addBtn} onClick={() => setAdding(true)}>
          <Plus size={14} /> Ajouter un antécédent familial
        </button>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════
// ÉDITEUR TRAITEMENTS EN COURS
// ═══════════════════════════════════════════

function TraitementsEditor({ items, onChange }) {
  const [adding, setAdding] = useState(false);
  const [newItem, setNewItem] = useState({
    name: '', dosage: '', frequency: '', startDate: '', prescriber: '', notes: '', active: true
  });

  const addItem = () => {
    if (!newItem.name.trim()) return;
    onChange([...items, { ...newItem, id: Date.now().toString() }]);
    setNewItem({ name: '', dosage: '', frequency: '', startDate: '', prescriber: '', notes: '', active: true });
    setAdding(false);
  };

  const removeItem = (index) => {
    onChange(items.filter((_, i) => i !== index));
  };

  const toggleActive = (index) => {
    onChange(items.map((item, i) => i === index ? { ...item, active: !item.active } : item));
  };

  return (
    <div className={styles.editorList}>
      {items.length === 0 && !adding && (
        <div className={styles.emptyHint}>Aucun traitement en cours</div>
      )}

      {items.map((item, i) => (
        <div key={item.id || i} className={`${styles.traitementItem} ${item.active === false ? styles.listItemInactive : ''}`}>
          <div className={styles.listItemMain}>
            <button
              className={`${styles.activeDot} ${item.active !== false ? styles.activeDotOn : ''}`}
              onClick={() => toggleActive(i)}
              title={item.active !== false ? 'En cours' : 'Arrêté'}
            />
            <span className={styles.traitementName}>{item.name}</span>
            <button className={styles.deleteBtn} onClick={() => removeItem(i)} title="Supprimer">
              <Trash2 size={12} />
            </button>
          </div>
          <div className={styles.traitementDetails}>
            {item.dosage && <span className={styles.traitementBadge}>{item.dosage}</span>}
            {item.frequency && <span className={styles.traitementBadge}>{item.frequency}</span>}
            {item.startDate && <span className={styles.traitementDate}>Depuis {formatDate(item.startDate)}</span>}
          </div>
          {item.prescriber && (
            <div className={styles.traitementPrescriber}>Prescrit par : {item.prescriber}</div>
          )}
          {item.notes && <div className={styles.listItemNotes}>{item.notes}</div>}
        </div>
      ))}

      {adding ? (
        <div className={styles.addForm}>
          <input
            className={styles.input}
            placeholder="Nom du médicament"
            value={newItem.name}
            onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
            autoFocus
          />
          <div className={styles.addFormRow}>
            <input
              className={styles.input}
              placeholder="Posologie (ex: 500mg)"
              value={newItem.dosage}
              onChange={(e) => setNewItem({ ...newItem, dosage: e.target.value })}
            />
            <input
              className={styles.input}
              placeholder="Fréquence (ex: 2x/jour)"
              value={newItem.frequency}
              onChange={(e) => setNewItem({ ...newItem, frequency: e.target.value })}
            />
          </div>
          <div className={styles.addFormRow}>
            <input
              className={styles.input}
              type="date"
              value={newItem.startDate}
              onChange={(e) => setNewItem({ ...newItem, startDate: e.target.value })}
            />
            <input
              className={styles.input}
              placeholder="Prescripteur"
              value={newItem.prescriber}
              onChange={(e) => setNewItem({ ...newItem, prescriber: e.target.value })}
            />
          </div>
          <input
            className={styles.input}
            placeholder="Notes (optionnel)"
            value={newItem.notes}
            onChange={(e) => setNewItem({ ...newItem, notes: e.target.value })}
          />
          <div className={styles.addFormActions}>
            <button className={styles.confirmBtn} onClick={addItem}>
              <Check size={14} /> Ajouter
            </button>
            <button className={styles.cancelBtn} onClick={() => setAdding(false)}>
              Annuler
            </button>
          </div>
        </div>
      ) : (
        <button className={styles.addBtn} onClick={() => setAdding(true)}>
          <Plus size={14} /> Ajouter un traitement
        </button>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════
// ÉDITEUR MÉDECIN TRAITANT
// ═══════════════════════════════════════════

function MedecinTraitantEditor({ data, onChange }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(data || { name: '', rpps: '', phone: '', email: '', address: '' });

  const save = () => {
    if (!form.name.trim()) {
      onChange(null);
    } else {
      onChange({ ...form });
    }
    setEditing(false);
  };

  const startEdit = () => {
    setForm(data || { name: '', rpps: '', phone: '', email: '', address: '' });
    setEditing(true);
  };

  if (editing) {
    return (
      <div className={styles.addForm}>
        <input
          className={styles.input}
          placeholder="Nom du médecin"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          autoFocus
        />
        <input
          className={styles.input}
          placeholder="N° RPPS (optionnel)"
          value={form.rpps}
          onChange={(e) => setForm({ ...form, rpps: e.target.value })}
        />
        <div className={styles.addFormRow}>
          <input
            className={styles.input}
            placeholder="Téléphone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
          <input
            className={styles.input}
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>
        <input
          className={styles.input}
          placeholder="Adresse"
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
        />
        <div className={styles.addFormActions}>
          <button className={styles.confirmBtn} onClick={save}>
            <Check size={14} /> Enregistrer
          </button>
          <button className={styles.cancelBtn} onClick={() => setEditing(false)}>
            Annuler
          </button>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className={styles.editorList}>
        <div className={styles.emptyHint}>Aucun médecin traitant renseigné</div>
        <button className={styles.addBtn} onClick={startEdit}>
          <Plus size={14} /> Ajouter le médecin traitant
        </button>
      </div>
    );
  }

  return (
    <div className={styles.medecinCard}>
      <div className={styles.medecinMain}>
        <Stethoscope size={16} />
        <span className={styles.medecinName}>{data.name}</span>
        <button className={styles.editSmallBtn} onClick={startEdit} title="Modifier">
          <Edit3 size={12} />
        </button>
      </div>
      {data.rpps && <div className={styles.medecinDetail}>RPPS : {data.rpps}</div>}
      {data.phone && <div className={styles.medecinDetail}>{data.phone}</div>}
      {data.email && <div className={styles.medecinDetail}>{data.email}</div>}
      {data.address && <div className={styles.medecinDetail}>{data.address}</div>}
    </div>
  );
}

// ═══════════════════════════════════════════
// UTILITAIRES
// ═══════════════════════════════════════════

function calculateAge(birthDate) {
  const birth = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch {
    return dateStr;
  }
}
