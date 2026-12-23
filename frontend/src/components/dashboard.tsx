'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import ClientDashboard from './ClientDashboard';
import StaffDashboard from './StaffDashboard';
import SeniorDashboard from './SeniorDashboard';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

type Role = 'client' | 'staff' | 'senior';

const HOME_BY_ROLE: Record<Role, string> = {
    client: '/client',
    staff: '/staff',
    senior: '/admin',
};

export default function Dashboard({
    allowed,
    title,
}: {
    allowed: Role;
    title: string;
}) {
    const router = useRouter();
    // name stays null until the backend has confirmed the role
    const [name, setName] = useState<string | null>(null);
    const [error, setError] = useState('');

    useEffect(() => {
        async function checkUser() {
            const token = localStorage.getItem('token');
            if (!token) {
                router.replace('/login');
                return;
            }

            try {
                // Ask the backend who this token belongs to
                const res = await fetch(`${API_URL}/auth/me`, {
                    headers: { Authorization: `Bearer ${token}` },
                });

                if (res.status === 401) {
                    // token is fake or expired
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    router.replace('/login');
                    return;
                }

                if (!res.ok) {
                    setError('Could not check your account.');
                    return;
                }

                const me = await res.json();
                const role = String(me.role).toLowerCase() as Role;
                const home = HOME_BY_ROLE[role];

                if (!home) {
                    setError('Your account has no valid role.');
                    return;
                }

                // Wrong dashboard: send them to their own
                if (role !== allowed) {
                    router.replace(home);
                    return;
                }

                const saved = JSON.parse(localStorage.getItem('user') ?? '{}');
                setName(saved.name ?? 'User');
            } catch {
                setError('Cannot reach the server. Is the backend running?');
            }
        }

        checkUser();
    }, [allowed, router]);

    function logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        router.push('/login');
    }

    if (error) return <p className="p-6 text-red-700">{error}</p>;
    if (name === null) return <p className="p-6">Loading...</p>;

    return (
        <div className="min-h-screen bg-shade text-ink">
            <header className="border-b border-rule bg-white">
                <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4 md:px-10">
                    <div>
                        <strong>Complaint Desk</strong>
                        <span className="block text-sm text-ledger">
                            {name} · {allowed}
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={logout}
                        className="rounded border border-ledger px-4 py-2 font-semibold text-ledger"
                    >
                        Logout
                    </button>
                </div>
            </header>

            <main className="mx-auto w-full max-w-6xl px-6 py-10 md:px-10">
                {allowed === 'client' ? (
                    <ClientDashboard name={name} />
                ) : allowed === 'staff' ? (
                    <StaffDashboard />
                ) : (
                    <SeniorDashboard />
                )}
            </main>
        </div>
    );
}