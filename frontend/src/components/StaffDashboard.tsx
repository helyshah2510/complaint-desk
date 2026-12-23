'use client';

import { useEffect, useRef, useState } from 'react';
import { apiFetch } from '../lib/api';
import { hasUnreadComment } from '../lib/commentSeen';
import CommentsModal from './CommentsModal';

type Ticket = {
    id: number;
    title: string;
    description: string;
    status: string;
    priority: string | null;
    clientName: string | null;
    dueAt: string | null;
    isEscalated: boolean;
    createdAt: string;
    lastCommentAt: string | null;
    lastCommentAuthorId: number | null;
};

type History = {
    id: number;
    action: string;
    newValue: string | null;
    createdAt: string;
};

const LABEL: Record<string, string> = {
    assigned: 'Assigned',
    in_progress: 'In Progress',
    resolved: 'Resolved',
    closed: 'Closed',
};

const NEXT_STATUS: Record<string, string> = {
    assigned: 'in_progress',
    in_progress: 'resolved',
    resolved: 'closed',
};

const PILL: Record<string, string> = {
    assigned: 'bg-shade',
    in_progress: 'bg-amber-100 text-amber-900',
    resolved: 'bg-ledger/10 text-ledger',
    closed: 'bg-ledger text-white',
};

const isDone = (t: Ticket) => ['resolved', 'closed'].includes(t.status);
const when = (date: string) =>
    new Date(date).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
    });

const iconButton = 'rounded border border-rule bg-white p-2 text-ledger';

function Icon({ path }: { path: string }) {
    return (
        <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d={path} />
        </svg>
    );
}

const COMMENT = 'M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z';
const CLOCK = 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2';

