// ===== TRAFFIC GENERATION =====

export function generateTrafficPoint(type, intensityFactor, time, activeAttack, attackStartTime) {
  const base = 50;
  const noise = (Math.random() - 0.5) * 10;

  if (!activeAttack) {
    return base + noise;
  }

  const t = time - attackStartTime;
  if (t < 0) return base + noise;
  const k = intensityFactor;

  switch (activeAttack) {
    case 'normal': {
      const smoothNoise = (Math.random() - 0.5) * 2;
      return base + smoothNoise;
    }
    case 'ddos':
      // Exponential ramp-up with botnet wave oscillation
      return base + k * 500 * (1 - Math.exp(-0.2 * t)) + k * 40 * Math.sin(t * 0.7) + noise * 0.5;

    case 'portscan':
      // Linear sweep with irregular probe bursts — mimics real scanner behavior
      const burst = Math.sin(t * 1.3) > 0.7 ? k * 60 : 0;
      const randomProbe = k * 30 * (Math.random() > 0.75 ? Math.random() : 0);
      return base + noise + k * 250 * (t / 30) * (1 + 0.35 * Math.sin(t * 0.9)) + burst + randomProbe;

    case 'exfiltration':
      // Gradual increase with random large data bursts
      const gradual = k * 200 * (t / 40);
      const dataBurst = Math.random() > 0.8 ? k * 120 * Math.random() : 0;
      return base + noise + gradual + dataBurst;

    default:
      return base + noise;
  }
}

// ===== DERIVATIVES =====

export function calculateFirstDerivative(current, previous) {
  if (previous === undefined) return 0;
  return current - previous;
}

export function calculateSecondDerivative(current, previous, prePrevious) {
  if (previous === undefined || prePrevious === undefined) return 0;
  return current - 2 * previous + prePrevious;
}

// ===== THRESHOLDS =====

export function calculateDynamicThreshold(dataPoints, metricKey = 'firstDerivative', multiplier = 2) {
  if (dataPoints.length < 5) return 20;
  const recent = dataPoints.slice(-10);
  const avg = recent.reduce((sum, p) => sum + Math.abs(p[metricKey]), 0) / recent.length;
  return avg * multiplier + 10;
}

// ===== ALERTS =====

export function checkAlerts(dataPoints, currentMetric, currentFirstDeriv, currentSecondDeriv) {
  const alerts = [];
  const time = dataPoints[dataPoints.length - 1]?.time || 0;

  if (dataPoints.length < 3) return alerts;

  const firstThreshold = calculateDynamicThreshold(dataPoints, 'firstDerivative');
  const secondThreshold = calculateDynamicThreshold(dataPoints, 'secondDerivative');
  const metricThreshold = calculateDynamicThreshold(dataPoints, 'metric', 3);

  if (Math.abs(currentFirstDeriv) > firstThreshold) {
    alerts.push({
      id: `alert-${time}-1`,
      time,
      type: Math.abs(currentFirstDeriv) > firstThreshold * 1.5 ? 'critical' : 'warning',
      message: `La métrica cambia rápidamente (${currentFirstDeriv > 0 ? '+' : ''}${currentFirstDeriv.toFixed(2)}) — posible ataque en progreso`,
      derivative: 'first',
      severity: Math.min(Math.abs(currentFirstDeriv) / (firstThreshold * 2), 1),
    });
  }

  if (Math.abs(currentSecondDeriv) > secondThreshold) {
    alerts.push({
      id: `alert-${time}-2`,
      time,
      type: Math.abs(currentSecondDeriv) > secondThreshold * 1.5 ? 'critical' : 'warning',
      message: `El cambio se acelera (${currentSecondDeriv > 0 ? '+' : ''}${currentSecondDeriv.toFixed(2)}) — la amenaza está creciendo`,
      derivative: 'second',
      severity: Math.min(Math.abs(currentSecondDeriv) / (secondThreshold * 2), 1),
    });
  }

  if (currentMetric > metricThreshold) {
    alerts.push({
      id: `alert-${time}-3`,
      time,
      type: 'critical',
      message: `Tráfico anormal detectado (${currentMetric.toFixed(1)}) — supera el umbral dinámico`,
      derivative: 'metric',
      severity: Math.min(currentMetric / (metricThreshold * 2), 1),
    });
  }

  return alerts;
}

