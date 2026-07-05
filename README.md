# Detector de Anomalías de Tráfico de Red con Derivadas

Una aplicación web que utiliza cálculo diferencial para modelar y detectar anomalías en el tráfico de red. El sistema calcula la derivada primera (tasa de cambio) y la derivada segunda (aceleración del cambio) de métricas de red a lo largo del tiempo, identificando comportamientos anómalos como ataques DDoS, escaneo de puertos, fuerza bruta y exfiltración de datos antes de que alcancen umbrales críticos.

## Descripción del Proyecto

**Asignatura:** Cálculo Diferencial  
**Docente:** Gustavo Bastias  
**Integrantes:** Luis Contreras C / Esteban Sepulveda A.

### La Idea Central

Una derivada mide la **tasa de cambio**. En ciberseguridad, muchas amenazas se detectan por cambios abruptos en el comportamiento de la red. Al aplicar cálculo diferencial:

- **Derivada primera** — la velocidad a la que una métrica cambia (ej: conexiones por segundo aumentando rápidamente)
- **Derivada segunda** — la aceleración de ese cambio (¿la amenaza está creciendo, estabilizándose o decayendo?)
- **Umbrales dinámicos** — en lugar de límites estáticos, los umbrales se adaptan según la magnitud de las derivadas, reduciendo falsos positivos

### Qué Detecta

| Tipo de Ataque | Métrica Monitoreada | Patrón de Señal |
|---|---|---|
| **DDoS** | Conexiones/seg | Pico vertical → derivada primera enorme |
| **Escaneo de Puertos** | Conexiones/seg | Aumento rápido → derivada segunda negativa |
| **Fuerza Bruta** | Intentos de login fallidos | Salto de 2-3/min a 50-100 → derivada primera grande |
| **Exfiltración de Datos** | Bytes salientes | Aumento repentino en tráfico de salida → derivada primera positiva |

## Stack Tecnológico

- **Framework:** Next.js 16 (App Router, React 19)
- **Lenguaje:** JavaScript (ESM)
- **Estilos:** CSS Modules + `globals.css`
- **Compilador:** Babel React Compiler (experimental)
- **Linting:** ESLint con `eslint-config-next`
- **Alias de rutas:** `@/` → `./src/`

## Estructura del Proyecto

```
proyectomates/
├── public/                  # Archivos estáticos (imágenes, fuentes, etc.)
├── src/
│   └── app/                 # Next.js App Router
│       ├── layout.js        # Layout raíz (todas las páginas lo comparten)
│       ├── page.js          # Página de inicio (punto de entrada)
│       ├── globals.css      # Estilos globales
│       └── page.module.css  # Estilos del componente de la página de inicio
├── .gitignore               # Reglas de Git
├── eslint.config.mjs        # Configuración de ESLint
├── jsconfig.json            # Aliases de rutas JS (@/* → ./src/*)
├── next.config.mjs          # Configuración de Next.js (reactCompiler habilitado)
├── package.json             # Dependencias y scripts
└── README.md                # Este archivo
```

### Archivos Clave

| Archivo | Propósito |
|---|---|
| `src/app/layout.js` | Componente de layout raíz — envuelve cada página. Importa `globals.css`. |
| `src/app/page.js` | Página de inicio — la ruta por defecto (`/`). Reemplazar con la UI del detector. |
| `src/app/globals.css` | Variables CSS globales y estilos base. |
| `src/app/page.module.css` | CSS acotado para el componente de la página de inicio. |
| `next.config.mjs` | Configuración de Next.js. React Compiler habilitado para optimizaciones automáticas. |
| `jsconfig.json` | Define el alias `@/*` apuntando a `./src/`. |

## Cómo Empezar

### Requisitos Previos

- Node.js 18+ (recomendado: LTS más reciente)
- npm o pnpm

### Instalación

```bash
# 1. Clonar el repositorio
git clone <url-del-repo>
cd proyectomates

# 2. Instalar dependencias
npm install

# 3. Ejecutar el servidor de desarrollo
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000) en el navegador.

### Scripts Disponibles

| Comando | Descripción |
|---|---|
| `npm run dev` | Iniciar servidor de desarrollo con Turbopack |
| `npm run build` | Construir para producción |
| `npm run start` | Iniciar servidor de producción |
| `npm run lint` | Ejecutar ESLint |

## Plan de Implementación

El proyecto sigue tres etapas de desarrollo alineadas con el cronograma del curso:

### Etapa 1 — Diseño y Modelado Matemático (Semanas 1-3)

- Definir funciones de tráfico normal vs. ataque
- Seleccionar métricas a monitorear (conexiones/seg, bytes entrantes/salientes, logins fallidos)
- Generar datasets sintéticos para pruebas
- Justificar el enfoque matemático (diferencias finitas, filtro Savitzky-Golay)

### Etapa 2 — Implementación y Visualización (Semanas 4-7)

- Implementar cálculos de derivada primera y segunda
- Aplicar suavizado de señales para reducir ruido
- Construir gráficos interactivos mostrando métricas, derivadas y umbrales de alerta
- Implementar sistema de alertas con umbrales dinámicos

### Etapa 3 — Validación y Documentación (Semanas 8-10)

- Probar con escenarios de ataque simulados
- Analizar resultados y comparar contra umbrales estáticos
- Redactar informe matemático-técnico
- Preparar demo y presentación

## Fundamento Matemático

### Conceptos Clave

1. **Derivada Primera** — tasa de cambio de una métrica de red a lo largo del tiempo
   - Fórmula (diferencias centrales): `f'(x) ≈ (f(x+h) - f(x-h)) / (2h)`
   
2. **Derivada Segunda** — aceleración del cambio (concavidad, puntos de inflexión)
   - Fórmula: `f''(x) ≈ (f(x+h) - 2f(x) + f(x-h)) / h²`

3. **Suavizado de Señales** — filtro Savitzky-Golay para datos de red ruidosos

4. **Umbrales Dinámicos** — umbrales basados en la magnitud de la derivada, no en valores fijos

### Preguntas de Investigación

1. ¿Cómo se puede modelar la tasa de cambio del tráfico de red utilizando la derivada primera para distinguir entre tráfico legítimo y un ataque?
2. ¿Qué papel juega la derivada segunda para determinar si una anomalía está creciendo, estabilizándose o decayendo?
3. ¿Qué método de diferenciación numérica ofrece mayor precisión para datos de red discretos y ruidosos?
4. ¿Cómo pueden los umbrales dinámicos basados en la magnitud de las derivadas reducir los falsos positivos?

## Arquitectura de Componentes Sugerida

Al implementar la aplicación, estructurar la UI así:

```
src/app/
├── layout.js              # Layout raíz
├── page.js                # Dashboard (orquestador)
├── globals.css
├── dashboard/
│   ├── page.js            # Página principal del dashboard
│   ├── MetricChart.js     # Componente de gráfico (métrica + derivadas)
│   ├── AlertPanel.js      # Panel de alertas activas
│   └── controls/
│       ├── page.js        # Configuración de umbrales
│       └── SimulationSelector.js  # Selector de escenario de ataque
└── lib/
    └── derivatives.js     # Utilidades matemáticas (derivadas, suavizado)
```

## Licencia

Proyecto académico — Cálculo Diferencial
