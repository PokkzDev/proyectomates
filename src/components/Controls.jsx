'use client';

import ui from '@/styles/ui.module.css';
import styles from './Controls.module.css';

export default function Controls({
  isRunning,
  setIsRunning,
  onClear,
}) {
  return (
    <div className={styles.controls}>
      <div className={ui.controlGroup}>
        <label>Simulación</label>
        <div className={styles.btnRow}>
          <button
            className={`${ui.btn} ${isRunning ? ui.btnDanger : ui.btnSuccess}`}
            onClick={() => setIsRunning(!isRunning)}
          >
            {isRunning ? 'Detener' : 'Iniciar'}
          </button>
          <button
            className={`${ui.btn} ${ui.btnInactive}`}
            onClick={onClear}
          >
            Limpiar
          </button>
        </div>
      </div>
    </div>
  );
}
