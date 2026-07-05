'use client';

import styles from './AlertPanel.module.css';

export default function AlertPanel({ alerts }) {
  if (!alerts.length) {
    return (
      <div className={styles.alertPanel}>
        <div className={styles.header}>
          <h3>Alertas</h3>
        </div>
        <div className={styles.noAlerts}>
          No se detectaron anomalías — las derivadas están dentro del rango normal
        </div>
      </div>
    );
  }

  const derivativeTagLabel = (derivative) => {
    switch (derivative) {
      case 'first': return "f'(t)";
      case 'second': return "f''(t)";
      case 'metric': return 'métrica';
      default: return '';
    }
  };

  return (
    <div className={styles.alertPanel}>
      <div className={styles.header}>
        <h3>Alertas</h3>
        <span className={styles.alertCount}>{alerts.length}</span>
      </div>
      <div className={styles.alertList}>
        {alerts.map((alert) => (
          <div key={alert.id} className={`${styles.alertItem} ${alert.type === 'critical' ? styles.alertCritical : styles.alertWarning}`}>
            <span className={styles.alertTime}>{alert.time}s</span>
            <span className={styles.alertBadge}>
              {alert.type === 'critical' ? 'CRÍTICO' : 'AVISO'}
            </span>
            {alert.derivative && (
              <span className={styles.derivativeTag}>
                {derivativeTagLabel(alert.derivative)}
              </span>
            )}
            <span className={styles.alertMessage}>{alert.message}</span>
            {alert.severity !== undefined && (
              <div
                className={styles.severityBar}
                style={{ width: `${Math.round(alert.severity * 100)}%` }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
