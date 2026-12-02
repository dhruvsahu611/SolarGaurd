import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiSun, FiLogIn, FiUserPlus, FiLogOut, FiUser } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success('Signed out successfully.');
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/90 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Link
          to="/"
          className="group flex items-center gap-3 transition-opacity hover:opacity-95"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 text-amber-800 transition-all duration-200 group-hover:bg-amber-100/80">
            <FiSun className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-lg font-semibold tracking-tight text-slate-900">
              SolarGuard AI
            </span>
            <span className="block text-xs text-slate-500">
              Solar Monitoring & Export Audit
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-2.5">
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
                  location.pathname === '/dashboard'
                    ? 'border-amber-300 bg-amber-100/75 text-amber-950'
                    : 'border-stone-200 bg-stone-50 text-slate-800 hover:bg-stone-100'
                }`}
              >
                <FiUser className="h-4 w-4 text-amber-800" />
                <span>My Profile</span>
                {user?.name ? (
                  <span className="hidden text-xs text-slate-500 sm:inline">
                    ({user.name})
                  </span>
                ) : null}
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-stone-400 hover:bg-stone-50 hover:text-slate-900"
              >
                <FiLogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
                  location.pathname === '/login'
                    ? 'border-amber-300 bg-amber-100/75 text-amber-950'
                    : 'border-stone-200 bg-white text-slate-700 hover:bg-stone-50'
                }`}
              >
                <FiLogIn className="h-4 w-4" />
                <span>Login</span>
              </Link>

              <Link
                to="/register"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
                  location.pathname === '/register'
                    ? 'border-amber-300 bg-amber-100/75 text-amber-950'
                    : 'border-amber-300/90 bg-amber-50 text-amber-950 hover:bg-amber-100/80'
                }`}
              >
                <FiUserPlus className="h-4 w-4" />
                <span>Register</span>
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}