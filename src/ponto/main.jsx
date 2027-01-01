import React from 'react';
import ReactDOM from 'react-dom/client';
import PontoApp from './PontoApp.jsx';
import './ponto.css';

ReactDOM.createRoot(document.getElementById('root')).render(<PontoApp />);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('/pica-ponto-sw.js', { scope: '/pica-ponto' }).catch(() => {});
  navigator.serviceWorker.ready.then((reg) => {
    const urls = [...document.querySelectorAll('script[src],link[rel="stylesheet"],link[rel="modulepreload"]')].map((e) => e.src || e.href);
    reg.active?.postMessage({ type: 'assets', urls });
  });
}
