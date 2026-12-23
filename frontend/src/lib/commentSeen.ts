type CommentMeta = {
  id: number;
  lastCommentAt?: string | null;
  lastCommentAuthorId?: number | null;
};

function getCurrentUserId(): number | null {
  try {
    const raw = localStorage.getItem('user');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { id?: number };
    return typeof parsed.id === 'number' ? parsed.id : null;
  } catch {
    return null;
  }
}

export function hasUnreadComment(ticket: CommentMeta): boolean {
  if (!ticket.lastCommentAt || !ticket.lastCommentAuthorId) return false;
  const userId = getCurrentUserId();
  if (!userId || ticket.lastCommentAuthorId === userId) return false;

  const seenAt = Number(
    localStorage.getItem(`comment_seen_${userId}_${ticket.id}`) ?? 0,
  );
  return new Date(ticket.lastCommentAt).getTime() > seenAt;
}

export function markCommentsSeen(
  ticketId: number,
  latestAt?: string | null,
): void {
  const userId = getCurrentUserId();
  if (!userId) return;
  const ts = latestAt ? new Date(latestAt).getTime() : Date.now();
  localStorage.setItem(`comment_seen_${userId}_${ticketId}`, String(ts));
}
