import { LogOut } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

function BrandLogo() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0 transition-transform duration-200 group-hover:scale-105"
    >
      <path
        d="M5 7.5C5 6.11929 6.11929 5 7.5 5H20.5C21.8807 5 23 6.11929 23 7.5V10.8C21.6193 10.8 20.5 11.9193 20.5 13.3V14.7C20.5 16.0807 21.6193 17.2 23 17.2V20.5C23 21.8807 21.8807 23 20.5 23H7.5C6.11929 23 5 21.8807 5 20.5V17.2C6.38071 17.2 7.5 16.0807 7.5 14.7V13.3C7.5 11.9193 6.38071 10.8 5 10.8V7.5Z"
        fill="#FF5A36"
      />
      <path
        d="M11 10.5V17.5"
        stroke="#0B0B0F"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeDasharray="2 2.5"
      />
      <circle cx="16.5" cy="14" r="1.75" fill="#0B0B0F" />
    </svg>
  );
}

export function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    showToast('Signed out successfully', 'info');
    navigate('/login');
  };

  const segmentedLinkClass = ({ isActive }: { isActive: boolean }) =>
    `relative rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-all duration-200 ${
      isActive
        ? 'bg-zinc-800/90 text-white shadow-sm'
        : 'text-zinc-400 hover:text-zinc-100'
    }`;

  return (
    <header className="sticky top-4 z-40 px-4 sm:px-6">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-2xl border border-zinc-800/80 bg-zinc-950/75 px-5 py-3 backdrop-blur-xl shadow-xl shadow-black/25">
        {/* Left: Custom SVG Logo + Wordmark */}
        <Link to="/" className="flex items-center gap-2.5 text-white group shrink-0">
          <BrandLogo />
          <span className="text-base font-semibold tracking-tight text-white">EventPass</span>
        </Link>

        {/* Center: Minimal Segmented Navigation Links */}
        {isAuthenticated && user ? (
          <nav className="flex items-center rounded-xl border border-zinc-800/70 bg-[#0B0B0F]/80 p-1">
            <NavLink to="/" end className={segmentedLinkClass}>
              {({ isActive }) => (
                <span className="relative flex items-center">
                  Events
                  {isActive && (
                    <span className="absolute -bottom-1.5 left-1/2 h-0.5 w-4 -translate-x-1/2 rounded-full bg-[#FF5A36]" />
                  )}
                </span>
              )}
            </NavLink>

            <NavLink to="/bookings" className={segmentedLinkClass}>
              {({ isActive }) => (
                <span className="relative flex items-center">
                  My Bookings
                  {isActive && (
                    <span className="absolute -bottom-1.5 left-1/2 h-0.5 w-4 -translate-x-1/2 rounded-full bg-[#FF5A36]" />
                  )}
                </span>
              )}
            </NavLink>
          </nav>
        ) : (
          <div />
        )}

        {/* Right: Actions / Auth */}
        {isAuthenticated && user ? (
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="hidden sm:inline-flex items-center rounded-full border border-zinc-800 bg-zinc-900/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              {user.role}
            </span>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800/80 bg-zinc-900/60 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-700 hover:text-white active:scale-95 transition-all cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            <NavLink to="/login" className={segmentedLinkClass}>
              Sign In
            </NavLink>
            <NavLink
              to="/register"
              className="rounded-xl bg-[#FF5A36] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#FF6B4A] transition-colors"
            >
              Get Started
            </NavLink>
          </div>
        )}
      </div>
    </header>
  );
}
