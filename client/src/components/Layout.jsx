import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import ShieldMark from './ShieldMark.jsx';

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-semibold transition ${
    isActive ? 'bg-white/10 text-white' : 'text-ink-300 hover:bg-white/5 hover:text-white'
  }`;

export default function Layout({ children }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const out = () => { signOut(); navigate('/login'); };

  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-ink px-4 py-4 text-white md:sticky md:top-0 md:flex md:h-screen md:w-60 md:flex-col md:px-5 md:py-6">
        <div className="flex items-center justify-between md:block">
          <div className="flex items-center gap-2.5 text-teal-soft">
            <ShieldMark className="h-7 w-7 text-teal" />
            <span className="font-display text-xl font-bold text-white">AuthGuard</span>
          </div>
          <button onClick={out} className="text-sm text-ink-300 hover:text-white md:hidden">Sign out</button>
        </div>

        <nav className="mt-4 flex gap-1 md:mt-8 md:flex-col" aria-label="Main">
          <NavLink to="/" end className={linkClass}>Dashboard</NavLink>
          {user.role === 'admin' ? (
            <>
              <NavLink to="/admin" end className={linkClass}>Threats</NavLink>
              <NavLink to="/admin/customers" className={linkClass}>Customers</NavLink>
              <NavLink to="/admin/tickets" className={linkClass}>Tickets</NavLink>
            </>
          ) : (
            <NavLink to="/support" className={linkClass}>Support</NavLink>
          )}
        </nav>

        <div className="mt-auto hidden border-t border-white/10 pt-4 md:block">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="truncate text-xs text-ink-300">{user.email}</p>
          <button onClick={out} className="mt-3 text-sm font-semibold text-ink-300 hover:text-white">Sign out</button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-6 md:px-10 md:py-9">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
