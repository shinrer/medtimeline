# Domaine Médical — MedTimeline

## Concept

MedTimeline est une "fresque temporelle" médicale : une frise chronologique interactive
qui permet à un praticien de visualiser l'ensemble du parcours de soins d'un patient.

## Données Patient

### Identité
- Prénom, Nom, Date de naissance
- NIR (numéro sécu) + clé
- Sexe (1=homme, 2=femme)
- Régime d'assurance (général, MSA, etc.)
- Caisse (code région, ex: 751=Paris)

### Dossier Médical (patientReducer.UPDATE_PATIENT_MEDICAL)
- **Allergies** : nom, sévérité (low/moderate/severe/life-threatening), type (medication/food/environment/other), notes
- **Antécédents personnels** : label, date, notes, active (bool)
- **Antécédents familiaux** : label, relation, notes
- **Traitements** : nom, dosage, fréquence, dateDebut, prescripteur, notes, actif
- **Médecin traitant** : nom, RPPS, téléphone, email, adresse
- **Notes libres** : texte libre

## Carte Vitale (Service Mock)

Actuellement simulé avec 3 cartes test :
1. Jean DUPONT (1985, régime général)
2. Marie MARTIN (1990, CMU complémentaire)
3. Pierre BERNARD (1975, MSA agricole)

### Matching Patient
1. Par NIR (100% fiable)
2. Par nom + date de naissance (fallback)

### Données extraites
- NIR + clé
- Identité (nom, prénom, sexe, naissance)
- Régime + caisse
- Droits : AMO, AMC, CMU-C, ACS, dateFinDroits

### Migration future
Remplacer le mock par une vraie lecture PC/SC (smartcard) — prévu pour version Electron/Tauri

## Système d'Alertes

### Types
1. **Événement en retard** : événement planifié dont la date est dépassée
2. **Droits expirants** : dateFinDroits de la Carte Vitale proche ou dépassée

### Seuils
- Warning événement : 30-90 jours de retard
- Critical événement : >90 jours de retard
- Warning droits : <90 jours avant expiration
- Critical droits : <30 jours ou expiré

## Constantes Vitales

### Extraction automatique
Le système scanne les formulaires HTML remplis et détecte automatiquement :
- Tension systolique/diastolique (mmHg)
- Température (°C)
- Poids (kg)
- Taille (cm)
- Pouls / Fréquence cardiaque (bpm)
- SpO2 / Saturation (%)
- Et toute valeur numérique avec label dans un formulaire

### Visualisation
- Graphiques temporels (recharts)
- Paires détectées automatiquement (systole/diastole → même graphique avec aire remplie)
- Graphiques individuels pour les autres mesures

## Catégories Médicales

33+ spécialités organisées en 7 groupes avec codes couleur :
- Chaque événement appartient à une catégorie
- La catégorie détermine la ligne sur la timeline
- Filtrage par catégorie/groupe possible
