import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { DocumentHead } from '../components/seo/DocumentHead';
import { useAuth } from '../contexts/AuthContext';
import { loginSchema, signUpSchema } from '../lib/validators';

type Mode = 'login' | 'signup';

const COPY = {
  login: {
    title: 'Log in',
    lead: 'Welcome back.',
    submit: 'Log in',
    busy: 'Logging in…',
    switchText: 'New here?',
    switchLink: 'Create an account',
    switchTo: '/signup',
  },
  signup: {
    title: 'Create account',
    lead: 'Save searches and hear first about new listings.',
    submit: 'Create account',
    busy: 'Creating account…',
    switchText: 'Already registered?',
    switchLink: 'Log in',
    switchTo: '/login',
  },
} as const;

export default function Auth({ mode }: { mode: Mode }) {
  const { user, loading, isAdmin, roleLoading, signIn, signUp } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;
  const copy = COPY[mode];

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmEmail, setConfirmEmail] = useState(false);

  if (!loading && user && !confirmEmail) {
    // Wait for the owner check so the owner lands on /admin and customers on the page they came from.
    if (roleLoading) {
      return (
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-accent" aria-label="Signing you in" />
        </div>
      );
    }
    return <Navigate to={isAdmin ? '/admin' : (from ?? '/')} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed =
      mode === 'login'
        ? loginSchema.safeParse({ email, password })
        : signUpSchema.safeParse({ fullName, email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check your details and try again.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signIn(parsed.data.email, parsed.data.password);
      } else {
        const data = parsed.data as { fullName: string; email: string; password: string };
        const active = await signUp(data.fullName, data.email, data.password);
        if (!active) setConfirmEmail(true);
      }
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Something went wrong. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-[calc(100svh-72px)] grid-cols-1 bg-surface lg:grid-cols-2">
      <DocumentHead
        title={`${copy.title} | MoneyEstate`}
        description="Log in or create a MoneyEstate account."
        canonicalPath={mode === 'login' ? '/login' : '/signup'}
      />

      <div className="flex items-center px-4 py-14 sm:px-10 lg:px-16">
        <motion.div
          className="mx-auto w-full max-w-md"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.23, 1, 0.32, 1] }}
        >
          <img src="/logo.png" alt="MoneyEstate" className="mb-8 h-14 w-14 rounded-2xl" />
          {confirmEmail ? (
            <div role="status">
              <h1 className="t-section">Check your email</h1>
              <p className="mt-5 text-lg text-muted">
                We sent a confirmation link to <span className="font-semibold text-ink">{email}</span>.
                Open it to finish creating your account.
              </p>
              <Link to="/login" className="btn btn--secondary mt-8">
                Back to log in
              </Link>
            </div>
          ) : (
            <>
              <h1 className="t-section">{copy.title}</h1>
              <p className="mt-4 text-lg text-muted">{copy.lead}</p>

              {error && (
                <div
                  role="alert"
                  className="mt-8 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
                {mode === 'signup' && (
                  <div>
                    <label htmlFor="auth-name" className="mb-1.5 block text-sm font-semibold text-ink">
                      Full name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      autoComplete="name"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="apple-input min-h-[48px] w-full px-4 text-base text-ink"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="mb-1.5 block text-sm font-semibold text-ink">
                    Email
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="apple-input min-h-[48px] w-full px-4 text-base text-ink"
                  />
                </div>

                <div>
                  <label htmlFor="auth-password" className="mb-1.5 block text-sm font-semibold text-ink">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="apple-input min-h-[48px] w-full px-4 pr-12 text-base text-ink"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition-colors hover:text-ink"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                  {mode === 'signup' && (
                    <p className="mt-1.5 text-sm text-muted">At least 8 characters.</p>
                  )}
                </div>

                <button type="submit" disabled={submitting} className="btn btn--primary min-h-[52px] w-full disabled:cursor-not-allowed disabled:opacity-60">
                  {submitting ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                      {copy.busy}
                    </>
                  ) : (
                    copy.submit
                  )}
                </button>
              </form>

              <p className="mt-8 text-base text-muted">
                {copy.switchText}{' '}
                <Link
                  to={copy.switchTo}
                  state={from ? { from } : undefined}
                  className="font-semibold text-accent underline-offset-4 hover:underline"
                >
                  {copy.switchLink}
                </Link>
              </p>
            </>
          )}
        </motion.div>
      </div>

      <div className="relative hidden overflow-hidden bg-black lg:block">
        <img
          src="/photos/hero.jpg"
          alt=""
          width={960}
          height={540}
          className="absolute inset-0 h-full w-full object-cover object-[40%_50%]"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/20" />
        <p className="absolute inset-x-12 bottom-14 font-display text-4xl leading-[1.1] text-white xl:text-5xl">
          Verified homes, <span className="italic">one trusted</span> advisor.
        </p>
      </div>
    </div>
  );
}
