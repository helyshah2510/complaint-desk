'use client';

import { FormEvent, useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import { hasUnreadComment } from '../lib/commentSeen';
import CommentsModal from './CommentsModal';

type Ticket = {
    id: number;
    title: string;
    description: string;
    status: string;
    assigneeName: string | null;
    isEscalated: boolean;
    createdAt: string;
    lastCommentAt: string | null;
    lastCommentAuthorId: number | null;
};

const STEPS = ['open', 'assigned', 'in_progress', 'resolved'];
const FILTERS = ['All', 'Active', 'Resolved'] as const;
type Filter = (typeof FILTERS)[number];

const LABEL: Record<string, string> = {
    open: 'Open',
    assigned: 'Assigned',
    in_progress: 'In Progress',
    resolved: 'Resolved',
    closed: 'Closed',
};

const PILL: Record<string, string> = {
    open: 'border border-rule bg-white',
    assigned: 'bg-shade',
    in_progress: 'bg-amber-100 text-amber-900',
    resolved: 'bg-ledger/10 text-ledger',
    closed: 'bg-ledger text-white',
};

const isDone = (t: Ticket) => ['resolved', 'closed'].includes(t.status);
const isLate = (t: Ticket) => t.isEscalated && !isDone(t);
const day = (date: string) =>
    new Date(date).toLocaleDateString('en-IN', { dateStyle: 'medium' });

// Icon only for now: comments come later
function CommentIcon({
    ticketId,
    unread,
    onClick,
}: {
    ticketId: number;
    unread: boolean;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={`Comments on ticket ${ticketId}`}
            title="Comments"
            className="relative rounded border border-rule bg-white p-2 text-ledger"
        >
            <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            {unread && (
                <span
                    aria-label="New comment"
                    className="absolute -top-1 -right-1 size-2.5 rounded-full bg-red-600 ring-2 ring-white"
                />
            )}
        </button>
    );
}

export default function ClientDashboard({ name }: { name: string }) {
    const [tickets, setTickets] = useState<Ticket[] | null>(null);
    const [error, setError] = useState('');
    const [version, setVersion] = useState(0); // change it to reload
    const [filter, setFilter] = useState<Filter>('All');
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [sending, setSending] = useState(false);
    const [chat, setChat] = useState<Ticket | null>(null);
    const [, setSeenVersion] = useState(0);

    useEffect(() => {
        apiFetch<Ticket[]>('/tickets')
            .then(setTickets)
            .catch((e: Error) => setError(e.message));
    }, [version]);

    async function raise(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setSending(true);
        setError('');
        try {
            await apiFetch('/tickets', 'POST', { title, description });
            setTitle('');
            setDescription('');
            setShowForm(false);
            setSelectedId(null);
            setVersion((v) => v + 1);
        } catch (err) {
            setError((err as Error).message);
        }
        setSending(false);
    }

    const all = [...(tickets ?? [])].reverse(); // newest first
    const active = all.filter((t) => !isDone(t));
    const resolved = all.filter(isDone);
    const list = filter === 'All' ? all : filter === 'Active' ? active : resolved;

    // The tracker shows the clicked ticket, else a late one, else the newest
    const tracked =
        all.find((t) => t.id === selectedId) ??
        active.find(isLate) ??
        active[0] ??
        all[0];
    // a closed ticket has finished every step
    const step = !tracked
        ? 0
        : tracked.status === 'closed'
            ? STEPS.length - 1
            : STEPS.indexOf(tracked.status);

    const input = 'mt-1 w-full rounded border border-rule px-3 py-2 font-normal';

    return (
        <div className="space-y-5">
            <section className="flex flex-wrap items-center justify-between gap-5 rounded-lg border border-rule bg-white p-6">
                <div>
                    <h1 className="text-3xl font-bold">
                        Welcome back, {name.split(' ')[0]}
                    </h1>
                    <p className="mt-1">
                        Track your complaints and see who is working on them.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                    <dl className="flex divide-x divide-rule rounded-lg bg-shade py-2">
                        <div className="px-4">
                            <dt className="text-sm">Active</dt>
                            <dd className="text-2xl font-bold">{active.length}</dd>
                        </div>
                        <div className="px-4">
                            <dt className="text-sm">Resolved</dt>
                            <dd className="text-2xl font-bold text-ledger">
                                {resolved.length}
                            </dd>
                        </div>
                    </dl>
                    <button
                        type="button"
                        aria-expanded={showForm}
                        onClick={() => setShowForm(!showForm)}
                        className="rounded bg-ledger px-5 py-3 font-semibold text-white"
                    >
                        {showForm ? 'Cancel' : '+ Raise a complaint'}
                    </button>
                </div>
            </section>

            {error && (
                <p role="alert" className="text-red-700">
                    {error}
                </p>
            )}

            {showForm && (
                <form
                    onSubmit={raise}
                    className="space-y-3 rounded-lg border border-rule bg-white p-6"
                >
                    <label className="block text-sm font-semibold">
                        Title
                        <input
                            className={input}
                            required
                            maxLength={100}
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                        />
                    </label>
                    <label className="block text-sm font-semibold">
                        What happened?
                        <textarea
                            className={input}
                            required
                            maxLength={1000}
                            rows={3}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                        />
                    </label>
                    <button
                        type="submit"
                        disabled={sending}
                        className="rounded bg-ledger px-5 py-2 font-semibold text-white disabled:opacity-60"
                    >
                        {sending ? 'Sending...' : 'Submit complaint'}
                    </button>
                </form>
            )}

            {tracked && (
                <section className="rounded-lg border border-rule bg-white p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-lg font-bold">
                            <span className="mr-2 font-mono text-sm">#{tracked.id}</span>
                            {tracked.title}
                            {isLate(tracked) && (
                                <span className="ml-3 rounded-full bg-red-100 px-3 py-1 text-xs text-red-800">
                                    Overdue
                                </span>
                            )}
                        </h2>
                        <CommentIcon
                            ticketId={tracked.id}
                            unread={hasUnreadComment(tracked)}
                            onClick={() => setChat(tracked)}
                        />
                    </div>
                    <p className="mt-1 text-sm">{tracked.description}</p>
                    <ol className="mt-4 grid gap-2 sm:grid-cols-4">
                        {STEPS.map((key, index) => {
                            const passed = index < step || isDone(tracked);
                            const current = index === step && !isDone(tracked);
                            return (
                                <li
                                    key={key}
                                    aria-current={current ? 'step' : undefined}
                                    className={`flex items-center gap-3 rounded-lg border p-3 text-sm font-semibold ${current
                                        ? 'border-ledger bg-ledger/10'
                                        : passed
                                            ? 'border-rule'
                                            : 'border-rule bg-shade opacity-60'
                                        }`}
                                >
                                    <span
                                        className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs ${passed || current
                                            ? 'bg-ledger text-white'
                                            : 'border border-rule bg-white'
                                            }`}
                                    >
                                        {passed ? '✓' : index + 1}
                                    </span>
                                    {LABEL[key]}
                                    {key === 'assigned' &&
                                        tracked.assigneeName &&
                                        ` · ${tracked.assigneeName}`}
                                </li>
                            );
                        })}
                    </ol>
                </section>
            )}

            <section>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-xl font-bold">My complaints</h2>
                    <div className="flex gap-2">
                        {FILTERS.map((item) => (
                            <button
                                key={item}
                                type="button"
                                aria-pressed={filter === item}
                                onClick={() => setFilter(item)}
                                className={`rounded-full border px-4 py-1 text-sm font-semibold ${filter === item
                                    ? 'border-ledger bg-ledger text-white'
                                    : 'border-rule bg-white'
                                    }`}
                            >
                                {item}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="overflow-x-auto rounded-lg border border-rule bg-white">
                    <table className="w-full min-w-[640px] text-left text-sm">
                        <thead className="bg-shade">
                            <tr>
                                {['Ticket', 'Complaint', 'Status', 'Assigned to', 'Action'].map(
                                    (heading) => (
                                        <th key={heading} className="px-4 py-3 font-semibold">
                                            {heading}
                                        </th>
                                    ),
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {list.map((t) => (
                                <tr
                                    key={t.id}
                                    className={`border-t border-rule ${t.id === tracked?.id ? 'bg-ledger/5' : ''
                                        }`}
                                >
                                    <td className="px-4 py-3 font-mono">#{t.id}</td>
                                    <td className="px-4 py-3">
                                        <button
                                            type="button"
                                            onClick={() => setSelectedId(t.id)}
                                            className="text-left font-semibold hover:underline"
                                        >
                                            {t.title}
                                        </button>
                                        <span className="block text-xs">
                                            Raised {day(t.createdAt)}
                                            {isLate(t) && (
                                                <strong className="ml-2 text-red-700">Overdue</strong>
                                            )}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span
                                            className={`rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ${PILL[t.status]}`}
                                        >
                                            {LABEL[t.status]}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        {t.assigneeName ?? 'Not assigned yet'}
                                    </td>
                                    <td className="px-4 py-3">
                                        <CommentIcon
                                            ticketId={t.id}
                                            unread={hasUnreadComment(t)}
                                            onClick={() => setChat(t)}
                                        />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {!tickets && !error && <p className="p-4">Loading...</p>}
                    {tickets && list.length === 0 && (
                        <p className="p-4">No complaints here.</p>
                    )}
                </div>
            </section>
            {chat && (
                <CommentsModal
                    ticket={chat}
                    onClose={() => setChat(null)}
                    onSeen={() => setSeenVersion((v) => v + 1)}
                />
            )}
        </div>
    );
}
