import * as Dialog from '@radix-ui/react-dialog'
import { HamburgerMenuIcon, Cross2Icon } from '@radix-ui/react-icons'
import { NavLink } from 'react-router-dom'
import { navLinks } from '../constants'
import '../styles/MobileNav.css'

const MobileNav = () => (
  <Dialog.Root>
    <Dialog.Trigger className="MobileNav-trigger" aria-label="Abrir menú"><HamburgerMenuIcon /></Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="MobileNavSheet-overlay" />
      <Dialog.Content className="MobileNavSheet-content" aria-describedby={undefined}>
        <div className="MobileNavSheet-header">
          <Dialog.Title className="MobileNavSheet-title">Menú</Dialog.Title>
          <Dialog.Close className="MobileNavSheet-close" aria-label="Cerrar menú"><Cross2Icon /></Dialog.Close>
        </div>
        <nav className="MobileNavSheet-nav">
          {navLinks.map((l) => (
            <Dialog.Close asChild key={l.route}>
              <NavLink to={l.route} end className={({ isActive }) => `MobileNavSheet-link ${isActive ? 'is-active' : ''}`}>{l.label}</NavLink>
            </Dialog.Close>
          ))}
        </nav>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
)

export default MobileNav
