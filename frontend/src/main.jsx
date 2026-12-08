import React from 'react';
import ReactDOM from 'react-dom/client';
import {BrowserRouter} from 'react-router-dom';
import App from './App';
import {StoreProvider} from './context/StoreContext';
import './styles/app.css';
import './styles/premium.css';
import './styles/experience.css';
import './styles/redesign.css';
import './styles/mobile-liquid-glass.css';
import './styles/visual-polish.css';
import './styles/content-pages.css';
import './styles/task-enhancements.css';
import './styles/storefront-refresh.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode><BrowserRouter basename={import.meta.env.BASE_URL}><StoreProvider><App/></StoreProvider></BrowserRouter></React.StrictMode>
);
