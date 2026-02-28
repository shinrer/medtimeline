/* ===========================================
   CATEGORY SIDEBAR — Labels des groupes à gauche
   avec filtrage par groupe et sous-catégorie

   Chaque groupe est cliquable pour déplier ses
   sous-catégories. Les checkboxes permettent de
   filtrer les événements affichés sur la timeline.

   L'état expandedGroups est géré par le parent
   (Timeline) pour synchroniser la hauteur des
   rangées entre la sidebar et le track.

   Props :
   - activeFilters : Set<categoryId> | null
   - onToggleGroup(groupId)
   - onToggleCategory(categoryId)
   - onResetFilters()
   - expandedGroups : Set<groupId>
   - onToggleExpand(groupId)
   - rowHeights : number[] (hauteur de chaque rangée)
   =========================================== */

import { ChevronDown, ChevronRight, Filter, X } from 'lucide-react';
import { CATEGORY_GROUPS } from '../../constants/medicalCategories';
import { HEADER_HEIGHT } from '../../constants/timeline';
import CategoryIcon from '../Events/CategoryIcon';
import styles from './CategorySidebar.module.css';

export default function CategorySidebar({
  activeFilters,
  onToggleGroup,
  onToggleCategory,
  onResetFilters,
  expandedGroups,
  onToggleExpand,
  rowHeights,
}) {
  const isFiltering = activeFilters !== null;

  // Vérifier si un groupe est entièrement sélectionné
  const isGroupFullySelected = (group) => {
    if (!isFiltering) return true;
    return group.items.every(item => activeFilters.has(item.id));
  };

  // Vérifier si un groupe est partiellement sélectionné
  const isGroupPartiallySelected = (group) => {
    if (!isFiltering) return false;
    const selected = group.items.filter(item => activeFilters.has(item.id)).length;
    return selected > 0 && selected < group.items.length;
  };

  // Vérifier si une sous-catégorie est sélectionnée
  const isCategorySelected = (categoryId) => {
    if (!isFiltering) return true;
    return activeFilters.has(categoryId);
  };

  return (
    <div className={styles.sidebar}>
      {/* Header : icône filtre + bouton reset */}
      <div className={styles.spacer} style={{ height: HEADER_HEIGHT }}>
        <div className={styles.filterHeader}>
          <Filter size={13} className={styles.filterIcon} />
          <span className={styles.filterLabel}>Catégories</span>
          {isFiltering && (
            <button
              className={styles.resetBtn}
              onClick={onResetFilters}
              title="Réinitialiser les filtres"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Une rangée par groupe */}
      {CATEGORY_GROUPS.map((group, index) => {
        const isExpanded = expandedGroups.has(group.id);
        const fullSelected = isGroupFullySelected(group);
        const partialSelected = isGroupPartiallySelected(group);
        const hasMultipleItems = group.items.length > 1;
        const dimmed = isFiltering && !fullSelected && !partialSelected;

        return (
          <div
            key={group.id}
            className={styles.groupBlock}
            style={{ height: rowHeights[index] }}
          >
            {/* Ligne principale du groupe */}
            <div className={`${styles.row} ${dimmed ? styles.rowDimmed : ''}`}>
              {/* Chevron pour déplier (seulement si >1 item) */}
              {hasMultipleItems ? (
                <button
                  className={styles.expandBtn}
                  onClick={() => onToggleExpand(group.id)}
                >
                  {isExpanded
                    ? <ChevronDown size={12} />
                    : <ChevronRight size={12} />
                  }
                </button>
              ) : (
                <span className={styles.expandSpacer} />
              )}

              {/* Checkbox du groupe */}
              <button
                className={styles.checkBtn}
                onClick={() => onToggleGroup(group.id)}
                title={fullSelected ? 'Masquer ce groupe' : 'Afficher ce groupe'}
              >
                <span
                  className={`${styles.checkbox} ${fullSelected ? styles.checkboxChecked : ''} ${partialSelected ? styles.checkboxPartial : ''}`}
                  style={{
                    '--cb-color': group.color,
                  }}
                />
              </button>

              {/* Icône + label */}
              <CategoryIcon groupId={group.id} size={14} color={group.color} />
              <span className={styles.label}>{group.label}</span>
            </div>

            {/* Sous-catégories (dépliées) */}
            {isExpanded && hasMultipleItems && (
              <div className={styles.subItems}>
                {group.items.map(item => {
                  const selected = isCategorySelected(item.id);
                  return (
                    <div
                      key={item.id}
                      className={`${styles.subItem} ${!selected && isFiltering ? styles.subItemDimmed : ''}`}
                    >
                      <button
                        className={styles.checkBtn}
                        onClick={() => onToggleCategory(item.id)}
                        title={selected ? `Masquer ${item.label}` : `Afficher ${item.label}`}
                      >
                        <span
                          className={`${styles.checkbox} ${selected ? styles.checkboxChecked : ''}`}
                          style={{ '--cb-color': group.color }}
                        />
                      </button>
                      <span className={styles.subLabel}>{item.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
