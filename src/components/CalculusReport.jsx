'use client';

import { useMemo, useState } from 'react';
import {
  findCriticalPoints,
  findInflectionPoints,
  getConcavityRegions,
  getGrowthIntervals,
  calculateLimit,
  autoClassifyAttack,
  getAttackLabel,
} from '@/lib/simulation';
import ui from '@/styles/ui.module.css';
import styles from './CalculusReport.module.css';

export default function CalculusReport({ dataPoints, activeAttack, snapshot, onGenerate, isRunning }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const reportData = snapshot ? snapshot.dataPoints : dataPoints;

  const report = useMemo(() => {
    if (reportData.length < 3) return null;

    const criticals = findCriticalPoints(reportData);
    const inflections = findInflectionPoints(reportData);
    const concavityRegions = getConcavityRegions(reportData);
    const growthIntervals = getGrowthIntervals(reportData);
    const latestPoint = reportData[reportData.length - 1];
    const limitAtLatest = calculateLimit(reportData, latestPoint.time);
    const classification = autoClassifyAttack(reportData);
    const isSnapshot = !!snapshot;

    return {
      criticals,
      inflections,
      concavityRegions,
      growthIntervals,
      limitAtLatest,
      classification,
      latestPoint,
      totalPoints: reportData.length,
      timeRange: `${reportData[0].time}s — ${latestPoint.time}s`,
      isSnapshot,
    };
  }, [reportData, snapshot]);

  if (!report || report.totalPoints < 3) {
    return (
      <div className={styles.calculusReport}>
        <div className={styles.header} onClick={() => setIsExpanded(true)}>
          <h3>Informe de Cálculo Diferencial</h3>
          <span className={`${styles.status} ${styles.statusNormal}`}>Sin datos suficientes</span>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.calculusReport}>
      <div className={styles.header} onClick={() => setIsExpanded(!isExpanded)}>
        <h3>Informe de Cálculo Diferencial</h3>
        <div className={styles.actions}>
          {!report.isSnapshot && (
            <button
              className={`${ui.btn} ${ui.btnActive}`}
              onClick={(e) => {
                e.stopPropagation();
                onGenerate();
              }}
              disabled={!isRunning && report.totalPoints < 5}
            >
              Generar Informe
            </button>
          )}
          {report.isSnapshot && (
            <span className={styles.snapshotBadge}>
              Informe capturado a los {snapshot.time}s
            </span>
          )}
          <span className={`${styles.status} ${activeAttack ? styles.statusActive : styles.statusNormal}`}>
            {report.totalPoints} puntos analizados
          </span>
          <span className={`${styles.toggle} ${!isExpanded ? styles.collapsed : ''}`}>▼</span>
        </div>
      </div>

      {isExpanded && (
        <div className={styles.content}>
          <div className={styles.reportSection}>
            <h4>Clasificación de Anomalía</h4>
            <div className={styles.classification}>
              <span className={styles.classLabel}>Tipo detectado:</span>
              <span className={`${styles.classValue} ${report.classification !== 'indeterminado' ? styles.classValueClassified : ''}`}>
                {getAttackLabel(report.classification)}
              </span>
              {activeAttack && activeAttack !== report.classification && (
                <span className={styles.classNote}>
                  Nota: Ataque simulado = {getAttackLabel(activeAttack)} — la clasificación automática analiza la forma de la derivada
                </span>
              )}
            </div>
          </div>

          <div className={styles.reportSection}>
            <h4>Resumen de Datos</h4>
            <table className={styles.reportTable}>
              <tbody>
                <tr>
                  <td>Puntos analizados</td>
                  <td className={styles.mono}>{report.totalPoints}</td>
                </tr>
                <tr>
                  <td>Rango temporal</td>
                  <td className={styles.mono}>{report.timeRange}</td>
                </tr>
                <tr>
                  <td>Métrica actual f(t)</td>
                  <td className={styles.mono}>{report.latestPoint.metric.toFixed(2)}</td>
                </tr>
                <tr>
                  <td>1ra Derivada f&apos;(t)</td>
                  <td className={styles.mono}>{report.latestPoint.firstDerivative.toFixed(2)}</td>
                </tr>
                <tr>
                  <td>2da Derivada f&apos;&apos;(t)</td>
                  <td className={styles.mono}>{report.latestPoint.secondDerivative.toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className={styles.reportSection}>
            <h4>Puntos Críticos (f&apos;(t) = 0)</h4>
            {report.criticals.length > 0 ? (
              <table className={styles.reportTable}>
                <thead>
                  <tr>
                    <td>Tiempo</td>
                    <td>Tipo</td>
                    <td>Métrica</td>
                    <td>Interpretación</td>
                  </tr>
                </thead>
                <tbody>
                  {report.criticals.map((pt, i) => (
                    <tr key={i}>
                      <td className={styles.mono}>{pt.time}s</td>
                      <td>
                        <span className={`${styles.reportBadge} ${pt.type === 'maximo' ? styles.badgeRed : styles.badgeGreen}`}>
                          {pt.type === 'maximo' ? 'Máximo Local' : 'Mínimo Local'}
                        </span>
                      </td>
                      <td className={styles.mono}>{pt.metric.toFixed(1)}</td>
                      <td>{pt.type === 'maximo'
                        ? 'La tasa de cambio se anula — el tráfico alcanza un pico'
                        : 'La tasa de cambio se anula — el tráfico alcanza un valle'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className={styles.reportEmpty}>No se encontraron puntos críticos en este rango</p>
            )}
          </div>

          <div className={styles.reportSection}>
            <h4>Puntos de Inflexión (f&apos;&apos;(t) = 0)</h4>
            {report.inflections.length > 0 ? (
              <table className={styles.reportTable}>
                <thead>
                  <tr>
                    <td>Tiempo</td>
                    <td>Cambio</td>
                    <td>Métrica</td>
                    <td>Interpretación</td>
                  </tr>
                </thead>
                <tbody>
                  {report.inflections.map((pt, i) => (
                    <tr key={i}>
                      <td className={styles.mono}>{pt.time}s</td>
                      <td>
                        <span className={`${styles.reportBadge} ${styles.badgePurple}`}>
                          {pt.type === 'a_concava_arriba' ? '→ Convexa' : '→ Cóncava'}
                        </span>
                      </td>
                      <td className={styles.mono}>{pt.metric.toFixed(1)}</td>
                      <td>
                        {pt.type === 'a_concava_arriba'
                          ? 'La curva cambia a cóncava arriba — la amenaza se acelera'
                          : 'La curva cambia a cóncava abajo — la amenaza se frena'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className={styles.reportEmpty}>No se encontraron puntos de inflexión en este rango</p>
            )}
          </div>

          <div className={styles.reportSection}>
            <h4>Intervalos de Crecimiento y Decrecimiento</h4>
            {report.growthIntervals.length > 0 ? (
              <table className={styles.reportTable}>
                <thead>
                  <tr>
                    <td>Intervalo</td>
                    <td>Tipo</td>
                    <td>f&apos;(t) promedio</td>
                    <td>Interpretación</td>
                  </tr>
                </thead>
                <tbody>
                  {report.growthIntervals.map((iv, i) => (
                    <tr key={i}>
                      <td className={styles.mono}>[{iv.start}s, {iv.end}s]</td>
                      <td>
                        <span className={`${styles.reportBadge} ${iv.type === 'crecimiento' ? styles.badgeRed : styles.badgeGreen}`}>
                          {iv.type === 'crecimiento' ? 'Crecimiento' : 'Decrecimiento'}
                        </span>
                      </td>
                      <td className={styles.mono}>{iv.avgFirstDeriv.toFixed(2)}</td>
                      <td>{iv.type === 'crecimiento'
                        ? 'f(t) es creciente — la métrica aumenta en este intervalo'
                        : 'f(t) es decreciente — la métrica disminuye en este intervalo'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className={styles.reportEmpty}>Sin datos suficientes</p>
            )}
          </div>

          <div className={styles.reportSection}>
            <h4>Intervalos de Concavidad</h4>
            {report.concavityRegions.length > 0 ? (
              <table className={styles.reportTable}>
                <thead>
                  <tr>
                    <td>Intervalo</td>
                    <td>Tipo</td>
                    <td>f&apos;&apos;(t) promedio</td>
                    <td>Interpretación</td>
                  </tr>
                </thead>
                <tbody>
                  {report.concavityRegions.map((region, i) => (
                    <tr key={i}>
                      <td className={styles.mono}>[{region.start}s, {region.end}s]</td>
                      <td>
                        <span className={`${styles.reportBadge} ${region.type === 'convexa' ? styles.badgeGreen : styles.badgeOrange}`}>
                          {region.type === 'convexa' ? 'C. Arriba (f\'\' > 0)' : 'C. Abajo (f\'\' < 0)'}
                        </span>
                      </td>
                      <td className={styles.mono}>{region.avgSecondDeriv.toFixed(2)}</td>
                      <td>{region.type === 'convexa'
                        ? 'f\'\'(t) > 0 — la velocidad de cambio aumenta (aceleración positiva)'
                        : 'f\'\'(t) < 0 — la velocidad de cambio disminuye (desaceleración)'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className={styles.reportEmpty}>Sin datos suficientes</p>
            )}
          </div>

          <div className={styles.reportSection}>
            <h4>Límite Continuidad en t = {report.latestPoint.time}s</h4>
            {report.limitAtLatest ? (
              <table className={styles.reportTable}>
                <tbody>
                  <tr>
                    <td>lim[t→{report.limitAtLatest.targetTime}⁻] f(t)</td>
                    <td className={styles.mono}>{report.limitAtLatest.leftLimit !== null ? report.limitAtLatest.leftLimit.toFixed(1) : 'N/A'}</td>
                    <td>Límite lateral izquierdo</td>
                  </tr>
                  <tr>
                    <td>lim[t→{report.limitAtLatest.targetTime}⁺] f(t)</td>
                    <td className={styles.mono}>{report.limitAtLatest && report.limitAtLatest.rightLimit !== null ? report.limitAtLatest.rightLimit.toFixed(1) : 'N/A'}</td>
                    <td>Límite lateral derecho</td>
                  </tr>
                  <tr>
                    <td>Continuidad</td>
                    <td>
                      <span className={`${styles.reportBadge} ${report.limitAtLatest.isContinuous ? styles.badgeGreen : styles.badgeRed}`}>
                        {report.limitAtLatest.isContinuous ? 'f(t) es continua' : 'f(t) tiene discontinuidad'}
                      </span>
                    </td>
                    <td>{report.limitAtLatest.isContinuous
                      ? 'Los límites laterales coinciden — la función es continua en este punto'
                      : 'Los límites laterales difieren — hay una discontinuidad (salto brusco)'}</td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <p className={styles.reportEmpty}>Datos insuficientes</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