// ===== LIVE FORMULA DATA (for MathExplainer) =====

export function getLiveFormulas(dataPoints) {
  if (dataPoints.length < 3) return null;

  const current = dataPoints[dataPoints.length - 1];
  const prev = dataPoints[dataPoints.length - 2];
  const prevPrev = dataPoints[dataPoints.length - 3];

  const t = current.time;
  const f_t = current.metric;
  const f_t1 = prev.metric;
  const f_t2 = prevPrev.metric;

  const firstDeriv = current.firstDerivative;
  const secondDeriv = current.secondDerivative;

  // Determine severity levels
  const firstSeverity = Math.abs(firstDeriv) > 50 ? 'critical' : Math.abs(firstDeriv) > 20 ? 'warning' : 'normal';
  const secondSeverity = Math.abs(secondDeriv) > 80 ? 'critical' : Math.abs(secondDeriv) > 30 ? 'warning' : 'normal';
  const metricSeverity = f_t > 150 ? 'critical' : f_t > 80 ? 'warning' : 'normal';

  const limit = calculateLimit(dataPoints, t);
  const classification = autoClassifyAttack(dataPoints);

  return {
    time: t,
    metric: {
      value: f_t,
      severity: metricSeverity,
    },
    firstDerivative: {
      general: "f'(t) = lim[h→0] (f(t+h) − f(t)) / h",
      numeric: "f'(t) ≈ f(t) − f(t−1)  [h = 1s, diferencias finitas]",
      substitution: `f'(${t}) = ${f_t.toFixed(1)} − ${f_t1.toFixed(1)}`,
      result: firstDeriv,
      severity: firstSeverity,
      interpretation: getFirstDerivInterpretation(firstDeriv, firstSeverity),
    },
    secondDerivative: {
      general: "f''(t) = f(t) − 2·f(t−1) + f(t−2)",
      substitution: `f''(${t}) = ${f_t.toFixed(1)} − 2(${f_t1.toFixed(1)}) + ${f_t2.toFixed(1)}`,
      result: secondDeriv,
      severity: secondSeverity,
      interpretation: getSecondDerivInterpretation(secondDeriv, secondSeverity),
    },
    limit: {
      value: limit,
      formula: "lim[t→t₀] f(t)",
      interpretation: limit
        ? (limit.isContinuous
          ? `f(t) es continua en t=${limit.targetTime}: límite = ${limit.limitValue.toFixed(1)}`
          : `f(t) tiene discontinuidad en t=${limit.targetTime}: límite lateral izquierdo ≠ derecho`)
        : 'Datos insuficientes para calcular el límite',
    },
    threshold: {
      value: calculateDynamicThreshold(dataPoints, 'metric', 3),
      formula: 'μ + k·σ',
      interpretation: f_t > calculateDynamicThreshold(dataPoints, 'metric', 3)
        ? 'La métrica supera el umbral dinámico — anomalía confirmada'
        : 'La métrica está dentro del rango normal',
    },
    classification: {
      type: classification,
      label: getAttackLabel(classification),
    },
  };
}

function getFirstDerivInterpretation(value, severity) {
  const abs = Math.abs(value);
  const direction = value > 0 ? 'subiendo' : 'bajando';

  if (severity === 'critical') {
    return `¡Cambio brusco! La métrica está ${direction} ${abs.toFixed(1)} unidades/s — esto indica un posible ataque`;
  } else if (severity === 'warning') {
    return `Cambio moderado: la métrica está ${direction} a ${abs.toFixed(1)} unidades/s — vigilar`;
  }
  return `Cambio normal: la métrica varía ${abs.toFixed(1)} unidades/s — comportamiento esperado`;
}

function getSecondDerivInterpretation(value, severity) {
  if (severity === 'critical') {
    if (value > 0) {
      return '¡La velocidad de cambio se acelera! La amenaza está creciendo exponencialmente';
    }
    return 'Desaceleración fuerte — el ataque podría estar decayendo rápidamente';
  } else if (severity === 'warning') {
    if (value > 0) {
      return 'Aceleración moderada — el cambio se está intensificando';
    }
    return 'Desaceleración moderada — el cambio se está estabilizando';
  }
  return 'Aceleración mínima — la velocidad de cambio es estable';
}

// ===== CALCO — PUNTOS CRITICOS =====

