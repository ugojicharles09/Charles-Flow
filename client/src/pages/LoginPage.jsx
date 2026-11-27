import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { CharlexFlowLogo } from '../components/CharlexFlowLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, extractErrorMessage } from '../services/api';

export function LoginPage() {
  const { login, demoLogin, claimAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'forgot' | 'admin-setup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminName, setAdminName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [forgotDone, setForgotDone] = useState(false);
  const [adminExists, setAdminExists] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/auth/admin-status')
      .then((res) => setAdminExists(Boolean(res.data?.adminExists)))
      .catch(() => {});
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await login({ email: email.trim(), password });
      toast.success('Welcome back to Charlex Flow.');
      if (data.user.role === 'admin' && !data.business) {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError('Enter your registered email address.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/auth/forgot-password', { email: email.trim() });
      setForgotDone(true);
      toast.info('Password reset request processed.');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaimAdmin = async (e) => {
    e.preventDefault();
    setError('');
    if (!adminName.trim() || !email.trim() || password.length < 8) {
      setError('Name, valid email, and a password of at least 8 characters are required.');
      return;
    }
    setSubmitting(true);
    try {
      await claimAdmin({
        fullName: adminName.trim(),
        email: email.trim(),
        password,
      });
      toast.success('Platform administrator account initialized.');
      navigate('/admin');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    setDemoLoading(true);
    setError('');
    try {
      await demoLogin();
      toast.success('Signed in to Northwind Studio demo workspace.');
      navigate('/dashboard');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-block">
          <CharlexFlowLogo variant="dark" size="lg" />
        </Link>
        <h1 className="mt-6 font-display text-2xl font-bold tracking-tight text-[#101828]">
          {mode === 'forgot'
            ? 'Reset your password'
            : mode === 'admin-setup'
            ? 'Initialize Platform Admin'
            : 'Sign in to your workspace'}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          {mode === 'forgot'
            ? 'Enter your email and we will prepare reset instructions.'
            : mode === 'admin-setup'
            ? 'Create the first platform administrator account for Charlex Flow.'
            : 'Your Business. One Smooth Flow.'}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
          {error && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          {mode === 'login' && (
            <>
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Email address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm text-[#101828] focus:outline-none focus:border-[#3867FF] focus:ring-2 focus:ring-[#3867FF]/15"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-sm font-medium text-slate-700">Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setForgotDone(false);
                        setMode('forgot');
                      }}
                      className="text-xs font-medium text-[#3867FF] hover:text-[#2954E0]"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm text-[#101828] focus:outline-none focus:border-[#3867FF] focus:ring-2 focus:ring-[#3867FF]/15"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-10 rounded-lg bg-[#3867FF] text-white text-sm font-semibold hover:bg-[#2954E0] transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="mt-5 pt-5 border-t border-slate-100 space-y-3">
                <button
                  type="button"
                  onClick={handleDemo}
                  disabled={demoLoading}
                  className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50 text-sm font-medium text-[#101828] hover:bg-slate-100 transition-colors disabled:opacity-60"
                >
                  {demoLoading ? 'Preparing demo workspace...' : 'Explore Demo Workspace'}
                </button>

                {!adminExists && (
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setMode('admin-setup');
                    }}
                    className="w-full h-9 rounded-lg text-xs font-medium text-slate-600 hover:text-[#101828] flex items-center justify-center gap-1.5"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#3867FF]" />
                    First-run Platform Admin Setup
                  </button>
                )}
              </div>
            </>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleForgot} className="space-y-4">
              {forgotDone ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                  If an account matches <span className="font-medium">{email}</span>, password
                  reset instructions have been generated.
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Registered email
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#3867FF]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full h-10 rounded-lg bg-[#3867FF] text-white text-sm font-semibold hover:bg-[#2954E0] transition-colors"
                  >
                    {submitting ? 'Submitting...' : 'Send reset instructions'}
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setMode('login');
                }}
                className="w-full text-center text-sm font-medium text-slate-600 hover:text-[#101828]"
              >
                Back to sign in
              </button>
            </form>
          )}

          {mode === 'admin-setup' && (
            <form onSubmit={handleClaimAdmin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Administrator full name
                </label>
                <input
                  type="text"
                  required
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#3867FF]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Administrator email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@charlexflow.com"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#3867FF]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Password (min 8 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#3867FF]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-10 rounded-lg bg-[#101828] text-white text-sm font-semibold hover:bg-[#1D2939] transition-colors"
              >
                {submitting ? 'Creating admin...' : 'Create Admin Account'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setMode('login');
                }}
                className="w-full text-center text-sm font-medium text-slate-600 hover:text-[#101828]"
              >
                Back to sign in
              </button>
            </form>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-slate-600">
          New to Charlex Flow?{' '}
          <Link to="/register" className="font-semibold text-[#3867FF] hover:text-[#2954E0]">
            Create a free workspace
          </Link>
        </p>
      </div>
    </div>
  );
}
