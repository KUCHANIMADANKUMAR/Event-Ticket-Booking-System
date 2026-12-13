import { useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Ticket,
  User as UserIcon,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { AuthPageMode, UserRole } from '../types/booking';

interface AuthViewProps {
  initialMode?: AuthPageMode;
  onAuthenticated: () => void;
}

export function AuthView({ initialMode = 'register', onAuthenticated }: AuthViewProps) {
  const {
    currentUser,
    loginUser,
    registerUser,
    startGoogleLogin,
    completeSocialAccountSetup,
    logoutUser,
  } = useStore();

  const [mode, setMode] = useState<AuthPageMode>(initialMode);
  const [authHistory, setAuthHistory] = useState<AuthPageMode[]>([]);
  const [registerRole, setRegisterRole] = useState<UserRole>('user');
  const [loginRole, setLoginRole] = useState<UserRole>('user');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [adminCode, setAdminCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const isRegister = mode === 'register';
  const needsSocialSetup = Boolean(currentUser?.needsPasswordSetup);

  const navigateAuthMode = (nextMode: AuthPageMode) => {
    if (nextMode === mode) return;
    setAuthHistory((prev) => [...prev, mode]);
    setMode(nextMode);
    setPassword('');
    setConfirmPassword('');
    setFeedback(null);
  };

  const handleBack = () => {
    setFeedback(null);
    if (needsSocialSetup) {
      logoutUser();
      setMode('login');
      return;
    }
    if (authHistory.length > 0) {
      const previous = authHistory[authHistory.length - 1];
      setAuthHistory((prev) => prev.slice(0, -1));
      setMode(previous);
      setPassword('');
      setConfirmPassword('');
    } else if (mode === 'login') {
      setMode('register');
    } else {
      setMode('login');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (needsSocialSetup && currentUser) {
      const result = completeSocialAccountSetup(
        currentUser.id,
        name || currentUser.name,
        email,
        phone,
        password,
        confirmPassword
      );
      if (result.ok) {
        onAuthenticated();
      } else {
        setFeedback({ type: 'error', text: result.message });
      }
      return;
    }

    if (isRegister) {
      const result = registerUser(
        name,
        email,
        phone,
        password,
        confirmPassword,
        registerRole,
        adminCode
      );
      if (result.ok) {
        // Redirect directly to Sign In screen matching the registered role
        setAuthHistory((prev) => [...prev, 'register']);
        setMode('login');
        setLoginRole(registerRole);
        setPassword('');
        setConfirmPassword('');
        setAdminCode('');
        setFeedback({ type: 'success', text: result.message });
      } else {
        setFeedback({ type: 'error', text: result.message });
      }
      return;
    }

    const result = loginUser(email, password, loginRole);
    if (result.ok) {
      onAuthenticated();
    } else {
      setFeedback({ type: 'error', text: result.message });
    }
  };

  const handleGoogleLogin = () => {
    setFeedback(null);
    const result = startGoogleLogin(loginRole);
    if (!result.ok) {
      setFeedback({ type: 'error', text: result.message });
      return;
    }
    if (result.data && !result.data.needsPasswordSetup) {
      onAuthenticated();
    } else if (result.data) {
      setName(result.data.name);
      setEmail('');
      setPhone('');
      setPassword('');
      setConfirmPassword('');
      setFeedback({ type: 'success', text: result.message });
    }
  };

  const fillDemoAccount = (role: UserRole) => {
    setFeedback(null);
    setLoginRole(role);
    setEmail(role === 'admin' ? 'admin@stagepass.io' : 'rohan@example.com');
    setPassword('Password@123');
  };

  const activeRole = isRegister ? registerRole : loginRole;

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col justify-center py-10 px-4">
      <div className="w-full max-w-md mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        {/* Top Back Button (<-) */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handleBack}
            aria-label="Go back"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1.5 -ml-2 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <span className="text-xs font-semibold uppercase tracking-widest text-slate-500">
            Stagepass
          </span>
        </div>

        {/* Centered Icon + Title */}
        <div className="text-center space-y-2">
          <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto text-slate-900">
            {activeRole === 'admin' && !needsSocialSetup ? (
              <ShieldCheck className="w-5 h-5" />
            ) : (
              <Ticket className="w-5 h-5" />
            )}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-display">
            {needsSocialSetup
              ? 'Complete Email & Password Setup'
              : isRegister
                ? registerRole === 'admin'
                  ? 'Create Admin Account'
                  : 'Create User Account'
                : loginRole === 'admin'
                  ? 'Admin Sign In'
                  : 'Sign in with email'}
          </h1>
          <p className="text-sm text-slate-600">
            {needsSocialSetup
              ? 'Save your email, mobile number, and password to continue to Stagepass.'
              : isRegister
                ? registerRole === 'admin'
                  ? 'Register an administrator account to create and manage events.'
                  : 'Register first, then sign in to explore events and reserve seats.'
                : loginRole === 'admin'
                  ? 'Sign in with your administrator email and password.'
                  : 'Enter your registered email and password to browse and book events.'}
          </p>
        </div>

        {/* Create Account Sections: User Account | Admin Account */}
        {isRegister && !needsSocialSetup && (
          <div
            role="tablist"
            aria-label="Select account creation type"
            className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl"
          >
            <button
              type="button"
              role="tab"
              aria-selected={registerRole === 'user'}
              onClick={() => {
                setRegisterRole('user');
                setFeedback(null);
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                registerRole === 'user'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserIcon className="w-4 h-4" />
              User Account
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={registerRole === 'admin'}
              onClick={() => {
                setRegisterRole('admin');
                setFeedback(null);
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                registerRole === 'admin'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Admin Account
            </button>
          </div>
        )}

        {/* Sign In Sections: User Login | Admin Login */}
        {!isRegister && !needsSocialSetup && (
          <div
            role="tablist"
            aria-label="Select login portal"
            className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl"
          >
            <button
              type="button"
              role="tab"
              aria-selected={loginRole === 'user'}
              onClick={() => {
                setLoginRole('user');
                setPassword('');
                setFeedback(null);
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                loginRole === 'user'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserIcon className="w-4 h-4" />
              User Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={loginRole === 'admin'}
              onClick={() => {
                setLoginRole('admin');
                setPassword('');
                setFeedback(null);
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                loginRole === 'admin'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Admin Login
            </button>
          </div>
        )}

        {/* Quick Demo Helper on Sign In */}
        {!isRegister && !needsSocialSetup && (
          <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-xs">
            <span className="text-slate-600 font-medium">
              {loginRole === 'admin' ? 'Demo Admin Account' : 'Demo User Account'}
            </span>
            <button
              type="button"
              onClick={() => fillDemoAccount(loginRole)}
              className="font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              Fill {loginRole === 'admin' ? 'Admin' : 'User'}
            </button>
          </div>
        )}

        {feedback && (
          <div
            role="alert"
            className={`p-3.5 rounded-lg border text-sm font-medium ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          {(isRegister || needsSocialSetup) && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-slate-700 mb-1">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={registerRole === 'admin' ? 'Ananya Rao' : 'Priya Sharma'}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  activeRole === 'admin' ? 'admin@stagepass.io' : 'you@example.com'
                }
                className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          </div>

          {(isRegister || needsSocialSetup) && (
            <div>
              <label
                htmlFor="auth-phone"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Mobile / Phone Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-mono-tabular focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>
            </div>
          )}

          {isRegister && registerRole === 'admin' && !needsSocialSetup && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="auth-admin-code"
                  className="block text-xs font-medium text-slate-700"
                >
                  Admin Access Code
                </label>
                <button
                  type="button"
                  onClick={() => setAdminCode('STAGEPASS-ADMIN')}
                  className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  Use STAGEPASS-ADMIN
                </button>
              </div>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-admin-code"
                  type="text"
                  required
                  value={adminCode}
                  onChange={(e) => setAdminCode(e.target.value)}
                  placeholder="STAGEPASS-ADMIN"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-mono-tabular focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full pl-10 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {(isRegister || needsSocialSetup) && (
            <div>
              <label
                htmlFor="auth-confirm-password"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer mt-2"
          >
            {needsSocialSetup
              ? 'Save Email & Password'
              : isRegister
                ? registerRole === 'admin'
                  ? 'Register Admin Account & Continue to Sign In'
                  : 'Register User Account & Continue to Sign In'
                : loginRole === 'admin'
                  ? 'Sign In as Admin'
                  : 'Sign In'}
          </button>
        </form>

        {/* Continue with Google only on User Sign In */}
        {!isRegister && !needsSocialSetup && loginRole === 'user' && (
          <div className="space-y-3 pt-1">
            <div className="relative flex items-center justify-center">
              <div className="border-t border-slate-200 w-full" />
              <span className="bg-white px-3 text-xs text-slate-500 whitespace-nowrap">
                Or sign in with
              </span>
              <div className="border-t border-slate-200 w-full" />
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors text-sm font-medium text-slate-800 cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>
          </div>
        )}

        {!needsSocialSetup && (
          <p className="text-sm text-center text-slate-600 pt-2 border-t border-slate-100">
            {isRegister ? 'Already registered?' : 'New user?'}{' '}
            <button
              type="button"
              onClick={() => navigateAuthMode(isRegister ? 'login' : 'register')}
              className="font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              {isRegister ? 'Sign In' : 'Create an Account'}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
