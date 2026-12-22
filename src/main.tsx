import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { installAudio } from './game/systems/audio'

installAudio()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