export function findCriticalPoints(dataPoints) {
  const points = [];
  for (let i = 1; i < dataPoints.length - 1; i++) {
    const prev = dataPoints[i - 1].firstDerivative;
    const curr = dataPoints[i].firstDerivative;
    const next = dataPoints[i + 1].firstDerivative;
    // Sign change in f'(t) — zero crossing
    if ((prev - 0) * (next - 0) <= 0) {
      // Interpolate exact crossing
      const fraction = Math.abs(prev) / (Math.abs(prev) + Math.abs(next) + 0.001);
      const exactTime = dataPoints[i].time + fraction;
      const isMax = prev > next;
      points.push({
        time: Math.round(exactTime * 10) / 10,
        metric: dataPoints[i].metric,
        type: isMax ? 'maximo' : 'minimo',
      });
    }
  }
  return points;
}

// ===== CALCO — PUNTOS DE INFlexion =====

export function findInflectionPoints(dataPoints) {
  const points = [];
  for (let i = 1; i < dataPoints.length - 1; i++) {
    const prev = dataPoints[i - 1].secondDerivative;
    const next = dataPoints[i + 1].secondDerivative;
    // Sign change in f''(t)
    if (prev * next < 0) {
      const fraction = Math.abs(prev) / (Math.abs(prev) + Math.abs(next) + 0.001);
      const exactTime = dataPoints[i].time + fraction;
      const toConvex = prev < 0 && next > 0;
      points.push({
        time: Math.round(exactTime * 10) / 10,
        metric: dataPoints[i].metric,
        type: toConvex ? 'a_concava_arriba' : 'a_concava_abajo',
      });
    }
  }
  return points;
}

// ===== CALCO — REGIONES DE CONCAVIDAD =====

export function getConcavityRegions(dataPoints) {
  if (dataPoints.length < 3) return [];
  const regions = [];
  let start = dataPoints[0].time;
  let concave = dataPoints[1].secondDerivative >= 0;

  for (let i = 1; i < dataPoints.length; i++) {
    const isConcaveUp = dataPoints[i].secondDerivative >= 0;
    if (isConcaveUp !== concave) {
      regions.push({
        start,
        end: dataPoints[i - 1].time,
        type: concave ? 'convexa' : 'concava',
        avgSecondDeriv: getAverageInWindow(dataPoints, start, dataPoints[i - 1].time, 'secondDerivative'),
      });
      start = dataPoints[i].time;
      concave = isConcaveUp;
    }
  }
  regions.push({
    start,
    end: dataPoints[dataPoints.length - 1].time,
    type: concave ? 'convexa' : 'concava',
    avgSecondDeriv: getAverageInWindow(dataPoints, start, dataPoints[dataPoints.length - 1].time, 'secondDerivative'),
  });
  return regions;
}

// ===== CALCO — INTERVALOS DE CRECIMIENTO / DECRECIMIENTO =====

export function getGrowthIntervals(dataPoints) {
  if (dataPoints.length < 2) return [];
  const intervals = [];
  let start = dataPoints[0].time;
  let growing = dataPoints[0].firstDerivative >= 0;

  for (let i = 1; i < dataPoints.length; i++) {
    const isGrowing = dataPoints[i].firstDerivative >= 0;
    if (isGrowing !== growing) {
      intervals.push({
        start,
        end: dataPoints[i - 1].time,
        type: growing ? 'crecimiento' : 'decrecimiento',
        avgFirstDeriv: getAverageInWindow(dataPoints, start, dataPoints[i - 1].time, 'firstDerivative'),
      });
      start = dataPoints[i].time;
      growing = isGrowing;
    }
  }
  intervals.push({
    start,
    end: dataPoints[dataPoints.length - 1].time,
    type: growing ? 'crecimiento' : 'decrecimiento',
    avgFirstDeriv: getAverageInWindow(dataPoints, start, dataPoints[dataPoints.length - 1].time, 'firstDerivative'),
  });
  return intervals;
}

// ===== CALCO — LINEA TANGENTE =====

export function getTangentLine(pointIndex, dataPoints) {
  const point = dataPoints[pointIndex];
  if (!point) return null;
  const slope = point.firstDerivative;
  const intercept = point.metric - slope * point.time;
  return {
    time: point.time,
    metric: point.metric,
    slope,
    intercept,
    equation: `y = ${slope.toFixed(2)}·t + ${intercept.toFixed(2)}`,
  };
}

