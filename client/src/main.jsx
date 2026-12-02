import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import './index.css';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { PlantProvider } from './context/PlantContext.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <PlantProvider>
          <App />
          <Toaster position="top-right" />
        </PlantProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);