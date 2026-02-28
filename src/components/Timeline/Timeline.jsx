/* ===========================================
   TIMELINE — Composant principal de la timeline

   Structure :
   - Header (date + bouton ajouter)
   - Body = Sidebar catégories + Zone scrollable
     - Sidebar : labels des groupes (fixe à gauche)
     - Track : rangées horizontales + marqueurs + events

   Chaque groupe de catégories = une rangée.
   Les événements sont positionnés dans la rangée
   correspondant à leur groupe.
   =========================================== */

import { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Plus, Layers, TrendingUp } from 'lucide-react';
import { useApp } from '../../store/AppProvider';
import { useTimeline } from '../../hooks/useTimeline';
import { CATEGORY_GROUPS, getCategoryById } from '../../constants/medicalCategories';
import { TRACK_WIDTH, ROW_HEIGHT, HEADER_HEIGHT } from '../../constants/timeline';
import TimelineTrack from './TimelineTrack';
import TodayMarker from './TodayMarker';
import CategorySidebar from './CategorySidebar';
import EventCard from '../Events/EventCard';
import AddEventModal from '../Events/AddEventModal';
import ApplyTemplateModal from '../Templates/ApplyTemplateModal';
import VitalsPanel from '../Vitals/VitalsPanel';
import PatientSummaryPanel from '../PatientSummary/PatientSummaryPanel';
import styles from './Timeline.module.css';

// Map groupId → index de rangée (calculé une seule fois)
const GROUP_ROW_INDEX = {};
CATEGORY_GROUPS.forEach((group, index) => {
  GROUP_ROW_INDEX[group.id] = index;
});

// Constantes pour le calcul des hauteurs dynamiques des rangées
// Quand un groupe est déplié dans la sidebar, sa rangée s'agrandit
const SUB_ITEM_HEIGHT = 26;    // hauteur d'une sous-catégorie dans la sidebar
const SUB_ITEMS_PADDING = 6;   // padding bottom du conteneur sous-catégories

