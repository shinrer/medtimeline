/* ===========================================
   CALENDAR YEAR — Vue calendrier annuel

   Vue alternative à la timeline. Affiche les
   12 mois de l'année en grille, avec les jours
   contenant des événements marqués par des
   pastilles colorées.

   Navigation : flèches ← → pour changer d'année.
   Clic sur un jour = ouvrir la modal d'ajout.
   =========================================== */

import { useState, useMemo } from 'react';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  isSameMonth,
  isToday,
} from 'date-fns';
import { fr } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Plus, GanttChart } from 'lucide-react';
import { useApp } from '../../store/AppProvider';
import { getCategoryColor } from '../../constants/medicalCategories';
import AddEventModal from '../Events/AddEventModal';
import styles from './CalendarYear.module.css';

export default function CalendarYear() {
  const { currentPatient, events, setViewMode } = useApp();

  // Année affichée (commence à l'année courante)
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

  // Modale d'ajout d'événement
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);

  // Événements du patient courant
  const patientEvents = currentPatient
    ? (events[currentPatient.id] || [])
    : [];

  // Index des événements par date (yyyy-MM-dd → [events])
  const eventsByDate = useMemo(() => {
    const map = {};
    patientEvents.forEach((evt) => {
      if (!map[evt.date]) map[evt.date] = [];
      map[evt.date].push(evt);
    });
    return map;
  }, [patientEvents]);

  // Navigation entre années
  const goToPreviousYear = () => setCurrentYear((y) => y - 1);
  const goToNextYear = () => setCurrentYear((y) => y + 1);
  const goToCurrentYear = () => setCurrentYear(new Date().getFullYear());

  // Clic sur un jour
  const handleDayClick = (dateStr) => {
    setSelectedDate(dateStr);
    setShowAddModal(true);
  };

  // Génère les données d'un mois (grille de semaines)
  const getMonthData = (monthIndex) => {
    const date = new Date(currentYear, monthIndex, 1);
    const monthStart = startOfMonth(date);
    const monthEnd = endOfMonth(date);
    // La semaine commence le lundi (locale fr)
    const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

    const weeks = [];
    let day = calStart;

    while (day <= calEnd) {
      const week = [];
      for (let i = 0; i < 7; i++) {
        week.push(new Date(day));
        day = addDays(day, 1);
      }
      weeks.push(week);
    }

    return { monthStart, weeks };
  };

  // Les 12 mois
  const months = Array.from({ length: 12 }, (_, i) => getMonthData(i));

  // Noms des jours de la semaine (Lu, Ma, Me, ...)
  const dayNames = ['Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa', 'Di'];

  return (
    <div className={styles.container}>

      {/* === HEADER === */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <button
            className="btn-primary"
            onClick={() => {
              setSelectedDate(format(new Date(), 'yyyy-MM-dd'));
              setShowAddModal(true);
            }}
          >
            <Plus size={16} />
            Ajouter un événement
          </button>

          {/* Bascule vers la vue timeline */}
          <button
            className="btn-secondary"
            onClick={() => setViewMode('timeline')}
            title="Vue Timeline"
          >
            <GanttChart size={16} />
            Timeline
          </button>
        </div>

        <div className={styles.headerCenter}>
          <button
            className={styles.navBtn}
            onClick={goToPreviousYear}
            title="Année précédente"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            className={styles.yearLabel}
            onClick={goToCurrentYear}
            title="Revenir à l'année en cours"
          >
            {currentYear}
          </button>
          <button
            className={styles.navBtn}
            onClick={goToNextYear}
            title="Année suivante"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        <div className={styles.headerRight}>
          {/* Espace réservé pour équilibrer le layout */}
        </div>
      </div>

      {/* === GRILLE DES 12 MOIS === */}
      <div className={styles.grid}>
        {months.map(({ monthStart, weeks }, monthIndex) => (
          <div key={monthIndex} className={styles.month}>
            {/* Nom du mois */}
            <div className={styles.monthName}>
              {format(monthStart, 'MMMM', { locale: fr })}
            </div>

            {/* En-têtes des jours */}
            <div className={styles.dayHeaders}>
              {dayNames.map((name) => (
                <div key={name} className={styles.dayHeader}>
                  {name}
                </div>
              ))}
            </div>

            {/* Semaines */}
            {weeks.map((week, weekIndex) => (
              <div key={weekIndex} className={styles.week}>
                {week.map((day) => {
                  const dateStr = format(day, 'yyyy-MM-dd');
                  const inMonth = isSameMonth(day, monthStart);
                  const today = isToday(day);
                  const dayEvents = eventsByDate[dateStr] || [];
                  const hasEvents = dayEvents.length > 0;

                  return (
                    <div
                      key={dateStr}
                      className={`
                        ${styles.day}
                        ${!inMonth ? styles.dayOutside : ''}
                        ${today ? styles.dayToday : ''}
                        ${hasEvents ? styles.dayWithEvents : ''}
                      `}
                      onClick={() => inMonth && handleDayClick(dateStr)}
                      title={
                        hasEvents
                          ? dayEvents.map((e) => e.title).join(', ')
                          : ''
                      }
                    >
                      <span className={styles.dayNumber}>
                        {format(day, 'd')}
                      </span>

                      {/* Pastilles d'événements (max 3 visibles) */}
                      {hasEvents && (
                        <div className={styles.eventDots}>
                          {dayEvents.slice(0, 3).map((evt) => (
                            <span
                              key={evt.id}
                              className={styles.eventDot}
                              style={{
                                backgroundColor: getCategoryColor(evt.category),
                              }}
                            />
                          ))}
                          {dayEvents.length > 3 && (
                            <span className={styles.eventMore}>
                              +{dayEvents.length - 3}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* === MODALE D'AJOUT === */}
      {showAddModal && (
        <AddEventModal
          initialDate={selectedDate}
          onClose={() => setShowAddModal(false)}
        />
      )}
    </div>
  );
}
