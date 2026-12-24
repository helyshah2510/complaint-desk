'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

// Which dashboard each role goes to
const HOME_BY_ROLE: Record<string, string> = {
  client: '/client',
  staff: '/staff',
  senior: '/admin',
};

// Made-up demo users. Emails only: never put passwords in code.
const DEMO_USERS = [
  { label: 'Client: Riya Shah', email: 'riya.shah@example.com' },
  { label: 'Staff: Amit Patel', email: 'amit.patel@example.com' },
  { label: 'Senior: Meera Nair', email: 'meera.nair@example.com' },
];

const input =
  'mt-1 w-full rounded border border-rule bg-white px-3 py-2.5 font-normal outline-none focus:border-ledger focus:ring-1 focus:ring-ledger disabled:cursor-not-allowed disabled:bg-shade disabled:opacity-60';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const isLocked = secondsLeft > 0;

  // Countdown timer when locked out
  useEffect(() => {
    if (!isLocked) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setError('');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isLocked]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isLocked) return;

    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);

        if (res.status === 429) {
          // Use Retry-After header from NestJS if available, otherwise default to 60s
          const retryAfter = Number(res.headers.get('Retry-After'));
          setSecondsLeft(retryAfter > 0 ? retryAfter : 60);
        }

        setError([data?.message ?? 'Login failed'].flat().join(', '));
        return;
      }

      const { accessToken, user } = await res.json();
      localStorage.setItem('token', accessToken);
      localStorage.setItem('user', JSON.stringify(user));

      router.push(HOME_BY_ROLE[user.role.toLowerCase()] ?? '/');
    } catch {
      setError('Cannot reach the server. Is the backend running?');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-shade text-ink">
      <header className="border-b border-rule bg-white">
        <div className="mx-auto w-full max-w-6xl px-6 py-4 md:px-10">
          <Link href="/">
            <strong>Complaint Desk</strong>
            <span className="block text-sm text-ledger">
              Crestline Securities
            </span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-10">
        <div className="w-full max-w-md rounded border border-rule bg-white p-8">
          <h1 className="text-2xl font-bold">Sign in to Complaint Desk</h1>
          <p className="mt-1 mb-6 text-sm">
            One login takes you to your Client, Staff or Senior dashboard.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block text-sm font-semibold">
              Email
              <input
                className={input}
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                required
                disabled={isLocked}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label className="block text-sm font-semibold">
              Password
              <input
                className={input}
                type="password"
                placeholder="Enter your 9-character password"
                autoComplete="current-password"
                required
                minLength={9}
                maxLength={9}
                disabled={isLocked}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>

            {error && (
              <p role="alert" className="text-sm text-red-700">
                {error}
                {isLocked && ` (${secondsLeft}s remaining)`}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || isLocked}
              className="w-full rounded bg-ledger py-2.5 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLocked
                ? `Locked (${secondsLeft}s)`
                : loading
                  ? 'Signing in...'
                  : 'Sign in'}
            </button>
          </form>

          <div className="mt-5 rounded bg-shade p-3">
            <p className="mb-2 text-xs font-semibold">
              Demo accounts (click to fill email)
            </p>
            <div className="flex flex-wrap gap-2">
              {DEMO_USERS.map((demo) => (
                <button
                  key={demo.email}
                  type="button"
                  disabled={isLocked}
                  onClick={() => setEmail(demo.email)}
                  className="rounded border border-rule bg-white px-2 py-1 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {demo.label}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-6 border-t border-rule pt-4 text-center text-sm">
            New to Crestline?{' '}
            <Link href="/register" className="font-semibold text-ledger">
              Register
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}