// ===== CALCO — LIMITE =====

export function calculateLimit(dataPoints, targetTime) {
  if (!dataPoints || dataPoints.length < 3) return null;
  const leftPoints = dataPoints.filter(p => p.time < targetTime).slice(-3);
  const rightPoints = dataPoints.filter(p => p.time > targetTime).slice(0, 3);

  const leftLimit = leftPoints.length > 0
    ? leftPoints.reduce((s, p) => s + p.metric, 0) / leftPoints.length
    : null;

  // At the boundary (last point), use the current point as right-sided limit
  const currentPoint = dataPoints.find(p => p.time === targetTime);
  const rightLimit = rightPoints.length > 0
    ? rightPoints.reduce((s, p) => s + p.metric, 0) / rightPoints.length
    : currentPoint ? currentPoint.metric : null;

  const isContinuous = leftLimit !== null && rightLimit !== null && Math.abs(leftLimit - rightLimit) < 15;

  return {
    targetTime,
    leftLimit: leftLimit !== null ? Math.round(leftLimit * 10) / 10 : null,
    rightLimit: rightLimit !== null ? Math.round(rightLimit * 10) / 10 : null,
    isContinuous,
    limitValue: isContinuous
      ? Math.round(((leftLimit || 0) + (rightLimit || 0)) / 2 * 10) / 10
      : null,
  };
}

// ===== CALCO — CLASIFICACION AUTOMATICA DE ATACQUE =====

export function autoClassifyAttack(dataPoints) {
  if (dataPoints.length < 5) return 'indeterminado';
  const recent = dataPoints.slice(-10);
  const firstDerivs = recent.map(p => p.firstDerivative);
  const secondDerivs = recent.map(p => p.secondDerivative);

  const avgFirst = firstDerivs.reduce((s, v) => s + v, 0) / firstDerivs.length;
  const avgSecond = secondDerivs.reduce((s, v) => s + v, 0) / secondDerivs.length;
  const maxFirst = Math.max(...firstDerivs.map(Math.abs));

  // DDoS: high first deriv + positive second deriv (exponential ramp)
  if (maxFirst > 40 && avgFirst > 15 && avgSecond > 5) {
    return 'ddos';
  }
  // Port scan: steady positive first deriv, moderate second deriv
  if (avgFirst > 5 && avgFirst < 25 && Math.abs(avgSecond) < 10) {
    return 'portscan';
  }
  // Exfiltration: gradual increase with bursts
  if (avgFirst > 3 && avgFirst < 20 && firstDerivs.some((v, i) => i > 0 && v > firstDerivs[i - 1] * 1.5)) {
    return 'exfiltration';
  }
  return 'indeterminado';
}

// ===== COUNTERMEASURES =====

export function getCountermeasure(type) {
  const measures = {
    ddos: {
      title: 'Mitigación DDoS',
      actions: [
        'Rate limiting en el firewall (límite de conexiones/IP)',
        'Blackhole routing para tráfico malicioso identificado',
        'Activar CDN con protección DDoS (Cloudflare, Akamai)',
        'Escalar capacidad del servidor temporalmente',
      ],
      math: 'f\'(t) > 0 y f\'\'(t) > 0 sostenida → crecimiento exponencial del tráfico',
    },
    portscan: {
      title: 'Mitigación Escaneo de Puertos',
      actions: [
        'Cerrar puertos no necesarios en el firewall',
        'Implementar port knocking para servicios sensibles',
        'Configurar IDS/IPS con reglas de detección de escaneo',
        'Usar honeypots en puertos expuestos para atrapar escaneos',
      ],
      math: 'f\'(t) constante y positiva → barrido lineal de puertos detectado',
    },
    exfiltration: {
      title: 'Mitigación Exfiltración de Datos',
      actions: [
        'Implementar DLP (Data Loss Prevention) en la red',
        'Inspección profunda de paquetes (DPI) en tráfico saliente',
        'Bloquear conexiones a dominios sospechosos en DNS',
        'Auditar accesos a bases de datos y archivos sensibles',
      ],
      math: 'f\'(t) gradual con ráfagas → transferencia masiva de datos salientes',
    },
  };
  return measures[type] || { title: 'Sin clasificación', actions: [], math: '' };
}

// ===== UTILITIES =====

