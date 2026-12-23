'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { apiFetch } from '../lib/api';
import { markCommentsSeen } from '../lib/commentSeen';

type Comment = {
  id: number;
  message: string;
  authorName: string;
  authorRole: string;
  createdAt: string;
};

export default function CommentsModal({
  ticket,
  onClose,
  onSeen,
}: {
  ticket: { id: number; status: string };
  onClose: () => void;
  onSeen?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [version, setVersion] = useState(0); // change it to reload
  const onSeenRef = useRef(onSeen);
  useEffect(() => {
    onSeenRef.current = onSeen;
  }, [onSeen]);

  // open the pop-up as soon as it appears
  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    apiFetch<Comment[]>(`/tickets/${ticket.id}/comments`)
      .then((list) => {
        setComments(list);
        const latest = list.at(-1)?.createdAt ?? null;
        markCommentsSeen(ticket.id, latest);
        onSeenRef.current?.();
      })
      .catch((e: Error) => setError(e.message));
  }, [ticket.id, version]);

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      await apiFetch(`/tickets/${ticket.id}/comments`, 'POST', { message });
      setMessage('');
      setVersion((v) => v + 1);
    } catch (err) {
      setError((err as Error).message);
    }
    setSending(false);
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      className="m-auto w-full max-w-md rounded-lg border border-rule p-5 text-ink backdrop:bg-black/40"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold">Comments on #{ticket.id}</h2>
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          className="rounded border border-rule px-3 py-1 text-sm"
        >
          Close
        </button>
      </div>

      <ul className="max-h-72 space-y-3 overflow-y-auto text-sm">
        {comments?.map((c) => (
          <li key={c.id} className="rounded border border-rule bg-shade p-3">
            <strong>{c.authorName}</strong>
            <span className="ml-2 text-xs capitalize">
              {c.authorRole.toLowerCase()}
            </span>
            <p className="break-words whitespace-pre-wrap">{c.message}</p>
            <span className="block text-xs">
              {new Date(c.createdAt).toLocaleString('en-IN', {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </span>
          </li>
        ))}
      </ul>
      {!comments && !error && <p className="text-sm">Loading...</p>}
      {comments?.length === 0 && <p className="text-sm">No comments yet.</p>}
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {ticket.status === 'closed' ? (
        <p className="mt-3 text-sm">This ticket is closed.</p>
      ) : (
        <form onSubmit={send} className="mt-3 space-y-2">
          <textarea
            aria-label="Your comment"
            className="w-full rounded border border-rule px-3 py-2 text-sm"
            rows={3}
            required
            maxLength={1000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <button
            type="submit"
            disabled={sending}
            className="rounded bg-ledger px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {sending ? 'Sending...' : 'Send'}
          </button>
        </form>
      )}
    </dialog>
  );
}