'use client';

import { useMemo, useRef, useState } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import annotation from 'chartjs-plugin-annotation';
import { getAttackLabel } from '@/lib/simulation';
import styles from './SingleAxisChart.module.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  annotation
);

export default function SingleAxisChart({
  dataPoints,
  label,
  dataKey,
  color,
  activeAttack,
  attackStartTime,
  unit,
  geogebraFormula,
}) {
  const chartRef = useRef(null);
  const [maxOverride, setMaxOverride] = useState(null);
  const [minOverride, setMinOverride] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(geogebraFormula).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const autoRange = useMemo(() => {
    if (!dataPoints.length) return { min: 0, max: 100 };
    const values = dataPoints.map(p => p[dataKey]);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const pad = Math.max((max - min) * 0.2, 5);
    return { min: Math.round(min - pad), max: Math.round(max + pad) };
  }, [dataPoints, dataKey]);

  const effectiveMax = maxOverride !== null ? maxOverride : autoRange.max;
  const effectiveMin = minOverride !== null ? minOverride : autoRange.min;

  const chartData = useMemo(() => {
    if (!dataPoints.length) return null;
    return {
      labels: dataPoints.map(p => `${p.time}s`),
      datasets: [
        {
          label: `${label} (${unit})`,
          data: dataPoints.map(p => p[dataKey]),
          borderColor: color,
          backgroundColor: color + '15',
          tension: 0.3,
          pointRadius: dataPoints.length > 40 ? 1 : 2,
          pointHoverRadius: 4,
          borderWidth: 2,
          fill: false,
        },
      ],
    };
  }, [dataPoints, label, dataKey, color, unit]);

  const options = useMemo(() => {
    const annotations = {};

    if (activeAttack && attackStartTime !== null && dataPoints.length > 0) {
      annotations.attackLine = {
        type: 'line',
        xMin: attackStartTime,
        xMax: attackStartTime,
        borderColor: 'rgba(201, 74, 74, 0.7)',
        borderWidth: 1,
        borderDash: [4, 3],
        label: {
          display: true,
          content: `Ataque: ${getAttackLabel(activeAttack)}`,
          color: '#c94a4a',
          position: 'start',
          font: { family: 'Inter', size: 10, weight: 600 },
          backgroundColor: 'rgba(201, 74, 74, 0.08)',
          padding: 4,
        },
      };

      const lastTime = dataPoints[dataPoints.length - 1].time;
      annotations.attackRegion = {
        type: 'box',
        xMin: attackStartTime,
        xMax: lastTime,
        backgroundColor: 'rgba(201, 74, 74, 0.04)',
        borderWidth: 0,
      };
    }

    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 200 },
      interaction: {
        mode: 'index',
        intersect: false,
      },
      scales: {
        x: {
          title: {
            display: true,
            text: 'Tiempo (s)',
            color: '#5a6270',
            font: { family: 'Inter', size: 11, weight: 500 },
          },
          ticks: {
            color: '#5a6270',
            maxTicksLimit: 15,
            font: { family: 'JetBrains Mono', size: 10 },
          },
          grid: { color: 'rgba(34, 40, 51, 0.6)', lineWidth: 0.5 },
        },
        y: {
          type: 'linear',
          title: {
            display: true,
            text: label,
            color,
            font: { family: 'Inter', size: 11, weight: 500 },
          },
          ticks: {
            color,
            font: { family: 'JetBrains Mono', size: 10 },
          },
          grid: { color: 'rgba(34, 40, 51, 0.6)', lineWidth: 0.5 },
          min: effectiveMin,
          max: effectiveMax,
        },
      },
      plugins: [
        {
          id: 'legend',
          labels: {
            color: '#8891a0',
            font: { family: 'Inter', size: 11 },
            usePointStyle: true,
            pointStyle: 'rect',
            padding: 14,
          },
        },
        {
          id: 'title',
          display: true,
          text: label,
          color: '#d4d8e0',
          font: { family: 'Inter', size: 13, weight: 600 },
          padding: { bottom: 10 },
        },
        {
          id: 'tooltip',
          backgroundColor: 'rgba(11, 14, 20, 0.95)',
          titleFont: { family: 'Inter', size: 11, weight: 600 },
          bodyFont: { family: 'JetBrains Mono', size: 11 },
          borderColor: '#222833',
          borderWidth: 1,
          padding: 10,
          cornerRadius: 2,
        },
        {
          id: 'annotation',
          annotations,
        },
      ],
    };
  }, [dataPoints, label, color, effectiveMin, effectiveMax, activeAttack, attackStartTime]);

  if (!chartData) {
    return (
      <div className={styles.chartContainer}>
        <div className={styles.placeholder}>{label} — esperando datos</div>
      </div>
    );
  }

  return (
    <div className={styles.chartContainer}>
      <div className={styles.canvasWrapper}>
        <Line ref={chartRef} data={chartData} options={options} />
      </div>
      <div className={styles.axisControls}>
        <span className={styles.axisLabel} style={{ color }}>
          Eje Y: {effectiveMin} — {effectiveMax}
        </span>
        <button
          className={styles.btnMinus}
          onClick={() => {
            const curMax = maxOverride !== null ? maxOverride : autoRange.max;
            const curMin = minOverride !== null ? minOverride : autoRange.min;
            const newMax = curMax - 10;
            const newMin = curMin + 10;
            if (newMin + 2 < newMax) {
              setMaxOverride(newMax);
              setMinOverride(newMin);
            }
          }}
        >
          -20
        </button>
        <button
          className={styles.btnPlus}
          onClick={() => {
            const curMax = maxOverride !== null ? maxOverride : autoRange.max;
            const curMin = minOverride !== null ? minOverride : autoRange.min;
            setMaxOverride(curMax + 10);
            setMinOverride(curMin - 10);
          }}
        >
          +20
        </button>
        <button
          className={`${styles.btnAuto} ${(maxOverride !== null || minOverride !== null) ? styles.btnAutoActive : ''}`}
          onClick={() => { setMaxOverride(null); setMinOverride(null); }}
        >
          Auto
        </button>
      </div>
      {geogebraFormula && (
        <div className={styles.formulaRow}>
          <code className={styles.formulaText}>{geogebraFormula}</code>
          <button
            className={styles.copyBtn}
            onClick={handleCopy}
          >
            {copied ? '✓ Copiado' : '📋 Copiar'}
          </button>
        </div>
      )}
    </div>
  );
}
