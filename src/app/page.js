'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import TabBar from '@/components/TabBar';
import Controls from '@/components/Controls';
import SingleAxisChart from '@/components/SingleAxisChart';
import StatsCards from '@/components/StatsCards';
import DerivativeInfo from '@/components/DerivativeInfo';
import MathExplainer from '@/components/MathExplainer';
import AlertPanel from '@/components/AlertPanel';
import CalculusReport from '@/components/CalculusReport';
import { generateTrafficPoint, calculateFirstDerivative, calculateSecondDerivative, checkAlerts, intensityToFactor, getAttackLabel, getAttackDescription, getCountermeasure, getGeoGebraFormula } from '@/lib/simulation';
import styles from './page.module.css';
import ui from '@/styles/ui.module.css';

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('simulador');
  const [isRunning, setIsRunning] = useState(false);
  const [duration, setDuration] = useState(10);
  const [intensity, setIntensity] = useState('medium');
  const [selectedAttack, setSelectedAttack] = useState('ddos');
  const [dataPoints, setDataPoints] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [activeAttack, setActiveAttack] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  const [attackStartTime, setAttackStartTime] = useState(null);
  const [reportSnapshot, setReportSnapshot] = useState(null);

  const isRunningRef = useRef(isRunning);
  const durationRef = useRef(duration);
  const intensityRef = useRef(intensity);
  const selectedAttackRef = useRef(selectedAttack);
  const dataPointsRef = useRef([]);
  const elapsedTimeRef = useRef(0);
  const alertsRef = useRef([]);
  const lastAlertTimeRef = useRef(0);
  const activeAttackRef = useRef(activeAttack);
  const attackStartTimeRef = useRef(attackStartTime);

  useEffect(() => { isRunningRef.current = isRunning; }, [isRunning]);
  useEffect(() => { durationRef.current = duration; }, [duration]);
  useEffect(() => { intensityRef.current = intensity; }, [intensity]);
  useEffect(() => { selectedAttackRef.current = selectedAttack; }, [selectedAttack]);
  useEffect(() => { dataPointsRef.current = dataPoints; }, [dataPoints]);
  useEffect(() => { elapsedTimeRef.current = elapsedTime; }, [elapsedTime]);
  useEffect(() => { alertsRef.current = alerts; }, [alerts]);
  useEffect(() => { activeAttackRef.current = activeAttack; }, [activeAttack]);
  useEffect(() => { attackStartTimeRef.current = attackStartTime; }, [attackStartTime]);

  const triggerAttack = useCallback(() => {
    if (!isRunningRef.current) return;
    const attackType = selectedAttackRef.current;
    setActiveAttack(attackType);
    setAttackStartTime(elapsedTimeRef.current);
    setAlerts([]);
    alertsRef.current = [];
    lastAlertTimeRef.current = 0;
    setReportSnapshot(null);
  }, []);

  const tick = useCallback(() => {
    const time = elapsedTimeRef.current;
    const data = dataPointsRef.current;
    const currentAttack = activeAttackRef.current;
    const attackStart = attackStartTimeRef.current;
    const intensityFactor = intensityRef.current;

    const newMetric = generateTrafficPoint(
      'traffic',
      intensityToFactor(intensityFactor),
      time,
      currentAttack,
      attackStart
    );

    const prevMetric = data.length > 0 ? data[data.length - 1].metric : newMetric;
    const prevPrevMetric = data.length > 1 ? data[data.length - 2].metric : newMetric;

    const firstDeriv = calculateFirstDerivative(newMetric, prevMetric);
    const secondDeriv = calculateSecondDerivative(newMetric, prevMetric, prevPrevMetric);

    const newPoint = { time, metric: newMetric, firstDerivative: firstDeriv, secondDerivative: secondDeriv };
    const newDataPoints = [...data, newPoint].slice(-120);

    let shouldCheckAlerts = false;
    if (currentAttack && attackStart !== null) {
      const elapsedSinceAttack = time - attackStart;
      if (elapsedSinceAttack < durationRef.current) {
        shouldCheckAlerts = true;
      } else {
        setActiveAttack(null);
        setAttackStartTime(null);
        activeAttackRef.current = null;
        attackStartTimeRef.current = null;
      }
    }

    let newAlerts = [];
    if (shouldCheckAlerts && data.length >= 3 && time - lastAlertTimeRef.current >= 2) {
      newAlerts = checkAlerts(newDataPoints, newMetric, firstDeriv, secondDeriv);
      if (newAlerts.length > 0) {
        lastAlertTimeRef.current = time;
      }
    }

    dataPointsRef.current = newDataPoints;
    elapsedTimeRef.current = time + 1;

    setDataPoints(newDataPoints);
    setElapsedTime(time + 1);

    if (newAlerts.length > 0) {
      const newAlertsList = [...newAlerts, ...alertsRef.current].slice(0, 30);
      alertsRef.current = newAlertsList;
      setAlerts(newAlertsList);
    }
  }, []);

  useEffect(() => {
    if (!isRunning || isPaused) return;
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [isRunning, isPaused, tick]);

  const status = isPaused
    ? 'paused'
      : dataPoints.length > 0
        ? (activeAttack && activeAttack !== 'normal' || Math.abs(dataPoints[dataPoints.length - 1]?.firstDerivative || 0) > 25)
          ? 'anomaly'
          : 'normal'
        : 'inactive';

  const statusLabel = {
    anomaly: 'Anomalía detectada',
    normal: 'Normal',
    paused: 'En pausa',
    inactive: 'Inactivo',
  };

  const statusClass = {
    anomaly: styles.statusAnomaly,
    normal: styles.statusNormal,
    paused: styles.statusPaused,
    inactive: styles.statusInactive,
  };

  const attackTypes = [
    { value: 'normal', label: 'Normal (Baseline)', desc: 'Tráfico base sin anomalías' },
    { value: 'ddos', label: 'DDoS', desc: 'Inundación masiva de tráfico' },
    { value: 'portscan', label: 'Escaneo de Puertos', desc: 'Barrido secuencial de puertos' },
    { value: 'exfiltration', label: 'Exfiltración de Datos', desc: 'Fuga de datos saliente' },
  ];

  const isAttackActive = activeAttack !== null;
  const canTriggerAttack = isRunning && !isAttackActive;
  const countermeasure = activeAttack ? getCountermeasure(activeAttack) : null;

  const handleTriggerAnomaly = useCallback(() => {
    triggerAttack();
  }, [triggerAttack]);

  const handleToggleRunning = useCallback(() => {
    setIsRunning((prev) => {
      if (prev) {
        setIsPaused(false);
      }
      return !prev;
    });
  }, []);

  const handleGenerateReport = useCallback(() => {
    setReportSnapshot({ dataPoints: [...dataPoints], time: elapsedTime });
  }, [dataPoints, elapsedTime]);

  const handleClear = useCallback(() => {
    setIsRunning(false);
    setIsPaused(false);
    setDataPoints([]);
    setAlerts([]);
    setElapsedTime(0);
    setActiveAttack(null);
    setAttackStartTime(null);
    setReportSnapshot(null);
    dataPointsRef.current = [];
    alertsRef.current = [];
    elapsedTimeRef.current = 0;
    lastAlertTimeRef.current = 0;
    activeAttackRef.current = null;
    attackStartTimeRef.current = null;
  }, []);

  const renderHeader = () => (
    <div className={styles.header}>
      <h1 className={styles.title}>Detector de Anomalías de Tráfico de Red</h1>
      <p className={styles.subtitle}>
        Detección basada en derivadas primera y segunda en tiempo real
      </p>
      <span className={`${styles.statusBadge} ${statusClass[status]}`}>
        {statusLabel[status]}
      </span>
    </div>
  );

  const renderSimuladorTab = () => (
    <div className={styles.tabContent}>
      {renderHeader()}

      <Controls
        isRunning={isRunning}
        onToggleRunning={handleToggleRunning}
        isPaused={isPaused}
        setIsPaused={setIsPaused}
        onClear={handleClear}
      />

      <div className={`${styles.attackPanel} ${isAttackActive ? styles.attackPanelActive : ''}`}>
        <div className={styles.attackPanelHeader}>
          <div className={styles.attackPanelTitleGroup}>
            <span className={styles.attackPanelIcon}>{'</>'}</span>
            <h2 className={styles.attackPanelTitle}>Simulador de Anomalías</h2>
          </div>
          <div className={`${styles.attackPanelStatus} ${isAttackActive ? styles.attackStatusActive : isRunning ? styles.attackStatusReady : styles.attackStatusOffline}`}>
            <span className={styles.attackStatusDot} />
            <span>
              {isAttackActive
                ? `${getAttackLabel(activeAttack)} en curso`
                : isRunning
                  ? 'Listo para simular'
                  : 'Monitor detenido'}
            </span>
          </div>
        </div>

        <div className={styles.attackPanelBody}>
          <div className={ui.controlGroup}>
            <label>Tipo de ataque</label>
            <select
              value={selectedAttack}
              onChange={(e) => setSelectedAttack(e.target.value)}
              disabled={isAttackActive}
              style={{ opacity: isAttackActive ? 0.5 : 1, minWidth: 220 }}
            >
              {attackTypes.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label} — {a.desc}
                </option>
              ))}
            </select>
          </div>
          <div className={ui.controlGroup}>
            <label>Duración</label>
            <select value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
              <option value={5}>5 seg</option>
              <option value={10}>10 seg</option>
              <option value={15}>15 seg</option>
              <option value={20}>20 seg</option>
            </select>
          </div>
          <div className={ui.controlGroup}>
            <label>Intensidad</label>
            <select value={intensity} onChange={(e) => setIntensity(e.target.value)}>
              <option value="low">Baja (k=0.3)</option>
              <option value="medium">Media (k=0.6)</option>
              <option value="strong">Fuerte (k=1.0)</option>
            </select>
          </div>
          <div className={`${ui.controlGroup} ${styles.anomalyTriggerGroup}`}>
            <label>Acción</label>
            <button
              className={`${ui.btn} ${isAttackActive ? ui.btnDanger : ui.btnSuccess}`}
              onClick={handleTriggerAnomaly}
              disabled={!canTriggerAttack}
              style={{ opacity: canTriggerAttack ? 1 : 0.35 }}
            >
              {isAttackActive ? 'Ataque activo…' : 'Ejecutar Ataque'}
            </button>
          </div>
        </div>

        {isAttackActive && activeAttack && (
          <div className={styles.attackDescription}>
            <span className={styles.attackDescLabel}>Descripción:</span>
            <span className={styles.attackDescText}>{getAttackDescription(activeAttack)}</span>
          </div>
        )}

        {isAttackActive && attackStartTime !== null && (
          <div className={styles.attackProgressContainer}>
            <div
              className={styles.attackProgressBar}
              style={{
                width: `${Math.min(((elapsedTime - attackStartTime) / duration) * 100, 100)}%`,
              }}
            />
          </div>
        )}

        {isAttackActive && countermeasure && (
          <div className={styles.countermeasurePanel}>
            <h4>{countermeasure.title}</h4>
            <p className={styles.countermeasureMath}>{countermeasure.math}</p>
            <ul className={styles.countermeasureList}>
              {countermeasure.actions.map((action, i) => (
                <li key={i}>{action}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <StatsCards dataPoints={dataPoints} activeAttack={activeAttack} />

      {(() => {
        const formulas = getGeoGebraFormula(
          selectedAttack,
          intensityToFactor(intensity),
          activeAttack && attackStartTime !== null ? elapsedTime - attackStartTime : null,
          attackStartTime
        );
        return (
          <>
            <SingleAxisChart
              dataPoints={dataPoints}
              label="f(t) — Tasa Actual"
              dataKey="metric"
              color="#4a8fe7"
              activeAttack={activeAttack}
              attackStartTime={attackStartTime}
              unit="unidades"
              geogebraFormula={formulas.formula}
            />

            <SingleAxisChart
              dataPoints={dataPoints}
              label="f'(t) — 1ra Derivada"
              dataKey="firstDerivative"
              color="#d49a3e"
              activeAttack={activeAttack}
              attackStartTime={attackStartTime}
              unit="unidades/s"
              geogebraFormula={formulas.firstDerivative}
            />

            <SingleAxisChart
              dataPoints={dataPoints}
              label="f''(t) — 2da Derivada"
              dataKey="secondDerivative"
              color="#3da67a"
              activeAttack={activeAttack}
              attackStartTime={attackStartTime}
              unit="unidades/s²"
              geogebraFormula={formulas.secondDerivative}
            />
          </>
        );
      })()}

      <AlertPanel alerts={alerts} />
    </div>
  );

  const renderCalculoTab = () => (
    <div className={styles.tabContent}>
      {renderHeader()}

      <MathExplainer dataPoints={dataPoints} activeAttack={activeAttack} />

      <CalculusReport
        dataPoints={dataPoints}
        activeAttack={activeAttack}
        snapshot={reportSnapshot}
        onGenerate={handleGenerateReport}
        isRunning={isRunning}
      />

      <DerivativeInfo />
    </div>
  );

  return (
    <div className={styles.dashboard}>
      <TabBar activeTab={activeTab} onTabChange={setActiveTab} />
      {activeTab === 'simulador' ? renderSimuladorTab() : renderCalculoTab()}
    </div>
  );
}
