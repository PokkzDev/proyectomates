'use client';

import { useMemo } from 'react';
import styles from './StatsCards.module.css';

export default function StatsCards({ dataPoints, activeAttack }) {
  const latest = dataPoints.length > 0 ? dataPoints[dataPoints.length - 1] : null;
  const previous = dataPoints.length > 1 ? dataPoints[dataPoints.length - 2] : null;

  const metric = latest?.metric?.toFixed(1) || '—';
  const firstDeriv = latest?.firstDerivative?.toFixed(2) || '—';
  const secondDeriv = latest?.secondDerivative?.toFixed(2) || '—';

  const status = latest
    ? Math.abs(latest.firstDerivative) > 25 || Math.abs(latest.secondDerivative) > 40
      ? 'ANOMALÍA'
      : 'NORMAL'
    : 'INACTIVO';

  const statusColor = status === 'ANOMALÍA' ? '#ef4444' : status === 'NORMAL' ? '#10b981' : '#64748b';
  const isAnomaly = status === 'ANOMALÍA';

  const metricTrend = useMemo(() => {
    if (!latest || !previous) return 'stable';
    const diff = latest.metric - previous.metric;
    if (diff > 2) return 'up';
    if (diff < -2) return 'down';
    return 'stable';
  }, [latest, previous]);

  const derivTrend = useMemo(() => {
    if (!latest || !previous) return 'stable';
    const diff = latest.firstDerivative - previous.firstDerivative;
    if (diff > 1) return 'up';
    if (diff < -1) return 'down';
    return 'stable';
  }, [latest, previous]);

  const trendIcon = (trend) => {
    if (trend === 'up') return '↑';
    if (trend === 'down') return '↓';
    return '→';
  };

  const trendClass = (trend) => {
    if (trend === 'up') return `${styles.statTrend} ${styles.statTrendUp}`;
    if (trend === 'down') return `${styles.statTrend} ${styles.statTrendDown}`;
    return `${styles.statTrend} ${styles.statTrendStable}`;
  };

  const cards = [
    {
      label: 'Tasa Actual',
      value: metric,
      trend: metricTrend,
      subtitle: 'Valor de la métrica de red en este instante',
      color: '#3b82f6',
      accentVar: '#3b82f6',
    },
    {
      label: "f'(t) — 1ra Derivada",
      value: firstDeriv,
      trend: derivTrend,
      subtitle: 'Velocidad de cambio de la métrica (Δy/Δt)',
      color: '#f59e0b',
      accentVar: '#f59e0b',
    },
    {
      label: "f''(t) — 2da Derivada",
      value: secondDeriv,
      trend: null,
      subtitle: 'Aceleración — ¿el cambio se acelera o frena?',
      color: '#10b981',
      accentVar: '#10b981',
    },
    {
      label: 'Estado del Sistema',
      value: status,
      trend: null,
      subtitle: activeAttack
        ? `Ataque ${activeAttack.toUpperCase()} detectado`
        : status === 'NORMAL' ? 'Sin anomalías detectadas' : '',
      color: statusColor,
      accentVar: statusColor,
    },
  ];

  return (
    <div className={styles.statsCards}>
      {cards.map((card) => (
        <div
          key={card.label}
          className={`${styles.statCard} ${card.label === 'Estado del Sistema' && isAnomaly ? styles.statCardGlow : ''}`}
          style={{ '--card-accent': card.accentVar }}
        >
          <span className={styles.statLabel}>{card.label}</span>
          <span className={styles.statValue} style={{ color: card.color }}>
            {card.value}
            {card.trend && (
              <span className={trendClass(card.trend)}>{trendIcon(card.trend)}</span>
            )}
          </span>
          {card.subtitle && <span className={styles.statSubtitle}>{card.subtitle}</span>}
        </div>
      ))}
    </div>
  );
}
