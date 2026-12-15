import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  PieChart,
  TrendingUp,
  Wallet,
} from 'lucide-react';

type AuthMode = 'signin' | 'signup' | 'forgot';

const Auth = () => {
  const { user, loading: authLoading, signIn, signUp, resetPassword, resendConfirmation } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [resetEmailSent, setResetEmailSent] = useState(false);

  if (!authLoading && user) {
    return <Navigate to="/" replace />;
  }

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
    setResetEmailSent(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (mode === 'forgot') {
      setSubmitting(true);
      const { error } = await resetPassword(trimmedEmail);
      setSubmitting(false);
      if (error) {
        setErrorMessage(error.message);
      } else {
        setResetEmailSent(true);
        toast.success('Password reset instructions sent to your email.');
      }
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'signup' && password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    if (mode === 'signin') {
      const { error } = await signIn(trimmedEmail, password);
      setSubmitting(false);
      if (error) {
        setErrorMessage(error.message);
      } else {
        toast.success('Welcome back!');
        navigate('/');
      }
    } else {
      const { error, needsEmailConfirmation } = await signUp(trimmedEmail, password);
      setSubmitting(false);
      if (error) {
        setErrorMessage(error.message);
      } else if (needsEmailConfirmation) {
        setPendingVerificationEmail(trimmedEmail);
        toast.success('Account created! Check your email to confirm.');
      } else {
        toast.success('Account created!');
        navigate('/');
      }
    }
  };

  const handleResendVerification = async () => {
    if (!pendingVerificationEmail) return;
    setSubmitting(true);
    const { error } = await resendConfirmation(pendingVerificationEmail);
    setSubmitting(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success('Verification email resent.');
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-background p-4"
      style={{ background: 'var(--gradient-hero)' }}
    >
      <div className="w-full max-w-md animate-fade-in">
        {/* Original Brand Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2.5 mb-3">
            <div className="w-10 h-10 rounded-lg gradient-gold flex items-center justify-center shadow-gold">
              <Wallet className="w-5 h-5 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-bold font-heading text-gradient-gold">ExpenseTracker</h1>
          </div>
          <p className="text-muted-foreground text-sm">
            Smart personal finance &amp; budget tracking
          </p>
        </div>

        {pendingVerificationEmail ? (
          <Card className="gradient-card border-border/50 shadow-card">
            <CardContent className="p-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-success/10 text-success flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl font-bold font-heading text-foreground">Check your email</h2>
                <p className="text-sm text-muted-foreground">
                  We sent a verification link to{' '}
                  <span className="font-medium text-foreground">{pendingVerificationEmail}</span>.
                  Confirm your email to sign in.
                </p>
              </div>
              <div className="flex flex-col gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResendVerification}
                  disabled={submitting}
                  className="border-primary/30 text-primary hover:bg-primary/10"
                >
                  {submitting ? 'Sending...' : 'Resend verification email'}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setPendingVerificationEmail(null);
                    switchMode('signin');
                  }}
                >
                  Back to Sign In
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="gradient-card border-border/50 shadow-card">
            <CardHeader className="text-center pb-4">
              <CardTitle className="text-xl font-heading text-foreground">
                {mode === 'signin'
                  ? 'Welcome Back'
                  : mode === 'signup'
                  ? 'Create Account'
                  : 'Reset Password'}
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                {mode === 'signin'
                  ? 'Sign in to manage your finances'
                  : mode === 'signup'
                  ? 'Start your financial journey'
                  : 'We will send a reset link to your email'}
              </CardDescription>
            </CardHeader>

            <CardContent>
              {errorMessage && (
                <div
                  role="alert"
                  className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                >
                  {errorMessage}
                </div>
              )}

              {resetEmailSent ? (
                <div className="space-y-4">
                  <div className="rounded-lg border border-success/30 bg-success/10 px-3.5 py-3 text-sm text-success">
                    Reset link sent to <span className="font-medium">{email}</span>. Check your inbox.
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full border-primary/30 text-primary hover:bg-primary/10"
                    onClick={() => switchMode('signin')}
                  >
                    Back to Sign In
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-foreground/80">
                      Email
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="bg-secondary/50 border-border/50 text-foreground placeholder:text-muted-foreground focus:ring-primary"
                    />
                  </div>

                  {mode !== 'forgot' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="password" className="text-foreground/80">
                          Password
                        </Label>
                        {mode === 'signin' && (
                          <button
                            type="button"
                            onClick={() => switchMode('forgot')}
                            className="text-xs text-primary hover:underline"
                          >
                            Forgot password?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <Input
                          id="password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                          placeholder="••••••••"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                          minLength={6}
                          className="bg-secondary/50 border-border/50 text-foreground placeholder:text-muted-foreground focus:ring-primary pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  )}

                  {mode === 'signup' && (
                    <div className="space-y-2">
                      <Label htmlFor="confirm-password" className="text-foreground/80">
                        Confirm Password
                      </Label>
                      <div className="relative">
                        <Input
                          id="confirm-password"
                          type={showConfirmPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="••••••••"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          required
                          minLength={6}
                          className="bg-secondary/50 border-border/50 text-foreground placeholder:text-muted-foreground focus:ring-primary pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((prev) => !prev)}
                          aria-label={
                            showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                          }
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  <Button
                    type="submit"
                    disabled={submitting}
                    className="w-full gradient-gold text-primary-foreground font-semibold hover:opacity-90 transition-opacity shadow-gold"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Please wait...
                      </>
                    ) : mode === 'signin' ? (
                      'Sign In'
                    ) : mode === 'signup' ? (
                      'Create Account'
                    ) : (
                      'Send Reset Link'
                    )}
                  </Button>
                </form>
              )}

              <div className="mt-6 text-center">
                {mode === 'signin' ? (
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    Don&apos;t have an account?{' '}
                    <span className="text-primary font-medium">Create an account</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    Already have an account?{' '}
                    <span className="text-primary font-medium">Sign in</span>
                  </button>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Original 3 Feature Highlights */}
        <div className="mt-8 grid grid-cols-3 gap-4 text-center">
          {[
            { icon: TrendingUp, label: 'Track Trends' },
            { icon: Wallet, label: 'Smart Budget' },
            { icon: PieChart, label: 'Deep Insights' },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="flex flex-col items-center gap-1.5">
              <div className="w-8 h-8 rounded-lg bg-secondary/50 flex items-center justify-center">
                <Icon className="w-4 h-4 text-primary" />
              </div>
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Auth;
