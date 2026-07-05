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
  Filler,
} from 'chart.js';
import annotation from 'chartjs-plugin-annotation';
import {
  calculateDynamicThreshold,
  getUnit,
  getAttackLabel,
  findCriticalPoints,
  findInflectionPoints,
  getConcavityRegions,
  getTangentLine,
} from '@/lib/simulation';
import styles from './MetricChart.module.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  annotation
);

const viewConfigs = {
  overview: {
    datasets: ['metric', 'firstDerivative'],
    title: 'Resumen — Métrica y 1ra Derivada',
  },
  acceleration: {
    datasets: ['secondDerivative'],
    title: 'Aceleración — 2da Derivada',
  },
  thresholds: {
    datasets: ['metric'],
    title: 'Umbrales — Detección Dinámica',
  },
  analysis: {
    datasets: ['metric', 'firstDerivative', 'secondDerivative', 'tangent'],
    title: 'Análisis Cálculo — Tangente, Puntos Críticos e Inflexión',
  },
  full: {
    datasets: ['metric', 'firstDerivative', 'secondDerivative'],
    title: 'Vista Completa',
  },
};

const colors = {
  metric: '#4a8fe7',
  firstDerivative: '#d49a3e',
  secondDerivative: '#3da67a',
};

export default function MetricChart({ dataPoints, view, activeAttack, attackStartTime }) {
  const config = viewConfigs[view];
  const chartRef = useRef(null);

  const [axisOverrides, setAxisOverrides] = useState({ metric: null, deriv: null });

  const autoRanges = useMemo(() => {
    if (!dataPoints.length) return null;

    const metricValues = dataPoints.map(p => p.metric);
    const metricMin = Math.min(...metricValues);
    const metricMax = Math.max(...metricValues);
    const metricPad = Math.max((metricMax - metricMin) * 0.2, 5);

    const firstDerivValues = dataPoints.map(p => p.firstDerivative);
    const secondDerivValues = dataPoints.map(p => p.secondDerivative);
    const allDerivValues = [...firstDerivValues, ...secondDerivValues];
    const derivMin = Math.min(...allDerivValues);
    const derivMax = Math.max(...allDerivValues);
    const derivPad = Math.max((derivMax - derivMin) * 0.2, 5);

    const dataRange = {
      metric: { min: Math.round(metricMin - metricPad), max: Math.round(metricMax + metricPad) },
      deriv: { min: Math.round(derivMin - derivPad), max: Math.round(derivMax + derivPad) },
    };

    const sliderBounds = {
      metric: {
        min: Math.round(dataRange.metric.min - (dataRange.metric.max - dataRange.metric.min) * 0.3),
        max: Math.round(dataRange.metric.max + (dataRange.metric.max - dataRange.metric.min) * 0.3),
      },
      deriv: {
        min: Math.round(dataRange.deriv.min - (dataRange.deriv.max - dataRange.deriv.min) * 0.3),
        max: Math.round(dataRange.deriv.max + (dataRange.deriv.max - dataRange.deriv.min) * 0.3),
      },
    };

    return { dataRange, sliderBounds };
  }, [dataPoints]);

  const handleSliderChange = (axis, kind, value) => {
    const v = parseFloat(value);
    setAxisOverrides(prev => {
      const current = prev[axis] || { min: autoRanges.dataRange[axis].min, max: autoRanges.dataRange[axis].max };
      const next = { ...current, [kind]: v };
      if (kind === 'min' && next.min >= next.max) next.min = next.max - 1;
      if (kind === 'max' && next.max <= next.min) next.max = next.min + 1;
      return { ...prev, [axis]: next };
    });
  };

  const resetAxis = (axis) => {
    setAxisOverrides(prev => ({ ...prev, [axis]: null }));
  };

  const isAxisOverridden = (axis) => axisOverrides[axis] !== null;

  const chartData = useMemo(() => {
    if (!dataPoints.length) return null;

    const unit = getUnit(activeAttack || 'ddos');

    const timeLabels = dataPoints.map((p) => `${p.time}s`);
    const isAnalysis = view === 'analysis';

    const datasets = [];

    if (config.datasets.includes('metric')) {
      datasets.push({
        label: `Métrica — ${unit}`,
        data: dataPoints.map((p) => p.metric),
        borderColor: colors.metric,
        backgroundColor: colors.metric + '15',
        tension: 0.3,
        pointRadius: dataPoints.length > 40 ? 1 : 2,
        pointHoverRadius: 4,
        borderWidth: 2,
        yAxisID: 'yMetric',
        fill: view === 'thresholds',
      });
    }

    if (config.datasets.includes('firstDerivative')) {
      datasets.push({
        label: `1ra Derivada (${unit}/s)`,
        data: dataPoints.map((p) => p.firstDerivative),
        borderColor: colors.firstDerivative,
        backgroundColor: colors.firstDerivative + '10',
        tension: 0.3,
        pointRadius: 0,
        pointHoverRadius: 4,
        borderWidth: 1.5,
        yAxisID: 'yDeriv',
        fill: false,
      });
    }

    if (config.datasets.includes('secondDerivative')) {
      datasets.push({
        label: `2da Derivada (${unit}/s²)`,
        data: dataPoints.map((p) => p.secondDerivative),
        borderColor: colors.secondDerivative,
        backgroundColor: colors.secondDerivative + '10',
        tension: 0.3,
        pointRadius: 0,
        pointHoverRadius: 4,
        borderWidth: 1.5,
        yAxisID: 'yDeriv',
        fill: false,
      });
    }

    if (isAnalysis && dataPoints.length >= 2) {
      const tangent = getTangentLine(dataPoints.length - 1, dataPoints);
      if (tangent) {
        const tangentData = dataPoints.map((p) => tangent.slope * p.time + tangent.intercept);
        datasets.push({
          label: `Tangente en t=${tangent.time}s (m=${tangent.slope.toFixed(1)})`,
          data: tangentData,
          borderColor: '#7a6ad8',
          borderWidth: 1,
          borderDash: [6, 4],
          pointRadius: 0,
          pointHoverRadius: 0,
          yAxisID: 'yDeriv',
          fill: false,
        });
      }
    }

    return { labels: timeLabels, datasets };
  }, [dataPoints, config, activeAttack, view]);

  const options = useMemo(() => {
    const isAnalysis = view === 'analysis';

    const metricRange = axisOverrides.metric
      ? axisOverrides.metric
      : (autoRanges ? { min: autoRanges.dataRange.metric.min, max: autoRanges.dataRange.metric.max } : null);
    const derivRange = axisOverrides.deriv
      ? axisOverrides.deriv
      : (autoRanges ? { min: autoRanges.dataRange.deriv.min, max: autoRanges.dataRange.deriv.max } : null);

    const yMetricConfig = {
      type: 'linear',
      position: 'left',
      title: {
        display: true,
        text: 'Métrica',
        color: colors.metric,
        font: { family: 'Inter', size: 11, weight: 500 },
      },
      ticks: {
        color: colors.metric,
        font: { family: 'JetBrains Mono', size: 10 },
      },
      grid: { color: 'rgba(34, 40, 51, 0.6)', lineWidth: 0.5 },
      min: metricRange?.min,
      max: metricRange?.max,
    };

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
        yMetric: yMetricConfig,
        yDeriv: {
          type: 'linear',
          position: 'right',
      title: {
        display: true,
        text: 'Derivadas',
        color: '#8891a0',
        font: { family: 'Inter', size: 11, weight: 500 },
      },
      ticks: {
        color: '#8891a0',
        font: { family: 'JetBrains Mono', size: 10 },
      },
      grid: { drawOnChartArea: false },
      min: derivRange?.min,
      max: derivRange?.max,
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
          text: config.title,
          color: '#d4d8e0',
          font: { family: 'Inter', size: 13, weight: 600 },
          padding: { bottom: 14 },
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
          callbacks: {
            afterBody: function (context) {
              const idx = context[0]?.dataIndex;
              if (idx !== undefined && idx >= 2) {
                const point = dataPoints[idx];
                if (point) {
                  return [
                    `f'(t) = ${point.firstDerivative > 0 ? '+' : ''}${point.firstDerivative.toFixed(2)}`,
                    `f''(t) = ${point.secondDerivative > 0 ? '+' : ''}${point.secondDerivative.toFixed(2)}`,
                    `Concavidad: ${point.secondDerivative >= 0 ? 'Arriba (convexa)' : 'Abajo (cóncava)'}`,
                  ];
                }
              }
              return [];
            },
          },
        },
        {
          id: 'annotation',
          annotations: buildAnnotations({
            dataPoints,
            view,
            activeAttack,
            attackStartTime,
            isAnalysis,
          }),
        },
      ],
    };
  }, [dataPoints, config, view, activeAttack, attackStartTime, axisOverrides, autoRanges]);

  if (!chartData || !autoRanges) {
    return (
      <div className={styles.chartContainer}>
        <div className={styles.placeholder}>
          Inicia la simulación para ver los gráficos
        </div>
      </div>
    );
  }

  return (
    <div className={styles.chartContainer}>
      <div className={styles.axisSliderPanel}>
        <div className={styles.axisSliderHeader}>
          <span className={styles.axisSliderLabel}>Ajuste de escala Y</span>
        </div>
        <div className={styles.axisSliderBody}>
          <div className={styles.axisSliderGroup}>
            <div className={styles.axisSliderGroupLabel}>
              <span className={styles.axisDot} style={{ backgroundColor: colors.metric }}></span>
              <span>Métrica (izq)</span>
              <button
                className={`${styles.axisSliderAutoBtn} ${isAxisOverridden('metric') ? styles.axisSliderAutoBtnActive : ''}`}
                onClick={() => resetAxis('metric')}
              >
                Auto
              </button>
            </div>
            <div className={styles.axisSliderRow}>
              <span className={styles.axisSliderKind}>Min</span>
              <input
                type="range"
                className={styles.axisSlider}
                min={autoRanges.sliderBounds.metric.min}
                max={autoRanges.sliderBounds.metric.max - 1}
                value={axisOverrides.metric?.min ?? autoRanges.dataRange.metric.min}
                onChange={(e) => handleSliderChange('metric', 'min', e.target.value)}
                style={{ accentColor: colors.metric }}
              />
              <span className={styles.axisSliderValue}>{axisOverrides.metric?.min ?? autoRanges.dataRange.metric.min}</span>
            </div>
            <div className={styles.axisSliderRow}>
              <span className={styles.axisSliderKind}>Max</span>
              <input
                type="range"
                className={styles.axisSlider}
                min={autoRanges.sliderBounds.metric.min + 1}
                max={autoRanges.sliderBounds.metric.max}
                value={axisOverrides.metric?.max ?? autoRanges.dataRange.metric.max}
                onChange={(e) => handleSliderChange('metric', 'max', e.target.value)}
                style={{ accentColor: colors.metric }}
              />
              <span className={styles.axisSliderValue}>{axisOverrides.metric?.max ?? autoRanges.dataRange.metric.max}</span>
            </div>
          </div>

          <div className={styles.axisSliderGroup}>
            <div className={styles.axisSliderGroupLabel}>
              <span className={styles.axisDot} style={{ backgroundColor: '#8891a0' }}></span>
              <span>Derivadas (der)</span>
              <button
                className={`${styles.axisSliderAutoBtn} ${isAxisOverridden('deriv') ? styles.axisSliderAutoBtnActive : ''}`}
                onClick={() => resetAxis('deriv')}
              >
                Auto
              </button>
            </div>
            <div className={styles.axisSliderRow}>
              <span className={styles.axisSliderKind}>Min</span>
              <input
                type="range"
                className={styles.axisSlider}
                min={autoRanges.sliderBounds.deriv.min}
                max={autoRanges.sliderBounds.deriv.max - 1}
                value={axisOverrides.deriv?.min ?? autoRanges.dataRange.deriv.min}
                onChange={(e) => handleSliderChange('deriv', 'min', e.target.value)}
                style={{ accentColor: '#8891a0' }}
              />
              <span className={styles.axisSliderValue}>{axisOverrides.deriv?.min ?? autoRanges.dataRange.deriv.min}</span>
            </div>
            <div className={styles.axisSliderRow}>
              <span className={styles.axisSliderKind}>Max</span>
              <input
                type="range"
                className={styles.axisSlider}
                min={autoRanges.sliderBounds.deriv.min + 1}
                max={autoRanges.sliderBounds.deriv.max}
                value={axisOverrides.deriv?.max ?? autoRanges.dataRange.deriv.max}
                onChange={(e) => handleSliderChange('deriv', 'max', e.target.value)}
                style={{ accentColor: '#8891a0' }}
              />
              <span className={styles.axisSliderValue}>{axisOverrides.deriv?.max ?? autoRanges.dataRange.deriv.max}</span>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.canvasWrapper}>
        <Line ref={chartRef} data={chartData} options={options} />
      </div>
    </div>
  );
}

