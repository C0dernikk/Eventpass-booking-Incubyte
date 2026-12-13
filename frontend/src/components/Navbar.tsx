import { CalendarDays, LogOut, PlusCircle, ShieldCheck, Ticket, User } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface NavbarProps {
  onCreateEventClick?: () => void;
}

export function Navbar({ onCreateEventClick }: NavbarProps) {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    showToast('Signed out successfully', 'info');
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 text-white group">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/20">
            <Ticket className="h-5 w-5 text-white" />
          </span>
          <div>
            <span className="text-lg font-bold tracking-tight">EventPass</span>
            <span className="hidden sm:block text-[11px] text-slate-400 leading-none">
              Ticket Booking System
            </span>
          </div>
        </Link>

        {isAuthenticated && user ? (
          <nav className="flex items-center gap-2 sm:gap-3">
            <NavLink to="/" end className={navLinkClass}>
              <CalendarDays className="h-4 w-4" />
              <span className="hidden sm:inline">Events</span>
            </NavLink>

            <NavLink to="/bookings" className={navLinkClass}>
              <Ticket className="h-4 w-4" />
              <span className="hidden sm:inline">My Bookings</span>
            </NavLink>

            {isAdmin && onCreateEventClick && (
              <button
                type="button"
                onClick={onCreateEventClick}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 transition-colors cursor-pointer"
              >
                <PlusCircle className="h-4 w-4" />
                <span className="hidden md:inline">Create Event</span>
              </button>
            )}

            <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-300">
              {isAdmin ? (
                <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <User className="h-3.5 w-3.5 text-sky-400" />
              )}
              <span>{user.role}</span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-3 py-2 text-sm font-medium text-slate-300 hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200 transition-colors cursor-pointer"
              title="Logout"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </nav>
        ) : (
          <div className="flex items-center gap-2">
            <NavLink to="/login" className={navLinkClass}>
              Sign In
            </NavLink>
            <NavLink
              to="/register"
              className="rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors"
            >
              Create Account
            </NavLink>
          </div>
        )}
      </div>
    </header>
  );
}