export default function StaffDashboard() {
    const [tickets, setTickets] = useState<Ticket[] | null>(null);
    const [now, setNow] = useState(0); // when the list was loaded
    const [version, setVersion] = useState(0); // change it to reload
    const [error, setError] = useState('');
    const [filter, setFilter] = useState('all');
    const [popup, setPopup] = useState<{ id: number; rows: History[] } | null>(
        null,
    );
    const dialog = useRef<HTMLDialogElement>(null);
    const [chat, setChat] = useState<Ticket | null>(null);
    const [, setSeenVersion] = useState(0);

    useEffect(() => {
        apiFetch<Ticket[]>('/tickets')
            .then((data) => {
                setNow(Date.now());
                setTickets(data);
            })
            .catch((e: Error) => setError(e.message));
    }, [version]);

    const isOverdue = (t: Ticket) =>
        !isDone(t) &&
        (t.isEscalated || (!!t.dueAt && new Date(t.dueAt).getTime() < now));

    // Overdue first, finished last
    const rank = (t: Ticket) => (isOverdue(t) ? 0 : isDone(t) ? 2 : 1);
    const all = [...(tickets ?? [])].sort((a, b) => rank(a) - rank(b));
    const list = filter === 'all' ? all : all.filter((t) => t.status === filter);
    const cards = [
        {
            label: 'Overdue & escalated',
            count: all.filter(isOverdue).length,
            style: 'border-red-300 bg-red-50 text-red-800',
        },
        {
            label: 'In progress',
            count: all.filter((t) => t.status === 'in_progress').length,
            style: 'border-rule bg-white text-ink',
        },
        {
            label: 'Resolved',
            count: all.filter(isDone).length,
            style: 'border-rule bg-white text-ledger',
        },
    ];

    async function moveStatus(t: Ticket) {
        setError('');
        try {
            await apiFetch(`/tickets/${t.id}/status`, 'PATCH', {
                status: NEXT_STATUS[t.status],
            });
            setVersion((v) => v + 1);
        } catch (e) {
            setError((e as Error).message);
        }
    }

    async function showHistory(id: number) {
        setError('');
        try {
            const data = await apiFetch<{ history: History[] }>(`/tickets/${id}`);
            setPopup({ id, rows: data.history });
            dialog.current?.showModal();
        } catch (e) {
            setError((e as Error).message);
        }
    }

    const actions = (t: Ticket) => (
        <div className="flex items-center gap-2">
            {NEXT_STATUS[t.status] && (
                <button
                    type="button"
                    onClick={() => moveStatus(t)}
                    className="rounded bg-ledger px-3 py-2 text-xs font-semibold whitespace-nowrap text-white"
                >
                    Mark as {LABEL[NEXT_STATUS[t.status]]}
                </button>
            )}
            <button
                type="button"
                className={`relative ${iconButton}`}
                aria-label={`Comments on ticket ${t.id}`}
                title="Comments"
                onClick={() => setChat(t)}
            >
                <Icon path={COMMENT} />
                {hasUnreadComment(t) && (
                    <span
                        aria-label="New comment"
                        className="absolute -top-1 -right-1 size-2.5 rounded-full bg-red-600 ring-2 ring-white"
                    />
                )}
            </button>
            <button
                type="button"
                className={iconButton}
                aria-label={`History of ticket ${t.id}`}
                title="History"
                onClick={() => showHistory(t.id)}
            >
                <Icon path={CLOCK} />
            </button>
        </div>
    );

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-3xl font-bold">Assigned to me</h1>
                    <p>Overdue complaints are at the top.</p>
                </div>
                <label className="text-sm font-semibold">
                    Filter by status
                    <select
                        className="ml-2 rounded border border-rule bg-white px-3 py-2 font-normal"
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                    >
                        <option value="all">All statuses</option>
                        {Object.entries(LABEL).map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
                {cards.map((card) => (
                    <div
                        key={card.label}
                        className={`rounded-lg border p-4 ${card.style}`}
                    >
                        <p className="text-sm">{card.label}</p>
                        <p className="text-xl font-bold">
                            {card.count} {card.count === 1 ? 'ticket' : 'tickets'}
                        </p>
                    </div>
                ))}
            </div>

            {error && (
                <p role="alert" className="text-red-700">
                    {error}
                </p>
            )}

            <div className="overflow-x-auto rounded-lg border border-rule bg-white">
                <table className="w-full min-w-[900px] text-left text-sm">
                    <thead className="bg-shade">
                        <tr>
                            {[
                                'Ticket',
                                'Complaint',
                                'Client',
                                'Status',
                                'Priority',
                                'Due',
                                'Action',
                            ].map((heading) => (
                                <th key={heading} className="px-3 py-3 font-semibold">
                                    {heading}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {list.map((t) => (
                            <tr
                                key={t.id}
                                className={
                                    isOverdue(t)
                                        ? 'bg-red-50 outline-2 -outline-offset-2 outline-red-600'
                                        : 'border-t border-rule'
                                }
                            >
                                <td className="px-3 py-3 font-mono">#{t.id}</td>
                                <td className="px-3 py-3">
                                    <span className="font-semibold">{t.title}</span>
                                    <span className="block max-w-xs text-xs break-words">
                                        {t.description}
                                    </span>
                                </td>
                                <td className="px-3 py-3">{t.clientName ?? '-'}</td>
                                <td className="px-3 py-3">
                                    <span
                                        className={`rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ${PILL[t.status]}`}
                                    >
                                        {LABEL[t.status]}
                                    </span>
                                </td>
                                <td className="px-3 py-3 capitalize">{t.priority}</td>
                                <td className="px-3 py-3">
                                    {t.dueAt ? when(t.dueAt) : '-'}
                                    {isOverdue(t) && (
                                        <strong className="block text-xs text-red-700">
                                            Overdue
                                        </strong>
                                    )}
                                </td>
                                <td className="px-3 py-3">{actions(t)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {!tickets && !error && <p className="p-4">Loading...</p>}
                {tickets && list.length === 0 && <p className="p-4">No tickets.</p>}
            </div>

            {/* The history pop-up. Esc also closes it */}
            <dialog
                ref={dialog}
                className="m-auto w-full max-w-md rounded-lg border border-rule p-5 text-ink backdrop:bg-black/40"
            >
                <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-lg font-bold">History of #{popup?.id}</h2>
                    <button
                        type="button"
                        onClick={() => dialog.current?.close()}
                        className="rounded border border-rule px-3 py-1 text-sm"
                    >
                        Close
                    </button>
                </div>
                <ol className="space-y-3 border-l-2 border-rule pl-4 text-sm">
                    {popup?.rows.map((row) => (
                        <li key={row.id}>
                            <strong className="capitalize">
                                {row.action.replaceAll('_', ' ')}
                            </strong>
                            {row.newValue && `: ${row.newValue.replaceAll('_', ' ')}`}
                            <span className="block text-xs">{when(row.createdAt)}</span>
                        </li>
                    ))}
                </ol>
            </dialog>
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