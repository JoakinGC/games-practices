import { useEffect } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { SignedIn, SignedOut, SignInButton, UserButton } from '@clerk/clerk-react'
import MobileNav from '../components/MobileNav'
import PixelCanvas from '../components/PixelCanvas'
import { navLinks, num } from '../constants'
import { CLERK_KEY, usePerfil } from '../context/jugador'
import '../styles/header.css'

const Header = () => {
  const perfil = usePerfil()
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <header className="cabecera">
      <a href="https://joakingc.github.io/" target="_blank" rel="noreferrer" className="marca">
        <img alt="Web de Joaquín" src={`${import.meta.env.BASE_URL}icons/logo.svg`} />
      </a>
      <nav className="nav-escritorio">
        {navLinks.map((l) => <NavLink key={l.route} to={l.route} end>{l.label}</NavLink>)}
      </nav>
      <div className="cabecera-perfil">
        <Link to="/pixel-art" className="saldo" aria-label={`${perfil?.saldo ?? 0} puntos para gastar`}>
          {perfil?.obra && <PixelCanvas arte={perfil.obra} alt="Tu avatar" className="avatar" />}
          <strong>{num(perfil?.saldo ?? 0)}</strong> pts
        </Link>
        {CLERK_KEY && <>
          <SignedOut><SignInButton mode="modal"><button className="btn-sec">Entrar</button></SignInButton></SignedOut>
          <SignedIn><UserButton /></SignedIn>
        </>}
        <MobileNav />
      </div>
    </header>
  )
}

export default Header
