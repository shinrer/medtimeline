/* ===========================================
   VITALS PANEL — Panneau latéral rétractable

   Affiche les courbes de progression des constantes
   numériques extraites des formulaires HTML.

   Fonctionnalités :
   - Détecte les paires liées (systolique/diastolique)
     et les fusionne sur un même graphique avec zone colorée
   - Un LineChart recharts par constante / paire
   - Panneau de ~380px, slide-in depuis la droite

   Props :
   - patientId  : id du patient courant
   - onClose()  : fermer le panneau
   =========================================== */

import { useState, useEffect, useMemo } from 'react';
import { X, TrendingUp, ChevronDown, ChevronRight } from 'lucide-react';
import {
  ComposedChart, LineChart, Line, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine
} from 'recharts';
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { getPatientVitals } from '../../store/vitalsStore';
import styles from './VitalsPanel.module.css';

// Couleurs pour les graphiques (palette accessible)
const CHART_COLORS = [
  '#3b82f6', '#ef4444', '#22c55e', '#f59e0b',
  '#8b5cf6', '#ec4899', '#06b6d4', '#f97316',
  '#14b8a6', '#6366f1',
];

// ─── Règles de fusion de paires ───
// Patterns pour détecter des constantes qui vont ensemble
const PAIR_RULES = [
  {
    id: 'tension',
    label: 'Tension artérielle',
    unit: 'mmHg',
    high: /systol|sys\b|ta.*sys|tension.*sys|pas\b/i,
    low: /diastol|dia\b|ta.*dia|tension.*dia|pad\b/i,
    highLabel: 'Systolique',
    lowLabel: 'Diastolique',
    highColor: '#ef4444',
    lowColor: '#3b82f6',
    areaColor: '#ef444420',
  },
];

