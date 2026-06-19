import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import BreakOverlay from './components/BreakOverlay';

const params = new URLSearchParams(window.location.search);
const isOverlay = params.get('overlay') === '1';
const overlayTimeLeft = parseInt(params.get('timeLeft') || '300', 10);
const overlayMaxFocus = parseInt(params.get('maxFocus') || '1500', 10);

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  isOverlay
    ? <BreakOverlay standalone initialTimeLeft={overlayTimeLeft} maxFocusDuration={overlayMaxFocus} />
    : <App />
);
