import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { checkFirebaseConfig } from './utils/firebaseChecker';

// Check Firebase config on startup — shows errors in browser console
checkFirebaseConfig();

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<React.StrictMode><App /></React.StrictMode>);