function buildAnnotations({ dataPoints, view, activeAttack, attackStartTime, isAnalysis }) {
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

  if (view === 'thresholds' && dataPoints.length > 5) {
    const threshold = calculateDynamicThreshold(dataPoints, 'metric', 3);
    annotations.thresholdLine = {
      type: 'line',
      yMin: threshold,
      yMax: threshold,
      yAxisID: 'yMetric',
      borderColor: 'rgba(201, 74, 74, 0.5)',
      borderWidth: 1,
      borderDash: [6, 3],
      label: {
        display: true,
        content: `Umbral: ${threshold.toFixed(1)}`,
        color: '#c94a4a',
        position: 'end',
        font: { family: 'Inter', size: 10, weight: 600 },
        backgroundColor: 'rgba(201, 74, 74, 0.08)',
        padding: 4,
      },
    };
    annotations.dangerZone = {
      type: 'box',
      yMin: threshold,
      yMax: 'max',
      yAxisID: 'yMetric',
      backgroundColor: 'rgba(201, 74, 74, 0.03)',
      borderWidth: 0,
    };
  }

  if (isAnalysis && dataPoints.length >= 3) {
    const inflections = findInflectionPoints(dataPoints);
    inflections.forEach((pt, i) => {
      annotations[`inflection_${i}`] = {
        type: 'point',
        xValue: pt.time,
        yValue: pt.metric,
        yAxisID: 'yMetric',
        backgroundColor: 'rgba(122, 106, 216, 0.8)',
        borderColor: '#7a6ad8',
        borderWidth: 2,
        radius: 5,
        label: {
          display: true,
          content: `Inflexión t=${pt.time}s`,
          color: '#7a6ad8',
          position: 'top',
          font: { family: 'Inter', size: 9, weight: 600 },
          backgroundColor: 'rgba(122, 106, 216, 0.1)',
          padding: 3,
        },
      };
    });

    const criticals = findCriticalPoints(dataPoints);
    criticals.forEach((pt, i) => {
      const color = pt.type === 'maximo' ? '#c94a4a' : '#3da67a';
      annotations[`critical_${i}`] = {
        type: 'point',
        xValue: pt.time,
        yValue: pt.metric,
        yAxisID: 'yMetric',
        backgroundColor: color,
        borderWidth: 2,
        borderColor: color,
        radius: 5,
        label: {
          display: true,
          content: `${pt.type === 'maximo' ? 'Máx' : 'Mín'} t=${pt.time}s`,
          color,
          position: 'top',
          font: { family: 'Inter', size: 9, weight: 600 },
          backgroundColor: `${color}10`,
          padding: 3,
        },
      };
    });

    const concavityRegions = getConcavityRegions(dataPoints);
    concavityRegions.forEach((region, i) => {
      annotations[`concavity_${i}`] = {
        type: 'box',
        xMin: region.start,
        xMax: region.end,
        yMin: 'min',
        yMax: 'max',
        backgroundColor: region.type === 'convexa'
          ? 'rgba(61, 166, 122, 0.04)'
          : 'rgba(212, 154, 62, 0.04)',
        borderWidth: 0,
      };
    });
  }

  return annotations;
}