function getAverageInWindow(dataPoints, startTime, endTime, key) {
  const window = dataPoints.filter(p => p.time >= startTime && p.time <= endTime);
  if (window.length === 0) return 0;
  return window.reduce((s, p) => s + p[key], 0) / window.length;
}

// ===== GEOGEBRA FORMULAS =====

export function getGeoGebraFormula(type, intensityFactor, attackElapsed, attackStartTime) {
  const k = intensityFactor;
  const t = attackElapsed !== null ? attackElapsed : 0;
  const t0 = attackStartTime !== null ? attackStartTime : 0;

  const fBase = `f(t) = 50`;
  const fpBase = `f'(t) = 0`;
  const fppBase = `f''(t) = 0`;

  if (!type) {
    return {
      formula: fBase,
      firstDerivative: fpBase,
      secondDerivative: fppBase,
      description: 'Tráfico base (sin ataque)',
      k,
      t,
      t0,
    };
  }

  const formulas = {
    normal: {
      formula: `f(t) = 50`,
      firstDerivative: `f'(t) = 0`,
      secondDerivative: `f''(t) = 0`,
      description: `Tráfico normal / baseline (k=${k})`,
    },
    ddos: {
      formula: `f(t) = 50 + ${k}*500*(1 - exp(-0.2*(t-${t0}))) + ${k}*40*sin(0.7*(t-${t0}))`,
      firstDerivative: `f'(t) = ${k}*100*exp(-0.2*(t-${t0})) + ${k}*28*cos(0.7*(t-${t0}))`,
      secondDerivative: `f''(t) = -${k}*20*exp(-0.2*(t-${t0})) - ${k}*19.6*sin(0.7*(t-${t0}))`,
      description: `DDoS — rampa exponencial con oscilación botnet (k=${k}, t₀=${t0})`,
    },
    portscan: {
      formula: `f(t) = 50 + ${k}*250*((t-${t0})/30)*(1 + 0.35*sin(0.9*(t-${t0})))`,
      firstDerivative: `f'(t) = ${k}*250/30*(1 + 0.35*sin(0.9*(t-${t0})) + 0.315*(t-${t0})*cos(0.9*(t-${t0})))`,
      secondDerivative: `f''(t) = ${k}*250/30*(0.63*cos(0.9*(t-${t0})) - 0.2772*(t-${t0})*sin(0.9*(t-${t0})) - 0.2835*(t-${t0})*cos(0.9*(t-${t0})))`,
      description: `Escaneo de puertos — barrido lineal con oscilaciones (k=${k}, t₀=${t0})`,
    },
    exfiltration: {
      formula: `f(t) = 50 + ${k}*200*(t-${t0})/40`,
      firstDerivative: `f'(t) = ${k}*5`,
      secondDerivative: `f''(t) = 0`,
      description: `Exfiltración de datos — crecimiento gradual (k=${k}, t₀=${t0})`,
    },
  };

  const f = formulas[type] || formulas.ddos;
  return { ...f, k, t, t0 };
}

// ===== LABELS & UNITS =====

export function getMetricLabel(type) {
  const labels = {
    ddos: 'Conexiones/seg',
    portscan: 'Conexiones/seg',
    exfiltration: 'Bytes salientes/seg',
  };
  return labels[type] || 'Métrica';
}

export function getUnit(type) {
  const units = {
    ddos: 'conexiones/s',
    portscan: 'conexiones/s',
    exfiltration: 'bytes/s',
  };
  return units[type] || 'unidades';
}

export function intensityToFactor(intensity) {
  const factors = {
    low: 0.3,
    medium: 0.6,
    strong: 1.0,
  };
  return factors[intensity] || 0.6;
}

export function getAttackLabel(type) {
  const labels = {
    normal: 'Normal (Baseline)',
    ddos: 'DDoS',
    portscan: 'Escaneo de Puertos',
    exfiltration: 'Exfiltración',
  };
  return labels[type] || '';
}

export function getAttackDescription(type) {
  const descriptions = {
    normal: 'Tráfico base sin anomalías — derivadas cercanas a cero',
    ddos: 'Inundación masiva de conexiones — la derivada primera muestra un pico vertical',
    portscan: 'Barrido secuencial de puertos — aumento gradual con oscilaciones',
    exfiltration: 'Fuga de datos — incremento gradual con ráfagas aleatorias',
  };
  return descriptions[type] || '';
}
