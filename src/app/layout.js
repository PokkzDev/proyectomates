import "./globals.css";

export const metadata = {
  title: 'Detector de Anomalías de Red — Cálculo Diferencial',
  description: 'Aplicación de detección de anomalías en tráfico de red utilizando derivadas primera y segunda en tiempo real. Proyecto de Cálculo Diferencial.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  );
}
