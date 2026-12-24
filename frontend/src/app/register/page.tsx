'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

// Which dashboard each role goes to
const HOME_BY_ROLE: Record<string, string> = {
  client: '/client',
  staff: '/staff',
  senior: '/admin',
};

const input =
  'mt-1 w-full rounded border border-rule bg-white px-3 py-2.5 font-normal outline-none focus:border-ledger focus:ring-1 focus:ring-ledger';

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); // stop the browser from reloading the page
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        // NestJS sends one message, or a list of messages
        const message = [data?.message ?? 'Could not create account']
          .flat()
          .join(', ');
        setError(message);
        return;
      }

      const { accessToken, user } = await res.json();
      localStorage.setItem('token', accessToken);
      localStorage.setItem('user', JSON.stringify(user));

      router.push(HOME_BY_ROLE[user.role.toLowerCase()] ?? '/client');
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
          <h1 className="text-2xl font-bold">Create your account</h1>
          <p className="mt-1 mb-6 text-sm">
            Register as a Crestline client to raise and track complaints.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block text-sm font-semibold">
              Full name
              <input
                className={input}
                type="text"
                placeholder="Riya Shah"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>

            <label className="block text-sm font-semibold">
              Email
              <input
                className={input}
                type="email"
                placeholder="riya.shah@example.com"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label className="block text-sm font-semibold">
              Password
              <input
                className={input}
                type="password"
                placeholder="Exactly 9 characters"
                autoComplete="new-password"
                required
                minLength={9}
                maxLength={9}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <span className="mt-1 block text-xs font-normal">
                Must be exactly 9 characters.
              </span>
            </label>

            {error && (
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded bg-ledger py-2.5 font-semibold text-white disabled:opacity-60"
            >
              {loading ? 'Creating...' : 'Create account'}
            </button>
          </form>

          <p className="mt-6 border-t border-rule pt-4 text-center text-sm">
            Already have an account?{' '}
            <Link href="/login" className="font-semibold text-ledger">
              Login
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}