'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Eye, EyeOff, Mail, Lock } from 'lucide-react';
import { toast } from 'sonner';

/** Underpass arch with a dashed water line. Same mark as the sidebar. */
function LogoMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-6 shrink-0 text-brand" fill="none" aria-hidden>
      <path d="M3 20V11a9 9 0 0 1 18 0v9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M7 20v-8a5 5 0 0 1 10 0v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M2 16.5h20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="2.5 2.5" />
    </svg>
  );
}

function Wordmark() {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark />
      <span className="text-base font-medium leading-none text-foreground">Underpass</span>
    </div>
  );
}

const features = [
  { label: 'Real-time barrier monitoring', desc: 'Live status updates and alerts' },
  { label: 'Automated access control', desc: 'Role-based permission management' },
  { label: 'Analytics and reporting', desc: 'Comprehensive data insights' },
];

export default function AuthPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const { login } = useAuth();
  const router = useRouter();

  const validate = () => {
    const newErrors: { email?: string; password?: string } = {};
    if (!email) newErrors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) newErrors.email = 'Invalid email address';
    if (!password) newErrors.password = 'Password is required';
    else if (password.length < 6) newErrors.password = 'Must be at least 6 characters';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await login(email, password, rememberMe);
      toast.success('Signed in');
      window.location.href = '/';
    } catch {
      toast.error('Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background lg:flex-row">
      {/* Brand panel */}
      <div className="hidden border-r border-border bg-card px-16 py-16 lg:flex lg:w-1/2 lg:items-center lg:justify-center">
        <div className="w-full max-w-md space-y-6">
          <Wordmark />
          <p className="max-w-sm text-sm text-subtle-foreground">
            Barrier monitoring and control for city underpasses
          </p>
          <ul className="max-w-xs space-y-4 pt-4">
            {features.map((feature) => (
              <li key={feature.label} className="flex gap-3">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-muted-foreground/60" aria-hidden />
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-foreground">{feature.label}</p>
                  <p className="text-xs text-muted-foreground">{feature.desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex flex-1 items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Wordmark />
          </div>

          <h1 className="mb-8 text-2xl font-medium leading-tight text-foreground">Sign in to Underpass</h1>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  strokeWidth={1.5}
                />
                <Input
                  id="email"
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  className="h-9 pl-9"
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                />
              </div>
              {errors.email && (
                <p id="email-error" className="text-xs text-destructive" role="alert">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <a
                  href="#"
                  className="cursor-pointer text-xs text-subtle-foreground transition-colors duration-150 ease-ui hover:text-foreground"
                  tabIndex={-1}
                >
                  Forgot password?
                </a>
              </div>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  strokeWidth={1.5}
                />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  className="h-9 pl-9 pr-10"
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground transition-colors duration-150 ease-ui hover:text-foreground"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="size-4" strokeWidth={1.5} /> : <Eye className="size-4" strokeWidth={1.5} />}
                </button>
              </div>
              {errors.password && (
                <p id="password-error" className="text-xs text-destructive" role="alert">
                  {errors.password}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                id="remember"
                type="checkbox"
                className="size-4 cursor-pointer accent-brand"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <Label htmlFor="remember" className="cursor-pointer font-normal text-subtle-foreground">
                Remember me
              </Label>
            </div>

            <Button type="submit" size="lg" disabled={loading} className="w-full">
              {loading && <Loader2 className="animate-spin" strokeWidth={1.5} />}
              {loading ? 'Signing in' : 'Sign in'}
            </Button>
          </form>

          <p className="mt-10 text-center text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} Underpass. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
