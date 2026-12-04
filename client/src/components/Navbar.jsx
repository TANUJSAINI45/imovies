import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Film, LogOut, ShieldCheck, Ticket, User, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navClass = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
      isActive
        ? 'bg-rose-600/15 text-rose-400 border border-rose-500/30'
        : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
    }`;

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-rose-600 to-amber-500 flex items-center justify-center shadow-lg shadow-rose-600/25 group-hover:scale-105 transition-transform">
            <Film className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="text-xl font-extrabold tracking-tight text-white">
              i<span className="text-rose-500">Movies</span>
            </span>
            <p className="text-[10px] uppercase tracking-widest text-slate-400 leading-none hidden sm:block">
              Cinema Ticketing
            </p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-2">
          <NavLink to="/" end className={navClass}>
            <Film className="h-4 w-4" />
            Movies
          </NavLink>

          {user && (
            <NavLink to="/profile" className={navClass}>
              <Ticket className="h-4 w-4" />
              My Tickets
            </NavLink>
          )}

          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navClass}>
              <ShieldCheck className="h-4 w-4 text-amber-400" />
              Admin
            </NavLink>
          )}
        </nav>

        {/* Auth Controls */}
        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <Link
                to="/profile"
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 hover:border-slate-700 transition-colors"
              >
                <div className="h-6 w-6 rounded-full bg-rose-600/20 text-rose-400 flex items-center justify-center">
                  <User className="h-3.5 w-3.5" />
                </div>
                <span className="text-sm font-medium text-slate-200">{user.name}</span>
                {user.role === 'admin' && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold uppercase">
                    Admin
                  </span>
                )}
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-200 hover:text-white hover:bg-slate-800 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/25 transition-all"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden p-2 rounded-lg text-slate-300 hover:bg-slate-800"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-800 bg-slate-950 px-4 py-4 space-y-2">
          <NavLink to="/" end className={navClass} onClick={() => setMobileOpen(false)}>
            <Film className="h-4 w-4" />
            Movies
          </NavLink>
          {user && (
            <NavLink to="/profile" className={navClass} onClick={() => setMobileOpen(false)}>
              <Ticket className="h-4 w-4" />
              My Tickets & Watchlist
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navClass} onClick={() => setMobileOpen(false)}>
              <ShieldCheck className="h-4 w-4 text-amber-400" />
              Admin Dashboard
            </NavLink>
          )}
          <div className="pt-2 border-t border-slate-800 flex items-center gap-2">
            {user ? (
              <button
                onClick={handleLogout}
                className="w-full py-2.5 rounded-lg bg-slate-800 text-slate-200 text-sm font-medium flex items-center justify-center gap-2"
              >
                <LogOut className="h-4 w-4" />
                Logout ({user.name})
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2.5 rounded-lg bg-slate-800 text-slate-200 text-sm font-medium"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2.5 rounded-lg bg-rose-600 text-white text-sm font-semibold"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
