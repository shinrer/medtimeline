/* ===========================================
   MAIN.JSX — Point d'entrée de l'application

   C'est le premier fichier exécuté. Il monte
   React dans la page HTML et enveloppe tout
   dans le AppProvider (notre "cerveau").
   =========================================== */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppProvider } from './store/AppProvider';
import AppShell from './components/Layout/AppShell';
import './styles/global.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppProvider>
      <AppShell />
    </AppProvider>
  </StrictMode>
);
