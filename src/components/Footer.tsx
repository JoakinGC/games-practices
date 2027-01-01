import { Link } from 'react-router-dom'
import { navLinks } from '../constants'
import '../styles/Footer.css'

const Footer = () => (
  <footer className="footer">
    <ul className="footer-links">
      {navLinks.map((l) => <li key={l.route}><Link to={l.route}>{l.label}</Link></li>)}
    </ul>
    <p className="footer-copy">Room Game · Mapa: es-atlas (datos del IGN)</p>
  </footer>
)

export default Footer