export default function VitalsPanel({ patientId, onClose }) {
  const [allVitals, setAllVitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedKeys, setSelectedKeys] = useState(new Set());
  const [collapsedCharts, setCollapsedCharts] = useState(new Set());

  // Charger les constantes
  useEffect(() => {
    if (!patientId) return;
    setLoading(true);
    getPatientVitals(patientId).then(vitals => {
      setAllVitals(vitals);
      setLoading(false);
    }).catch(err => {
      console.error('Erreur chargement constantes:', err);
      setLoading(false);
    });
  }, [patientId]);

  // ─── Construire les items de graphique (simples + paires) ───
  const chartItems = useMemo(() => {
    // 1. Regrouper toutes les constantes par clé
    const byKey = new Map();
    allVitals.forEach(v => {
      if (!byKey.has(v.key)) {
        byKey.set(v.key, { key: v.key, label: v.label, unit: v.unit, data: [] });
      }
      byKey.get(v.key).data.push({
        date: v.date,
        value: v.value,
        dateLabel: format(parseISO(v.date), 'dd MMM yyyy', { locale: fr }),
      });
    });

    const items = [];
    const usedKeys = new Set();

    // 2. Détecter les paires
    const keys = Array.from(byKey.keys());
    for (const rule of PAIR_RULES) {
      const highKey = keys.find(k => rule.high.test(byKey.get(k).label));
      const lowKey = keys.find(k => rule.low.test(byKey.get(k).label));

      if (highKey && lowKey && highKey !== lowKey) {
        const highGroup = byKey.get(highKey);
        const lowGroup = byKey.get(lowKey);

        // Fusionner les données par date
        const dateMap = new Map();
        highGroup.data.forEach(d => {
          if (!dateMap.has(d.date)) {
            dateMap.set(d.date, { date: d.date, dateLabel: d.dateLabel });
          }
          dateMap.get(d.date).high = d.value;
        });
        lowGroup.data.forEach(d => {
          if (!dateMap.has(d.date)) {
            dateMap.set(d.date, {
              date: d.date,
              dateLabel: format(parseISO(d.date), 'dd MMM yyyy', { locale: fr }),
            });
          }
          dateMap.get(d.date).low = d.value;
        });

        // Trier par date et calculer l'écart
        const mergedData = Array.from(dateMap.values())
          .sort((a, b) => a.date.localeCompare(b.date))
          .map(d => ({
            ...d,
            // range = [low, high] pour la zone Area
            range: (d.low != null && d.high != null) ? [d.low, d.high] : null,
            spread: (d.low != null && d.high != null) ? d.high - d.low : null,
          }));

        items.push({
          type: 'pair',
          id: rule.id,
          label: rule.label,
          unit: rule.unit,
          highLabel: rule.highLabel,
          lowLabel: rule.lowLabel,
          highColor: rule.highColor,
          lowColor: rule.lowColor,
          areaColor: rule.areaColor,
          data: mergedData,
          highKey,
          lowKey,
        });

        usedKeys.add(highKey);
        usedKeys.add(lowKey);
      }
    }

    // 3. Ajouter les constantes simples (non appariées)
    byKey.forEach((group, key) => {
      if (usedKeys.has(key)) return;
      items.push({
        type: 'single',
        id: key,
        label: group.label,
        unit: group.unit,
        data: group.data,
      });
    });

    return items;
  }, [allVitals]);

  // Sélectionner toutes les clés par défaut quand les items changent
  useEffect(() => {
    if (chartItems.length > 0 && selectedKeys.size === 0) {
      setSelectedKeys(new Set(chartItems.map(i => i.id)));
    }
  }, [chartItems]);

  // Toggle
  const toggleKey = (key) => {
    setSelectedKeys(prev => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  };

  const toggleCollapse = (key) => {
    setCollapsedCharts(prev => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  };

  const toggleAll = () => {
    if (selectedKeys.size === chartItems.length) {
      setSelectedKeys(new Set());
    } else {
      setSelectedKeys(new Set(chartItems.map(i => i.id)));
    }
  };

  return (
    <div className={styles.panel}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerTitle}>
          <TrendingUp size={18} />
          <span>Constantes</span>
        </div>
        <button className={styles.closeBtn} onClick={onClose} title="Fermer">
          <X size={18} />
        </button>
      </div>

      {/* Contenu */}
      <div className={styles.content}>
        {loading ? (
          <div className={styles.empty}>Chargement...</div>
        ) : chartItems.length === 0 ? (
          <div className={styles.empty}>
            <TrendingUp size={32} className={styles.emptyIcon} />
            <p>Aucune constante enregistrée</p>
            <p className={styles.emptyHint}>
              Les constantes numériques sont extraites automatiquement
              quand vous sauvegardez un formulaire.
            </p>
          </div>
        ) : (
          <>
            {/* Sélecteur */}
            <div className={styles.selector}>
              <button className={styles.selectAllBtn} onClick={toggleAll}>
                {selectedKeys.size === chartItems.length ? 'Tout masquer' : 'Tout afficher'}
              </button>
              <div className={styles.chipList}>
                {chartItems.map((item, i) => (
                  <button
                    key={item.id}
                    className={`${styles.chip} ${selectedKeys.has(item.id) ? styles.chipActive : ''}`}
                    style={{
                      '--chip-color': item.type === 'pair' ? item.highColor : CHART_COLORS[i % CHART_COLORS.length],
                    }}
                    onClick={() => toggleKey(item.id)}
                  >
                    {item.type === 'pair' ? (
                      <>
                        <span className={styles.chipDotPair}>
                          <span style={{ backgroundColor: item.highColor }} />
                          <span style={{ backgroundColor: item.lowColor }} />
                        </span>
                        <span>{item.label}</span>
                      </>
                    ) : (
                      <>
                        <span className={styles.chipDot} />
                        <span>{item.label}</span>
                      </>
                    )}
                    <span className={styles.chipCount}>{item.data.length}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Graphiques */}
            <div className={styles.charts}>
              {chartItems
                .filter(item => selectedKeys.has(item.id))
                .map((item, i) => {
                  const isCollapsed = collapsedCharts.has(item.id);

                  if (item.type === 'pair') {
                    return (
                      <PairChart
                        key={item.id}
                        item={item}
                        isCollapsed={isCollapsed}
                        onToggle={() => toggleCollapse(item.id)}
                      />
                    );
                  }

                  return (
                    <SingleChart
                      key={item.id}
                      item={item}
                      color={CHART_COLORS[i % CHART_COLORS.length]}
                      isCollapsed={isCollapsed}
                      onToggle={() => toggleCollapse(item.id)}
                    />
                  );
                })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════
// GRAPHIQUE SIMPLE (une seule constante)
// ═══════════════════════════════════════════
function SingleChart({ item, color, isCollapsed, onToggle }) {
  const values = item.data.map(d => d.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  const lastVal = item.data[item.data.length - 1]?.value;

  return (
    <div className={styles.chartCard}>
      <button className={styles.chartHeader} onClick={onToggle}>
        {isCollapsed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
        <span className={styles.chartDot} style={{ backgroundColor: color }} />
        <span className={styles.chartLabel}>{item.label}</span>
        {item.unit && <span className={styles.chartUnit}>({item.unit})</span>}
        <span className={styles.chartLastValue}>{lastVal}</span>
      </button>

      {!isCollapsed && (
        <div className={styles.chartBody}>
          {item.data.length === 1 ? (
            <div className={styles.singleValue}>
              <span className={styles.singleValueNum} style={{ color }}>
                {item.data[0].value}
              </span>
              <span className={styles.singleValueUnit}>{item.unit}</span>
              <span className={styles.singleValueDate}>{item.data[0].dateLabel}</span>
            </div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={140}>
                <LineChart data={item.data} margin={{ top: 8, right: 12, bottom: 4, left: -10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.5} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: 'var(--color-text-tertiary)' }}
                    tickFormatter={d => { try { return format(parseISO(d), 'dd/MM', { locale: fr }); } catch { return d; } }}
                  />
                  <YAxis
                    domain={[Math.floor(min - (max - min) * 0.1), Math.ceil(max + (max - min) * 0.1)]}
                    tick={{ fontSize: 10, fill: 'var(--color-text-tertiary)' }}
                    width={40}
                  />
                  <Tooltip content={<SimpleTooltip unit={item.unit} />} />
                  <ReferenceLine y={avg} stroke="var(--color-text-tertiary)" strokeDasharray="4 4" opacity={0.4} />
                  <Line
                    type="monotone" dataKey="value" stroke={color} strokeWidth={2}
                    dot={{ r: 4, fill: color, stroke: '#fff', strokeWidth: 2 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
              <div className={styles.chartStats}>
                <span>Min: {min}</span>
                <span>Moy: {avg.toFixed(1)}</span>
                <span>Max: {max}</span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════
// GRAPHIQUE PAIRE (ex: tension systolique/diastolique)
// Zone colorée entre les deux courbes
// ═══════════════════════════════════════════
function PairChart({ item, isCollapsed, onToggle }) {
  const lastData = item.data[item.data.length - 1];
  const lastHigh = lastData?.high;
  const lastLow = lastData?.low;
  const lastSpread = lastData?.spread;

  // Calculer le domaine Y global
  const allValues = item.data.flatMap(d => [d.high, d.low].filter(v => v != null));
  const minVal = Math.min(...allValues);
  const maxVal = Math.max(...allValues);
  const padding = (maxVal - minVal) * 0.15;

  // Moyennes
  const highValues = item.data.filter(d => d.high != null).map(d => d.high);
  const lowValues = item.data.filter(d => d.low != null).map(d => d.low);
  const avgHigh = highValues.length ? highValues.reduce((a, b) => a + b, 0) / highValues.length : 0;
  const avgLow = lowValues.length ? lowValues.reduce((a, b) => a + b, 0) / lowValues.length : 0;
  const avgSpread = avgHigh - avgLow;

  return (
    <div className={styles.chartCard}>
      <button className={styles.chartHeader} onClick={onToggle}>
        {isCollapsed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
        <span className={styles.chartDotPairInline}>
          <span style={{ backgroundColor: item.highColor }} />
          <span style={{ backgroundColor: item.lowColor }} />
        </span>
        <span className={styles.chartLabel}>{item.label}</span>
        {item.unit && <span className={styles.chartUnit}>({item.unit})</span>}
        <span className={styles.chartLastValuePair}>
          <span style={{ color: item.highColor }}>{lastHigh ?? '—'}</span>
          <span className={styles.pairSlash}>/</span>
          <span style={{ color: item.lowColor }}>{lastLow ?? '—'}</span>
        </span>
      </button>

      {!isCollapsed && (
        <div className={styles.chartBody}>
          {item.data.length === 1 ? (
            <div className={styles.pairSingleValue}>
              <div className={styles.pairValueRow}>
                <span className={styles.pairLabel}>{item.highLabel}</span>
                <span className={styles.pairNum} style={{ color: item.highColor }}>
                  {lastHigh ?? '—'}
                </span>
              </div>
              <div className={styles.pairValueRow}>
                <span className={styles.pairLabel}>{item.lowLabel}</span>
                <span className={styles.pairNum} style={{ color: item.lowColor }}>
                  {lastLow ?? '—'}
                </span>
              </div>
              {lastSpread != null && (
                <div className={styles.pairSpreadBadge}>
                  Écart : {lastSpread} {item.unit}
                </div>
              )}
            </div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={170}>
                <ComposedChart data={item.data} margin={{ top: 8, right: 12, bottom: 4, left: -10 }}>
                  <defs>
                    <linearGradient id={`gradient-${item.id}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={item.highColor} stopOpacity={0.15} />
                      <stop offset="100%" stopColor={item.lowColor} stopOpacity={0.08} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.5} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: 'var(--color-text-tertiary)' }}
                    tickFormatter={d => { try { return format(parseISO(d), 'dd/MM', { locale: fr }); } catch { return d; } }}
                  />
                  <YAxis
                    domain={[Math.floor(minVal - padding), Math.ceil(maxVal + padding)]}
                    tick={{ fontSize: 10, fill: 'var(--color-text-tertiary)' }}
                    width={40}
                  />
                  <Tooltip content={<PairTooltip item={item} />} />

                  {/* Zone colorée entre systolique et diastolique */}
                  <Area
                    type="monotone"
                    dataKey="range"
                    fill={`url(#gradient-${item.id})`}
                    stroke="none"
                    isAnimationActive={false}
                  />

                  {/* Courbe haute (systolique) */}
                  <Line
                    type="monotone" dataKey="high" stroke={item.highColor} strokeWidth={2}
                    dot={{ r: 4, fill: item.highColor, stroke: '#fff', strokeWidth: 2 }}
                    activeDot={{ r: 6 }}
                    name={item.highLabel}
                    connectNulls
                  />
                  {/* Courbe basse (diastolique) */}
                  <Line
                    type="monotone" dataKey="low" stroke={item.lowColor} strokeWidth={2}
                    dot={{ r: 4, fill: item.lowColor, stroke: '#fff', strokeWidth: 2 }}
                    activeDot={{ r: 6 }}
                    name={item.lowLabel}
                    connectNulls
                  />
                </ComposedChart>
              </ResponsiveContainer>

              {/* Stats */}
              <div className={styles.pairStats}>
                <div className={styles.pairStatRow}>
                  <span className={styles.pairStatDot} style={{ backgroundColor: item.highColor }} />
                  <span className={styles.pairStatLabel}>{item.highLabel}</span>
                  <span>Moy: {avgHigh.toFixed(0)}</span>
                </div>
                <div className={styles.pairStatRow}>
                  <span className={styles.pairStatDot} style={{ backgroundColor: item.lowColor }} />
                  <span className={styles.pairStatLabel}>{item.lowLabel}</span>
                  <span>Moy: {avgLow.toFixed(0)}</span>
                </div>
                <div className={styles.pairStatSpread}>
                  Écart moyen : {avgSpread.toFixed(0)} {item.unit}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Tooltips ───

function SimpleTooltip({ active, payload, unit }) {
  if (!active || !payload || !payload.length) return null;
  const data = payload[0].payload;
  return (
    <div className={styles.tooltip}>
      <span className={styles.tooltipDate}>{data.dateLabel}</span>
      <span className={styles.tooltipValue}>{data.value} {unit || ''}</span>
    </div>
  );
}

function PairTooltip({ active, payload, item }) {
  if (!active || !payload || !payload.length) return null;
  const data = payload[0]?.payload;
  if (!data) return null;
  return (
    <div className={styles.tooltip}>
      <span className={styles.tooltipDate}>{data.dateLabel}</span>
      {data.high != null && (
        <span className={styles.tooltipValue} style={{ color: item.highColor }}>
          {item.highLabel} : {data.high} {item.unit}
        </span>
      )}
      {data.low != null && (
        <span className={styles.tooltipValue} style={{ color: item.lowColor }}>
          {item.lowLabel} : {data.low} {item.unit}
        </span>
      )}
      {data.spread != null && (
        <span className={styles.tooltipSpread}>
          Écart : {data.spread} {item.unit}
        </span>
      )}
    </div>
  );
}
