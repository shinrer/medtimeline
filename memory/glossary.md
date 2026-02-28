# Glossaire Complet — MedTimeline

## Acronymes & Termes Techniques

| Terme | Signification | Contexte |
|-------|---------------|----------|
| AMO | Assurance Maladie Obligatoire | Droits Carte Vitale |
| AMC | Assurance Maladie Complémentaire | Droits Carte Vitale |
| CMU-C | Couverture Maladie Universelle Complémentaire | Droits Carte Vitale |
| ACS | Aide Complémentaire Santé | Droits Carte Vitale |
| NIR | Numéro d'Inscription au Répertoire | Sécu sociale, 13 chiffres + clé 2 chiffres |
| RPPS | Répertoire Partagé des Professionnels de Santé | Identifiant médecin traitant |
| MSA | Mutualité Sociale Agricole | Régime d'assurance (code '02') |
| SpO2 | Saturation en oxygène | Constante vitale, unité % |
| bpm | Battements par minute | Pouls/fréquence cardiaque |
| mmHg | Millimètres de mercure | Tension artérielle |
| T0 | Date de référence | Point zéro pour appliquer un template |
| seriesId | Identifiant de série récurrente | Format: series-{uuid} |
| seriesOrder | Index dans la série | 0 = source, 1+ = généré |
| P0 | Priorité critique | Événement >3 mois en retard |

## Termes Internes App

| Terme | Signification |
|-------|---------------|
| Fresque | Nom du projet / de l'application |
| Timeline | Vue frise chronologique (vue principale) |
| Calendar | Vue calendrier annuel (alternative) |
| Dashboard | Écran d'accueil avec grille de patients |
| AppShell | Conteneur principal qui switch entre vues |
| TopBar | Barre de navigation fixe en haut |
| Track | Canvas virtuel 100 000px de la timeline |
| TODAY_OFFSET | 50 000px — position du jour actuel sur le track |
| zoomLevel | Pixels par jour (0.5 à 200, défaut 20) |
| EventCard | Carte visuelle d'un événement sur la timeline |
| CategorySidebar | Barre latérale gauche des catégories médicales |
| PatientSummaryPanel | Panneau droit avec dossier médical enrichi |
| VitalsPanel | Panneau de graphiques des constantes |
| FormViewer | Iframe qui rend un template HTML remplissable |
| FormTemplatePicker | Sélecteur de template formulaire |
| vitalsExtractor | Extracteur automatique de constantes depuis formulaires HTML |
| alertService | Service de calcul d'alertes (retards + droits) |
| carteVitaleService | Service mock de lecture Carte Vitale |
| offsetCalculation | Calcul de dates depuis offsets de templates |
| advanceDate | Calcul de date suivante pour récurrence |

## Statuts Événements

| Statut | Signification | Couleur |
|--------|---------------|---------|
| done | Événement réalisé | Vert (#16a34a) |
| planned (futur) | Planifié, pas encore en retard | Bleu (#3b82f6) |
| planned (retard <3 mois) | En retard modéré | Jaune (#f59e0b) |
| planned (retard >3 mois) | En retard critique | Rouge (#ef4444) |

## Sévérités Alertes

| Sévérité | Seuil événements | Seuil droits |
|----------|-------------------|--------------|
| warning | 30-90 jours de retard | <90 jours avant expiration |
| critical | >90 jours de retard | <30 jours ou expiré |

## Catégories Médicales (7 groupes)

| Groupe | Couleur | Exemples d'items |
|--------|---------|------------------|
| Administratif | #6b7280 (gris) | administratif |
| Biologie | #8b5cf6 (violet) | biologie |
| Consultation | #06b6d4 (cyan) | consultation |
| Imagerie médicale | #f97316 (orange) | radiologie, IRM, scanner |
| Prévention | #22c55e (vert) | vaccin, dépistage |
| Spécialités médicales | #3b82f6 (bleu) | cardiologie, dermatologie, neurologie… (30+) |
| Spécialités chirurgicales | #ef4444 (rouge) | chirurgie générale, orthopédie… (13+) |

## Types de Récurrence

| Type | Comportement |
|------|-------------|
| none | Événement unique |
| daily | Tous les N jours |
| weekly | Toutes les N semaines |
| monthly | Tous les N mois |
| yearly | Tous les N ans |

## Fin de Récurrence

| Type | Comportement |
|------|-------------|
| never | Jusqu'à MAX_HORIZON (24 mois) |
| endDate | Jusqu'à une date précise |
| endCount | Nombre max d'occurrences |

## Constantes : MAX

| Constante | Valeur |
|-----------|--------|
| MAX_SERIES_COUNT | 50 occurrences max par série |
| MAX_HORIZON_MONTHS | 24 mois de projection |
| TRACK_WIDTH | 100 000 px |
| TODAY_OFFSET | 50 000 px |
| ZOOM_DEFAULT | 20 px/jour |
| ZOOM_MIN | 0.5 px/jour |
| ZOOM_MAX | 200 px/jour |
| ROW_HEIGHT | 90 px |
| HEADER_HEIGHT | 60 px |