export default function Timeline() {
  const { currentPatient, events, eventDispatch, showPatientPanel, setShowPatientPanel } = useApp();

  const {
    zoomLevel,
    scrollRef,
    dateToPosition,
    positionToDate,
    getCenterDate,
    scrollToToday,
    zoomIn,
    zoomOut,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
  } = useTimeline();

  // Ref de la sidebar pour synchroniser le scroll vertical
  const sidebarRef = useRef(null);

  // Date affichée dans le header (mois + année au centre)
  const [centerDate, setCenterDate] = useState(new Date());

  // Modal d'ajout / édition d'événement
  const [showAddModal, setShowAddModal] = useState(false);
  // Date pré-remplie quand on ouvre via clic droit
  const [initialDate, setInitialDate] = useState(null);
  // Événement en cours d'édition (null = mode ajout)
  const [editingEvent, setEditingEvent] = useState(null);

  // Modal d'application de modèle
  const [showTemplateModal, setShowTemplateModal] = useState(false);

  // Panneau latéral des constantes
  const [showVitalsPanel, setShowVitalsPanel] = useState(false);

  // ── Filtrage par catégories ──
  // null = tout visible, Set<categoryId> = seuls ces ids sont visibles
  const [activeFilters, setActiveFilters] = useState(null);

  // Groupes dépliés dans la sidebar (Set<groupId>)
  const [expandedGroups, setExpandedGroups] = useState(new Set());

  const handleToggleExpand = useCallback((groupId) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      next.has(groupId) ? next.delete(groupId) : next.add(groupId);
      return next;
    });
  }, []);

  // Hauteurs dynamiques des rangées (dépend des groupes dépliés)
  const rowHeights = useMemo(() => {
    return CATEGORY_GROUPS.map(group => {
      const isExpanded = expandedGroups.has(group.id) && group.items.length > 1;
      if (isExpanded) {
        return ROW_HEIGHT + group.items.length * SUB_ITEM_HEIGHT + SUB_ITEMS_PADDING;
      }
      return ROW_HEIGHT;
    });
  }, [expandedGroups]);

  // Positions Y cumulées de chaque rangée
  const rowTops = useMemo(() => {
    const tops = [];
    let cumulative = HEADER_HEIGHT;
    for (const h of rowHeights) {
      tops.push(cumulative);
      cumulative += h;
    }
    return tops;
  }, [rowHeights]);

  // Hauteur totale dynamique
  const totalHeight = useMemo(() => {
    return HEADER_HEIGHT + rowHeights.reduce((sum, h) => sum + h, 0);
  }, [rowHeights]);

  // Construire un Set de tous les categoryIds pour un groupe
  const getGroupCategoryIds = useCallback((groupId) => {
    const group = CATEGORY_GROUPS.find(g => g.id === groupId);
    return group ? group.items.map(item => item.id) : [];
  }, []);

  // Tous les categoryIds existants
  const allCategoryIds = useMemo(() => {
    const ids = new Set();
    CATEGORY_GROUPS.forEach(g => g.items.forEach(item => ids.add(item.id)));
    return ids;
  }, []);

  // Toggle un groupe entier
  const handleToggleGroup = useCallback((groupId) => {
    const groupIds = getGroupCategoryIds(groupId);

    setActiveFilters(prev => {
      if (prev === null) {
        // Aucun filtre → on masque ce groupe (= tout sauf ce groupe)
        const next = new Set(allCategoryIds);
        groupIds.forEach(id => next.delete(id));
        return next.size === 0 ? null : next;
      }

      const allSelected = groupIds.every(id => prev.has(id));
      const next = new Set(prev);

      if (allSelected) {
        // Tout le groupe est visible → le masquer
        groupIds.forEach(id => next.delete(id));
      } else {
        // Le groupe n'est pas entièrement visible → l'afficher
        groupIds.forEach(id => next.add(id));
      }

      // Si tout est re-sélectionné → revenir à null (pas de filtre)
      if (next.size >= allCategoryIds.size) return null;
      if (next.size === 0) return null; // ne pas tout masquer
      return next;
    });
  }, [getGroupCategoryIds, allCategoryIds]);

  // Toggle une sous-catégorie individuelle
  const handleToggleCategory = useCallback((categoryId) => {
    setActiveFilters(prev => {
      if (prev === null) {
        // Aucun filtre → on masque juste cette catégorie
        const next = new Set(allCategoryIds);
        next.delete(categoryId);
        return next.size === 0 ? null : next;
      }

      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }

      if (next.size >= allCategoryIds.size) return null;
      if (next.size === 0) return null;
      return next;
    });
  }, [allCategoryIds]);

  // Réinitialiser les filtres
  const handleResetFilters = useCallback(() => {
    setActiveFilters(null);
  }, []);

  // ── Drag & drop des cartes ──
  // Ref pour les données internes du drag (pas de re-render)
  const dragRef = useRef(null);
  // State pour le rendu visuel pendant le drag
  const [dragVisual, setDragVisual] = useState(null); // { eventId, currentLeft }

  // Refs stables pour accéder aux fonctions dans les listeners document
  const positionToDateRef = useRef(positionToDate);
  positionToDateRef.current = positionToDate;
  const eventDispatchRef = useRef(eventDispatch);
  eventDispatchRef.current = eventDispatch;
  const currentPatientRef = useRef(currentPatient);
  currentPatientRef.current = currentPatient;

  // Démarrage du drag quand on mousedown sur une carte
  const handleCardDragStart = useCallback((event, mouseEvent) => {
    const container = scrollRef.current;
    if (!container) return;

    mouseEvent.preventDefault(); // Empêcher la sélection de texte

    dragRef.current = {
      event,
      startClientX: mouseEvent.clientX,
      startScrollLeft: container.scrollLeft,
      originalLeft: dateToPosition(event.date),
      lastLeft: dateToPosition(event.date),
      hasMoved: false,
    };
  }, [dateToPosition, scrollRef]);

  // Listeners document-level pour mousemove et mouseup (attachés une seule fois)
  useEffect(() => {
    const onMouseMove = (e) => {
      const d = dragRef.current;
      if (!d) return;

      const container = scrollRef.current;
      if (!container) return;

      const dx = e.clientX - d.startClientX;

      // Seuil de 5px pour distinguer clic de drag
      if (!d.hasMoved && Math.abs(dx) < 5) return;

      d.hasMoved = true;

      // Compenser le scroll qui a pu changer pendant le drag
      const scrollDx = container.scrollLeft - d.startScrollLeft;
      d.lastLeft = d.originalLeft + dx + scrollDx;

      // Mettre à jour le rendu (re-render la carte à la nouvelle position)
      setDragVisual({ eventId: d.event.id, currentLeft: d.lastLeft });
    };

    const onMouseUp = () => {
      const d = dragRef.current;
      if (!d) return;

      if (d.hasMoved) {
        // C'était un drag → mettre à jour la date de l'événement
        const newDate = positionToDateRef.current(d.lastLeft);
        const patient = currentPatientRef.current;
        if (patient) {
          eventDispatchRef.current({
            type: 'UPDATE_EVENT',
            payload: {
              patientId: patient.id,
              eventId: d.event.id,
              changes: { date: newDate },
            },
          });
        }
      } else {
        // C'était un clic → ouvrir la modal d'édition
        setEditingEvent(d.event);
        setInitialDate(null);
        setShowAddModal(true);
      }

      dragRef.current = null;
      setDragVisual(null);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);

    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
  }, []); // Vide : attaché une seule fois, utilise des refs pour les valeurs actuelles

  // Centrer sur "Aujourd'hui" au premier affichage
  useEffect(() => {
    scrollToToday();
  }, [scrollToToday]);

  // Synchroniser le scroll vertical de la sidebar avec le track
  const handleScroll = () => {
    setCenterDate(getCenterDate());

    // Sync scroll vertical sidebar ↔ track
    const container = scrollRef.current;
    const sidebar = sidebarRef.current;
    if (container && sidebar) {
      sidebar.scrollTop = container.scrollTop;
    }
  };

  // Position du marqueur "Aujourd'hui"
  const todayPos = dateToPosition(format(new Date(), 'yyyy-MM-dd'));

  // Clic droit sur le track → ouvrir la modal avec la date sous le curseur
  const handleContextMenu = (e) => {
    e.preventDefault();

    const container = scrollRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const clickXInTrack = (e.clientX - rect.left) + container.scrollLeft;

    const dateAtCursor = positionToDate(clickXInTrack);
    setInitialDate(dateAtCursor);
    setShowAddModal(true);
  };

  // Événements du patient courant
  const patientEvents = currentPatient
    ? (events[currentPatient.id] || [])
    : [];

  // Calculer la position verticale (top) de chaque événement
  // selon le groupe de sa catégorie + filtrage actif + hauteurs dynamiques
  const eventsWithPosition = useMemo(() => {
    return patientEvents
      .filter(event => {
        // Si pas de filtre, tout est visible
        if (activeFilters === null) return true;
        // Filtrer selon la catégorie de l'événement
        return activeFilters.has(event.category);
      })
      .map(event => {
        const catInfo = getCategoryById(event.category);
        const groupId = catInfo ? catInfo.groupId : null;
        const rowIndex = groupId !== null ? (GROUP_ROW_INDEX[groupId] ?? -1) : -1;

        // Position Y = position cumulative de la rangée + centrage dans la partie ROW_HEIGHT
        // (les cartes restent centrées dans la portion "base" de la rangée, pas l'extension)
        const top = rowIndex >= 0
          ? rowTops[rowIndex] + (ROW_HEIGHT - 40) / 2
          : HEADER_HEIGHT + 10; // fallback si catégorie inconnue

        return { ...event, _top: top };
      });
  }, [patientEvents, activeFilters, rowTops]);

  return (
    <div className={styles.container}>

      {/* === HEADER : date courante + boutons === */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <button
            className="btn-primary"
            data-no-drag
            onClick={() => { setInitialDate(null); setEditingEvent(null); setShowAddModal(true); }}
          >
            <Plus size={16} />
            Ajouter un événement
          </button>
          <button
            className="btn-secondary"
            data-no-drag
            onClick={() => setShowTemplateModal(true)}
          >
            <Layers size={16} />
            Modèles
          </button>
        </div>

        {/* Date au centre */}
        <div className={styles.headerCenter}>
          <span className={styles.currentDate}>
            {format(centerDate, 'MMMM yyyy', { locale: fr })}
          </span>
        </div>

        {/* Boutons à droite */}
        <div className={styles.headerRight}>
          <button
            className={`btn-secondary ${showVitalsPanel ? styles.vitalsActive : ''}`}
            data-no-drag
            onClick={() => setShowVitalsPanel(prev => !prev)}
          >
            <TrendingUp size={16} />
            Constantes
          </button>
        </div>
      </div>

      {/* === BODY : sidebar + zone scrollable === */}
      <div className={styles.body}>

        {/* Sidebar catégories (fixe à gauche) */}
        <div ref={sidebarRef} className={styles.sidebarWrapper}>
          <CategorySidebar
            activeFilters={activeFilters}
            onToggleGroup={handleToggleGroup}
            onToggleCategory={handleToggleCategory}
            onResetFilters={handleResetFilters}
            expandedGroups={expandedGroups}
            onToggleExpand={handleToggleExpand}
            rowHeights={rowHeights}
          />
        </div>

        {/* Zone scrollable : track + events */}
        <div
          ref={scrollRef}
          className={styles.scrollContainer}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onScroll={handleScroll}
          onContextMenu={handleContextMenu}
        >
          {/* Le track : très large, contient tout */}
          <div
            className={styles.track}
            style={{
              width: TRACK_WIDTH,
              height: totalHeight,
            }}
          >
            {/* Marqueurs de mois et années */}
            <TimelineTrack
              zoomLevel={zoomLevel}
              dateToPosition={dateToPosition}
            />

            {/* Lignes de séparation des rangées (positions dynamiques) */}
            {CATEGORY_GROUPS.map((group, index) => (
              <div
                key={group.id}
                className={styles.rowLine}
                style={{
                  top: rowTops[index] + rowHeights[index],
                }}
              />
            ))}

            {/* Ligne rouge "Aujourd'hui" */}
            <TodayMarker position={todayPos} />

            {/* Cartes d'événements du patient */}
            {eventsWithPosition.map(event => (
              <EventCard
                key={event.id}
                event={event}
                left={
                  dragVisual && dragVisual.eventId === event.id
                    ? dragVisual.currentLeft
                    : dateToPosition(event.date)
                }
                top={event._top}
                isDragging={dragVisual && dragVisual.eventId === event.id}
                onDragStart={handleCardDragStart}
                onValidate={(evt) => {
                  if (evt.seriesId) {
                    // Événement récurrent → valider + décaler les suivants
                    eventDispatch({
                      type: 'VALIDATE_RECURRENCE',
                      payload: {
                        patientId: currentPatient.id,
                        eventId: evt.id,
                      },
                    });
                  } else {
                    // Événement simple → juste passer en "done"
                    eventDispatch({
                      type: 'UPDATE_EVENT',
                      payload: {
                        patientId: currentPatient.id,
                        eventId: evt.id,
                        changes: { status: 'done' },
                      },
                    });
                  }
                }}
              />
            ))}

          </div>
        </div>

        {/* Panneau latéral Fiche Patient */}
        {showPatientPanel && currentPatient && (
          <PatientSummaryPanel
            patientId={currentPatient.id}
            patient={currentPatient}
            onClose={() => setShowPatientPanel(false)}
          />
        )}

        {/* Panneau latéral Constantes */}
        {showVitalsPanel && currentPatient && (
          <VitalsPanel
            patientId={currentPatient.id}
            onClose={() => setShowVitalsPanel(false)}
          />
        )}
      </div>

      {/* Modal d'ajout / édition d'événement */}
      {showAddModal && (
        <AddEventModal
          initialDate={initialDate}
          editingEvent={editingEvent}
          onClose={() => {
            setShowAddModal(false);
            setInitialDate(null);
            setEditingEvent(null);
          }}
        />
      )}

      {/* Modal d'application de modèle */}
      {showTemplateModal && (
        <ApplyTemplateModal
          onClose={() => setShowTemplateModal(false)}
        />
      )}
    </div>
  );
}
