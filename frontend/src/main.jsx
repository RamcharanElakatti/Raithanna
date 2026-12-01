import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './services/authSession.js'
import './services/dataStore.js'
import './services/apiSync.js'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
