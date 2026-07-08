'use client';

import ui from '@/styles/ui.module.css';
import styles from './Controls.module.css';

export default function Controls({
  isRunning,
  onToggleRunning,
  isPaused,
  setIsPaused,
  onClear,
}) {
  return (
    <div className={styles.controls}>
      <div className={ui.controlGroup}>
        <label>Simulación</label>
        <div className={styles.btnRow}>
          <button
            className={`${ui.btn} ${isRunning ? ui.btnDanger : ui.btnSuccess}`}
            onClick={onToggleRunning}
          >
            {isRunning ? 'Detener' : 'Iniciar'}
          </button>
          <button
            className={`${ui.btn} ${isPaused ? ui.btnActive : ui.btnInactive}`}
            onClick={() => setIsPaused(!isPaused)}
            disabled={!isRunning}
            style={{
              opacity: isRunning ? 1 : 0.35,
            }}
          >
            {isPaused ? '▶ Reanudar' : '⏸ Pausar'}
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
