import { Outlet } from 'react-router-dom';
import { Navigation } from './Navigation.jsx';

export function Layout() {
  return (
    <>
      <Navigation />
      <main>
        <Outlet />
      </main>
      <footer>
        <span>ATELIER</span>
        <p>Original art, thoughtfully presented.</p>
        <small>© {new Date().getFullYear()} Atelier Marketplace</small>
      </footer>
    </>
  );
}
