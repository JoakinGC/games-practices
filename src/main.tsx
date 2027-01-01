import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import './styles/index.css'
import { JugadorProvider } from './context/JugadorProvider'
import Header from './pages/NavBar'
import Home from './pages/Home'
import GameHiddenWord from './pages/GameHiddenWord'
import Conquista from './pages/Conquista'
import PixelArtShop from './pages/PixelArtShop'
import Score from './pages/Score'
import Footer from './components/Footer'

// HashRouter: GitHub Pages no sabe servir rutas internas.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <JugadorProvider>
      <HashRouter>
        <Header />
        <main className="content-main">
          <Routes>
            <Route index element={<Home />} />
            <Route path="/hidden-words" element={<GameHiddenWord />} />
            <Route path="/conquista" element={<Conquista />} />
            <Route path="/pixel-art" element={<PixelArtShop />} />
            <Route path="/puntos" element={<Score />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Footer />
      </HashRouter>
    </JugadorProvider>
  </StrictMode>,
)
