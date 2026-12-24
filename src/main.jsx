import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { isiTemplate } from './seed'

isiTemplate()
// Minta browser agar data offline tidak dihapus otomatis saat memori HP penuh.
navigator.storage?.persist?.()
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
