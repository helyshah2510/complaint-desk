'use client';

import { useEffect, useRef, useState } from 'react';
import { apiFetch } from '../lib/api';
import { hasUnreadComment } from '../lib/commentSeen';
import CommentsModal from './CommentsModal';

type Ticket = {
    id: number;
    title: string;
    status: string;
    priority: string | null;
    clientName: string | null;
    assigneeId: number | null;
    assigneeName: string | null;
    dueAt: string | null;
    isEscalated: boolean;
    createdAt: string;
    lastCommentAt: string | null;
    lastCommentAuthorId: number | null;
};

type Staff = { id: number; name: string };

type History = {
    id: number;
    action: string;
    newValue: string | null;
    createdAt: string;
};

const ASSIGN_WITHIN_MS = 2 * 60 * 60 * 1000; // 2 hours
const CAPACITY = 5; // target active tickets per staff member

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
const when = (date: string) =>
    new Date(date).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
    });

const select = 'rounded border border-rule bg-white px-2 py-2 text-sm';
const iconButton = 'rounded border border-rule bg-white p-2 text-ledger';

function Icon({ path }: { path: string }) {
    return (
        <svg
            width="16"
            height="16"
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

export default function SeniorDashboard() {
    const [tickets, setTickets] = useState<Ticket[] | null>(null);
    const [staff, setStaff] = useState<Staff[]>([]);
    const [now, setNow] = useState(0); // when the list was loaded
    const [version, setVersion] = useState(0); // change it to reload
    const [error, setError] = useState('');
    const [status, setStatus] = useState('all');
    const [priority, setPriority] = useState('all');
    const [person, setPerson] = useState('all');
    const [popup, setPopup] = useState<{ id: number; rows: History[] } | null>(
        null,
    );
    const dialog = useRef<HTMLDialogElement>(null);

    const [chat, setChat] = useState<Ticket | null>(null);
    const [, setSeenVersion] = useState(0);
    useEffect(() => {
        Promise.all([
            apiFetch<Ticket[]>('/tickets'),
            apiFetch<Staff[]>('/tickets/staff'),
        ])
            .then(([ticketList, staffList]) => {
                setNow(Date.now());
                setTickets(ticketList);
                setStaff(staffList);
            })
            .catch((e: Error) => setError(e.message));
    }, [version]);

    // not assigned in time
    const waitingTooLong = (t: Ticket) =>
        !t.assigneeId && now - new Date(t.createdAt).getTime() > ASSIGN_WITHIN_MS;

    const isOverdue = (t: Ticket) =>
        !isDone(t) &&
        (t.isEscalated ||
            (!!t.dueAt && new Date(t.dueAt).getTime() < now) ||
            waitingTooLong(t));

    const all = tickets ?? [];
    const active = all.filter((t) => !isDone(t));

    // Overdue first, then unassigned, finished last
    const rank = (t: Ticket) =>
        isOverdue(t) ? 0 : isDone(t) ? 3 : t.assigneeId ? 2 : 1;

    const list = all
        .filter((t) => status === 'all' || t.status === status)
        .filter((t) => priority === 'all' || (t.priority ?? 'none') === priority)
        .filter(
            (t) => person === 'all' || String(t.assigneeId ?? 'none') === person,
        )
        .sort((a, b) => rank(a) - rank(b));

    const cards = [
        { label: 'Total open', count: active.length },
        { label: 'Overdue', count: active.filter(isOverdue).length, red: true },
        {
            label: 'High priority',
            count: active.filter((t) => t.priority === 'high').length,
        },
        { label: 'Unassigned', count: active.filter((t) => !t.assigneeId).length },
    ];

    async function assign(id: number, assigneeId: number, newPriority: string) {
        setError('');
        try {
            await apiFetch(`/tickets/${id}/assign`, 'PATCH', {
                assigneeId,
                priority: newPriority,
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

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold">Operations overview</h1>
                <p>See all complaints, assign staff and watch overdue ones.</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {cards.map((card) => (
                    <div
                        key={card.label}
                        className={`rounded-lg border p-4 ${card.red
                            ? 'border-red-300 bg-red-50 text-red-800'
                            : 'border-rule bg-white'
                            }`}
                    >
                        <p className="text-sm">{card.label}</p>
                        <p className="text-3xl font-bold">{card.count}</p>
                    </div>
                ))}
            </div>

            {error && (
                <p role="alert" className="text-red-700">
                    {error}
                </p>
            )}

            <section>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-xl font-bold">All complaints</h2>
                    <div className="flex flex-wrap gap-2">
                        <select
                            aria-label="Filter by status"
                            className={select}
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                        >
                            <option value="all">All statuses</option>
                            {Object.entries(LABEL).map(([value, label]) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
                        <select
                            aria-label="Filter by priority"
                            className={select}
                            value={priority}
                            onChange={(e) => setPriority(e.target.value)}
                        >
                            <option value="all">All priorities</option>
                            <option value="high">High</option>
                            <option value="medium">Medium</option>
                            <option value="low">Low</option>
                            <option value="none">Not set</option>
                        </select>
                        <select
                            aria-label="Filter by staff"
                            className={select}
                            value={person}
                            onChange={(e) => setPerson(e.target.value)}
                        >
                            <option value="all">All staff</option>
                            <option value="none">Unassigned</option>
                            {staff.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto rounded-lg border border-rule bg-white">
                    <table className="w-full min-w-[1040px] text-left text-sm">
                        <thead className="bg-shade">
                            <tr>
                                {[
                                    'Ticket',
                                    'Complaint',
                                    'Raised by',
                                    'Status',
                                    'Due date',
                                    'Priority',
                                    'Assign to',
                                    '',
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
                                <Row
                                    key={`${t.id}-${version}`}
                                    ticket={t}
                                    staff={staff}
                                    overdue={isOverdue(t)}
                                    onAssign={assign}
                                    onHistory={showHistory}
                                    onComments={setChat}
                                />
                            ))}
                        </tbody>
                    </table>
                    {!tickets && !error && <p className="p-4">Loading...</p>}
                    {tickets && list.length === 0 && <p className="p-4">No tickets.</p>}
                </div>
            </section>

            <section>
                <div className="mb-3 flex flex-wrap justify-between gap-2">
                    <h2 className="text-xl font-bold">Support staff workload</h2>
                    <p className="text-sm">Target: {CAPACITY} active tickets</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {staff.map((s) => {
                        const load = active.filter((t) => t.assigneeId === s.id).length;
                        return (
                            <div
                                key={s.id}
                                className="rounded-lg border border-rule bg-white p-4"
                            >
                                <div className="flex justify-between gap-2">
                                    <strong>{s.name}</strong>
                                    <span className="rounded-full bg-shade px-3 text-sm">
                                        {load} / {CAPACITY}
                                    </span>
                                </div>
                                <div className="mt-3 h-2 rounded bg-shade">
                                    <div
                                        className={`h-2 rounded ${load > CAPACITY ? 'bg-red-600' : 'bg-ledger'}`}
                                        style={{
                                            width: `${Math.min(100, (load / CAPACITY) * 100)}%`,
                                        }}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>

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

function Row({
    ticket: t,
    staff,
    overdue,
    onAssign,
    onHistory,
    onComments,
}: {
    ticket: Ticket;
    staff: Staff[];
    overdue: boolean;
    onAssign: (id: number, assigneeId: number, priority: string) => void;
    onHistory: (id: number) => void;
     onComments: (ticket: Ticket) => void;
}) {
    const [assigneeId, setAssigneeId] = useState(String(t.assigneeId ?? ''));
    const [priority, setPriority] = useState(t.priority ?? '');

    // Show the Save button only after a real change
    const changed =
        assigneeId !== String(t.assigneeId ?? '') ||
        priority !== (t.priority ?? '');

    return (
        <tr
            className={
                overdue
                    ? 'bg-red-50 outline-2 -outline-offset-2 outline-red-600'
                    : 'border-t border-rule'
            }
        >
            <td className="px-3 py-3 font-mono">#{t.id}</td>
            <td className="px-3 py-3 font-semibold break-words">{t.title}</td>
            <td className="px-3 py-3">{t.clientName ?? '-'}</td>
            <td className="px-3 py-3">
                <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ${PILL[t.status]}`}
                >
                    {LABEL[t.status]}
                </span>
            </td>
            <td className="px-3 py-3">
                {t.dueAt ? when(t.dueAt) : '-'}
                {overdue && (
                    <strong className="block text-xs text-red-700">Overdue</strong>
                )}
            </td>
            <td className="px-3 py-3">
                {isDone(t) || t.isEscalated ? (
                    <span className="capitalize">{t.priority ?? '-'}</span>
                ) : (
                    <select
                        aria-label={`Priority of ticket ${t.id}`}
                        className={select}
                        value={priority}
                        onChange={(e) => setPriority(e.target.value)}
                    >
                        <option value="" disabled>
                            Set
                        </option>
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>
                    </select>
                )}
            </td>
            <td className="px-3 py-3">
                {isDone(t) ? (
                    (t.assigneeName ?? '-')
                ) : (
                    <select
                        aria-label={`Staff for ticket ${t.id}`}
                        className={select}
                        value={assigneeId}
                        onChange={(e) => setAssigneeId(e.target.value)}
                    >
                        <option value="" disabled>
                            Unassigned
                        </option>
                        {staff.map((s) => (
                            <option key={s.id} value={s.id}>
                                {s.name}
                            </option>
                        ))}
                    </select>
                )}
            </td>
            <td className="py-3">
                {changed && !isDone(t) && (
                    <button
                        type="button"
                        disabled={!assigneeId || !priority}
                        onClick={() => onAssign(t.id, Number(assigneeId), priority)}
                        className="rounded bg-ledger px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"
                    >
                        Save
                    </button>
                )}
            </td>
            <td className="px-3 py-3">
                <div className="flex gap-2">
                    <button
                        type="button"
                        className={`relative ${iconButton}`}
                        aria-label={`Comments on ticket ${t.id}`}
                        title="Comments"
                        onClick={() => onComments(t)}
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
                        onClick={() => onHistory(t.id)}
                    >
                        <Icon path={CLOCK} />
                    </button>
                </div>
            </td>
        </tr>
    );
}