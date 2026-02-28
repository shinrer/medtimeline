/* ===========================================
   USE TIMELINE — Logique de navigation

   Ce hook gère :
   - Le niveau de zoom (px/jour)
   - Le scroll horizontal (drag-to-scroll)
   - La conversion date ↔ position en pixels
   - L'affichage de la date courante au centre

   Pourquoi un hook séparé ?
   → Parce que cette logique est complexe et
     n'a rien à voir avec l'affichage. En la
     séparant, on peut la tester et la modifier
     sans toucher aux composants visuels.
   =========================================== */

import { useState, useRef, useCallback, useEffect } from 'react';
import { format, differenceInDays, addDays } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  TODAY_OFFSET,
  ZOOM_DEFAULT,
  ZOOM_MIN,
  ZOOM_MAX,
  ZOOM_FACTOR,
} from '../constants/timeline';

export function useTimeline() {
  // --- État ---
  const [zoomLevel, setZoomLevel] = useState(ZOOM_DEFAULT);

  // On garde aussi le zoom dans un ref pour que le listener
  // wheel puisse y accéder sans être recréé à chaque changement.
  // C'est LA solution au problème du trackpad : le listener
  // reste le même (stable), donc il ne se "débranche" jamais.
  const zoomRef = useRef(zoomLevel);
  zoomRef.current = zoomLevel; // toujours synchronisé

  // Référence vers l'élément scrollable (le conteneur)
  const scrollRef = useRef(null);

  // Pour le drag-to-scroll
  const isDragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0, scrollLeft: 0, scrollTop: 0 });

  // --- Conversion date → position en pixels ---
  const dateToPosition = useCallback((dateStr) => {
    const today = new Date();
    const target = new Date(dateStr);
    const daysDiff = differenceInDays(target, today);
    return TODAY_OFFSET + (daysDiff * zoomLevel);
  }, [zoomLevel]);

  // --- Conversion position → date ---
  const positionToDate = useCallback((positionPx) => {
    const daysDiff = (positionPx - TODAY_OFFSET) / zoomLevel;
    const date = addDays(new Date(), Math.round(daysDiff));
    return format(date, 'yyyy-MM-dd');
  }, [zoomLevel]);

  // --- Date affichée au centre de l'écran ---
  const getCenterDate = useCallback(() => {
    const container = scrollRef.current;
    if (!container) return new Date();

    const centerX = container.scrollLeft + container.clientWidth / 2;
    const daysDiff = (centerX - TODAY_OFFSET) / zoomLevel;
    return addDays(new Date(), Math.round(daysDiff));
  }, [zoomLevel]);

  // --- Centrer la vue sur "Aujourd'hui" ---
  const scrollToToday = useCallback(() => {
    const container = scrollRef.current;
    if (!container) return;

    container.scrollLeft = TODAY_OFFSET - container.clientWidth / 2;
  }, []);

  // --- Zoom avec deux doigts sur trackpad, ancré sur le curseur ---
  // Scroll up (deltaY < 0) = zoom in, scroll down (deltaY > 0) = zoom out.
  // Le zoom se fait autour de la DATE sous le curseur (pas autour du pixel 0).
  // Approche : on identifie la date sous le curseur, on zoome, puis on
  // repositionne scrollLeft pour que cette même date reste sous le curseur.
  const handleWheel = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();

    const container = scrollRef.current;
    if (!container) return;

    const currentZoom = zoomRef.current;
    const delta = e.deltaY;
    if (Math.abs(delta) < 0.5) return;

    // 1. Position du curseur dans le conteneur et dans le track
    const rect = container.getBoundingClientRect();
    const mouseXInContainer = e.clientX - rect.left;
    const mouseXInTrack = mouseXInContainer + container.scrollLeft;

    // 2. Quelle "date" (en jours depuis aujourd'hui) est sous le curseur ?
    const daysUnderCursor = (mouseXInTrack - TODAY_OFFSET) / currentZoom;

    // 3. Calculer le nouveau zoom
    const sensitivity = 0.002;
    const zoomAmount = Math.min(Math.abs(delta) * sensitivity, 0.12);
    const factor = delta < 0 ? (1 + zoomAmount) : (1 / (1 + zoomAmount));
    const newZoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, currentZoom * factor));

    // 4. Où cette date se retrouve après le changement de zoom ?
    const newMouseXInTrack = TODAY_OFFSET + daysUnderCursor * newZoom;

    // 5. Repositionner pour que cette date reste exactement sous le curseur
    container.scrollLeft = newMouseXInTrack - mouseXInContainer;

    setZoomLevel(newZoom);
  }, []);

  // --- Brancher le wheel listener une seule fois ---
  // Comme handleWheel ne change jamais, ce useEffect ne tourne qu'au montage
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      container.removeEventListener('wheel', handleWheel);
    };
  }, [handleWheel]);

  // --- Zoom avec boutons +/- --- DÉSACTIVÉ
  const zoomIn = useCallback(() => {}, []);
  const zoomOut = useCallback(() => {}, []);

  // --- Drag-to-scroll (clic maintenu + glisser = défilement horizontal) ---
  const handleMouseDown = useCallback((e) => {
    if (e.button !== 0) return;
    if (e.target.closest('button, input, select, textarea, [data-no-drag]')) return;

    const container = scrollRef.current;
    if (!container) return;

    isDragging.current = true;
    dragStart.current = {
      x: e.clientX,
      y: e.clientY,
      scrollLeft: container.scrollLeft,
      scrollTop: container.scrollTop,
    };

    container.style.cursor = 'grabbing';
    container.style.userSelect = 'none';
  }, []);

  const handleMouseMove = useCallback((e) => {
    if (!isDragging.current) return;

    const container = scrollRef.current;
    if (!container) return;

    // Défilement horizontal + vertical
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    container.scrollLeft = dragStart.current.scrollLeft - dx;
    container.scrollTop = dragStart.current.scrollTop - dy;
  }, []);

  const handleMouseUp = useCallback(() => {
    isDragging.current = false;

    const container = scrollRef.current;
    if (container) {
      container.style.cursor = 'grab';
      container.style.userSelect = '';
    }
  }, []);

  return {
    // État
    zoomLevel,
    scrollRef,

    // Conversions
    dateToPosition,
    positionToDate,
    getCenterDate,

    // Navigation
    scrollToToday,
    zoomIn,
    zoomOut,

    // Handlers
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
  };
}
