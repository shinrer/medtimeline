/* ===========================================
   CONSTANTES TIMELINE

   Toutes les valeurs "magiques" de la timeline
   sont ici. Si tu veux ajuster le zoom, la
   taille du track, etc. — c'est ici.
   =========================================== */

// Largeur totale du track en pixels
// C'est comme un très long ruban horizontal
export const TRACK_WIDTH = 100_000;

// Position du "Aujourd'hui" = milieu du track
export const TODAY_OFFSET = TRACK_WIDTH / 2; // 50 000 px

// Plage temporelle couverte (en années avant/après aujourd'hui)
export const RANGE_YEARS = 25;

// Zoom : combien de pixels représentent 1 jour
export const ZOOM_DEFAULT = 20;   // px/jour par défaut
export const ZOOM_MIN = 0.5;      // dézoomé au max
export const ZOOM_MAX = 200;      // zoomé au max
export const ZOOM_FACTOR = 1.2;   // facteur multiplicatif pour +/-

// Hauteur de chaque rangée de catégorie (en px)
export const ROW_HEIGHT = 90;

// Hauteur de l'en-tête (marqueurs de dates)
export const HEADER_HEIGHT = 60;
