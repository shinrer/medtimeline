/* ===========================================
   CATEGORY ICON — Icône par groupe de catégorie

   Utilise les icônes lucide-react, bien lisibles
   même à petite taille (16px).

   Usage :
     <CategoryIcon groupId="specialites" size={20} color="#3b82f6" />
   =========================================== */

import {
  Stethoscope,
  Scissors,
  FlaskConical,
  MessageCircle,
  FileText,
  ScanLine,
  ShieldCheck,
} from 'lucide-react';

// ── Mapping groupId → icône lucide ──
const ICON_MAP = {
  administratif:   FileText,       // Administratif
  biologie:        FlaskConical,   // Biologie
  consultation:    MessageCircle,  // Consultation
  imagerie:        ScanLine,       // Imagerie médicale
  prevention:      ShieldCheck,    // Prévention (vaccin, dépistage)
  specialites:     Stethoscope,    // Spécialités médicales
  chirurgie:       Scissors,       // Spécialités chirurgicales
};

export default function CategoryIcon({ groupId, size = 16, color = 'currentColor' }) {
  const Icon = ICON_MAP[groupId];
  if (!Icon) return null;
  return <Icon size={size} color={color} strokeWidth={2.5} />;
}
