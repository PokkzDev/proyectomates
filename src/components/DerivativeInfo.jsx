'use client';

import { useState } from 'react';
import styles from './DerivativeInfo.module.css';

export default function DerivativeInfo() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className={styles.derivativeInfo}>
      <div className={styles.header} onClick={() => setIsOpen(!isOpen)}>
        <h3>Fundamento matemático</h3>
        <span className={`${styles.toggle} ${!isOpen ? styles.collapsed : ''}`}>▼</span>
      </div>
      <div className={`${styles.content} ${!isOpen ? styles.hidden : ''}`}>
        <div className={styles.grid}>
          <div className={styles.card}>
            <h4>Límite — Definición de Derivada</h4>
            <code className={styles.formulaDisplay}>f&prime;(x) = lim[h→0] (f(x+h) − f(x)) / h</code>
            <p>
              La derivada es el <strong>límite del cociente incremental</strong> cuando h tiende a cero.
              Representa la pendiente de la recta tangente a la curva en un punto.
            </p>
            <p>En esta app, usamos <strong>diferencias finitas</strong> con h = 1 segundo como aproximación numérica: f&apos;(t) ≈ f(t) − f(t−1).</p>
          </div>
          <div className={styles.card}>
            <h4>1ra Derivada — Tasa de cambio</h4>
            <code className={styles.formulaDisplay}>f&prime;(t) = f(t) − f(t−1)</code>
            <p>
              Mide la <strong>velocidad</strong> a la que la métrica cambia entre dos instantes
              consecutivos. Equivale a la pendiente de la curva en ese punto.
            </p>
            <p>
              En ciberseguridad: si las conexiones pasan de 50 a 200 en 1 segundo,
              la derivada es +150. Un valor alto indica un cambio brusco.
            </p>
          </div>
          <div className={styles.card}>
            <h4>2da Derivada — Aceleración</h4>
            <code className={styles.formulaDisplay}>f&prime;&prime;(t) = f(t) − 2·f(t−1) + f(t−2)</code>
            <p>
              Mide si la <strong>velocidad de cambio</strong> está aumentando o
              disminuyendo. Corresponde a la concavidad de la curva.
            </p>
            <p>
              Si f&prime; pasa de +150 a +300, la amenaza se
              acelera. Si pasa de +300 a +100, el ataque se estabiliza.
            </p>
          </div>
          <div className={styles.card}>
            <h4>Puntos Críticos</h4>
            <code className={styles.formulaDisplay}>f&prime;(t) = 0</code>
            <p>
              Los puntos donde la derivada primera se anula son <strong>candidatos a máximo o mínimo local</strong>.
              En la métrica de red, un máximo puede indicar el pico de un ataque.
            </p>
          </div>
          <div className={styles.card}>
            <h4>Puntos de Inflexión</h4>
            <code className={styles.formulaDisplay}>f&prime;&prime;(t) = 0</code>
            <p>
              Los puntos donde la derivada segunda cambia de signo marcan un <strong>cambio de concavidad</strong>.
              Indican si la amenaza está acelerando o desacelerando.
            </p>
          </div>
          <div className={styles.card}>
            <h4>Continuidad</h4>
            <code className={styles.formulaDisplay}>lim[t→t₀⁻] f(t) = lim[t→t₀⁺] f(t)</code>
            <p>
              Una función es <strong>continua</strong> cuando los límites laterales coinciden.
              Si no coinciden, hay una <strong>discontinuidad</strong> (salto brusco),
              típico de un ataque que inicia repentinamente.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
