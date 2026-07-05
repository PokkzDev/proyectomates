'use client';

import { useState, useMemo } from 'react';
import { getLiveFormulas } from '@/lib/simulation';
import styles from './MathExplainer.module.css';

export default function MathExplainer({ dataPoints, activeAttack }) {
  const [isOpen, setIsOpen] = useState(true);

  const formulas = useMemo(() => {
    return getLiveFormulas(dataPoints);
  }, [dataPoints]);

  const hasData = formulas !== null;

  return (
    <div className={styles.mathExplainer}>
      <div className={styles.header} onClick={() => setIsOpen(!isOpen)}>
        <h3>Cálculo diferencial en vivo</h3>
        <span className={`${styles.toggle} ${!isOpen ? styles.collapsed : ''}`}>▼</span>
      </div>
      <div className={`${styles.content} ${!isOpen ? styles.hidden : ''}`}>
        {!hasData ? (
          <div className={styles.formulaBlock}>
            <div className={styles.formulaLabel}>Esperando datos</div>
            <div className={styles.formulaInterpretation}>
              Inicia la simulación y genera al menos 3 puntos de datos para ver las fórmulas en acción.
            </div>
          </div>
        ) : (
          <>
            <div className={`${styles.formulaBlock} ${formulas.firstDerivative.severity === 'warning' ? styles.formulaWarning : formulas.firstDerivative.severity === 'critical' ? styles.formulaCritical : ''}`}>
              <div className={styles.formulaLabel}>1ra Derivada — Tasa de cambio</div>
              <div className={styles.formulaGeneral}>
                {formulas.firstDerivative.general}
              </div>
              <div className={styles.formulaGeneral} style={{ opacity: 0.7 }}>
                {formulas.firstDerivative.numeric}
              </div>
              <div className={styles.formulaMath}>
                <span className="var">{formulas.firstDerivative.substitution}</span>
                <span className="op"> = </span>
                <span className={
                  formulas.firstDerivative.result > 15 ? styles.resultPositive
                  : formulas.firstDerivative.result < -15 ? styles.resultNegative
                  : styles.resultNeutral
                }>
                  {formulas.firstDerivative.result > 0 ? '+' : ''}{formulas.firstDerivative.result.toFixed(2)}
                </span>
              </div>
              <div className={styles.formulaInterpretation}>
                {formulas.firstDerivative.interpretation}
              </div>
            </div>

            <div className={`${styles.formulaBlock} ${formulas.secondDerivative.severity === 'warning' ? styles.formulaWarning : formulas.secondDerivative.severity === 'critical' ? styles.formulaCritical : ''}`}>
              <div className={styles.formulaLabel}>2da Derivada — Aceleración</div>
              <div className={styles.formulaGeneral}>
                {formulas.secondDerivative.general}
              </div>
              <div className={styles.formulaMath}>
                <span className="var">{formulas.secondDerivative.substitution}</span>
                <span className="op"> = </span>
                <span className={
                  formulas.secondDerivative.result > 20 ? styles.resultPositive
                  : formulas.secondDerivative.result < -20 ? styles.resultNegative
                  : styles.resultNeutral
                }>
                  {formulas.secondDerivative.result > 0 ? '+' : ''}{formulas.secondDerivative.result.toFixed(2)}
                </span>
              </div>
              <div className={styles.formulaInterpretation}>
                {formulas.secondDerivative.interpretation}
              </div>
            </div>

            <div className={`${styles.formulaBlock} ${formulas.metric.severity === 'warning' ? styles.formulaWarning : formulas.metric.severity === 'critical' ? styles.formulaCritical : ''}`}>
              <div className={styles.formulaLabel}>Umbral dinámico — Detección</div>
              <div className={styles.formulaGeneral}>
                Umbral = {formulas.threshold.formula}
              </div>
              <div className={styles.formulaMath}>
                <span className="var">f(t)</span>
                <span className="op"> = </span>
                <span className="num">{formulas.metric.value.toFixed(1)}</span>
                <span className="op">{'  '}vs{'  '}</span>
                <span className="var">umbral</span>
                <span className="op"> = </span>
                <span className="num">{formulas.threshold.value.toFixed(1)}</span>
                <span className="op"> → </span>
                <span className={formulas.metric.value > formulas.threshold.value ? styles.resultPositive : styles.resultNeutral}>
                  {formulas.metric.value > formulas.threshold.value ? 'SUPERADO' : 'Normal'}
                </span>
              </div>
              <div className={styles.formulaInterpretation}>
                {formulas.threshold.interpretation}
              </div>
            </div>

            <div className={styles.formulaBlock}>
              <div className={styles.formulaLabel}>Límite — Continuidad</div>
              <div className={styles.formulaGeneral}>
                {formulas.limit.formula}
              </div>
              {formulas.limit.value && formulas.limit.value.leftLimit !== null ? (
                <div className={styles.formulaMath}>
                  <span className="var">lim[t→{formulas.limit.value.targetTime}⁻] f(t)</span>
                  <span className="op"> = </span>
                  <span className="num">{formulas.limit.value.leftLimit.toFixed(1)}</span>
                  <br />
                  <span className="var">lim[t→{formulas.limit.value.targetTime}⁺] f(t)</span>
                  <span className="op"> = </span>
                  <span className="num">{formulas.limit.value.rightLimit !== null ? formulas.limit.value.rightLimit.toFixed(1) : '—'}</span>
                  <span className="op"> → </span>
                  <span className={formulas.limit.value.isContinuous ? styles.resultNeutral : styles.resultPositive}>
                    {formulas.limit.value.isContinuous ? 'CONTINUA' : 'DISCONTINUA'}
                  </span>
                </div>
              ) : (
                <div className={styles.formulaMath}>
                  <span className="var">Datos insuficientes para calcular límites</span>
                </div>
              )}
              <div className={styles.formulaInterpretation}>
                {formulas.limit.interpretation}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
