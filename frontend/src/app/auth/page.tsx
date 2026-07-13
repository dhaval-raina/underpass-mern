'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { Loader2, TrafficCone, Eye, EyeOff, Mail, Lock } from 'lucide-react';
import { toast } from 'sonner';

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
      toast.success('Login successful');
      window.location.href = '/';
    } catch {
      toast.error('Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Brand Panel */}
      <div className="relative flex items-center justify-center bg-[#1E1B4B] px-8 py-16 lg:w-1/2 lg:px-16 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.04] pointer-events-none">
          <div className="absolute top-16 left-16 w-72 h-72 border-2 border-white rounded-xl" />
          <div className="absolute bottom-20 right-16 w-56 h-56 border-2 border-white" />
          <div className="absolute top-1/3 right-1/3 w-40 h-40 bg-[#6366F1] rounded-lg" />
          <div className="absolute bottom-1/4 left-1/4 w-28 h-28 border-2 border-[#818CF8] rounded-full" />
          <div className="absolute top-1/2 left-1/5 w-20 h-20 bg-[#10B981] rounded-lg" />
          <div className="absolute top-20 right-1/4 w-16 h-16 border-2 border-white/30 rounded-full" />
        </div>

        <div className="relative z-10 w-full max-w-md">
          <div className="flex flex-col items-center lg:items-start">
            <div className="inline-flex items-center gap-3 mb-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#6366F1]">
                <TrafficCone className="h-7 w-7 text-white" />
              </div>
              <span className="text-3xl font-bold text-white tracking-tight">Underpass</span>
            </div>
            <p className="text-center lg:text-left text-[#818CF8] text-lg leading-relaxed max-w-sm">
              Smart barrier monitoring &amp; control system for modern infrastructure management
            </p>

            <div className="mt-10 space-y-4 w-full max-w-xs">
              {[
                { label: 'Real-time barrier monitoring', desc: 'Live status updates & alerts' },
                { label: 'Automated access control', desc: 'Role-based permission management' },
                { label: 'Analytics & reporting', desc: 'Comprehensive data insights' },
              ].map((feature) => (
                <div key={feature.label} className="flex gap-3">
                  <div className="mt-1.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#10B981]/20">
                    <div className="h-2 w-2 rounded-full bg-[#10B981]" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">{feature.label}</p>
                    <p className="text-xs text-white/50">{feature.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Form Panel */}
      <div className="flex flex-1 items-center justify-center bg-[#F5F3FF] px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-10 text-center">
            <div className="mb-6 flex items-center justify-center gap-2 lg:hidden">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#6366F1]">
                <TrafficCone className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold text-[#1E1B4B]">Underpass</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1E1B4B]">Welcome back</h1>
            <p className="mt-1.5 text-[#6366F1]">Sign in to your account to continue</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium text-[#1E1B4B]">
                Email
              </Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6366F1]" />
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  className={cn(
                    'h-10 pl-10',
                    errors.email &&
                      'border-red-400 focus-visible:border-red-500 aria-invalid:border-destructive'
                  )}
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                />
              </div>
              {errors.email && (
                <p id="email-error" className="text-xs text-red-500" role="alert">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-sm font-medium text-[#1E1B4B]">
                  Password
                </Label>
                <a
                  href="#"
                  className="text-xs font-medium text-[#6366F1] hover:text-[#818CF8] transition-colors cursor-pointer"
                  tabIndex={-1}
                >
                  Forgot password?
                </a>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6366F1]" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  className={cn(
                    'h-10 pl-10 pr-10',
                    errors.password &&
                      'border-red-400 focus-visible:border-red-500 aria-invalid:border-destructive'
                  )}
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#6366F1] transition-colors cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p id="password-error" className="text-xs text-red-500" role="alert">
                  {errors.password}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                id="remember"
                type="checkbox"
                className="h-4 w-4 rounded border-2 border-[#6366F1]/30 text-[#6366F1] focus-visible:ring-2 focus-visible:ring-[#6366F1]/50 cursor-pointer"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              />
              <Label htmlFor="remember" className="text-sm text-gray-600 cursor-pointer">
                Remember me
              </Label>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-10 bg-[#6366F1] hover:bg-[#6366F1]/90 text-white font-medium rounded-lg transition-colors duration-150 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign in'
              )}
            </Button>
          </form>

          <p className="mt-10 text-center text-xs text-gray-400">
            &copy; {new Date().getFullYear()} Underpass. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
