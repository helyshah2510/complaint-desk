import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import * as z from 'zod/v4';

const API_URL = process.env.API_URL ?? 'http://localhost:4000';
const TOKEN = process.env.TICKET_TOKEN;

// One helper for every tool
async function callApi(path, method = 'GET', body) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${TOKEN}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();

  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
    isError: !res.ok,
  };
}

const ticketId = z.number().int().positive();
const text = (max) => z.string().trim().min(1).max(max);

serveStdio(() => {
  const server = new McpServer({ name: 'complaint-desk', version: '1.0.0' });

  // short way to add a tool: name, description, inputs, action
  const tool = (name, description, inputs, run) =>
    server.registerTool(
      name,
      { description, inputSchema: z.object(inputs) },
      run,
    );

  // ---------- READ ----------
  tool('list_tickets', 'List the tickets this user can see', {}, () =>
    callApi('/tickets'),
  );

  tool('get_ticket', 'Get one ticket with its history', { ticketId }, (a) =>
    callApi(`/tickets/${a.ticketId}`),
  );

  tool('get_comments', 'Get the comments on a ticket', { ticketId }, (a) =>
    callApi(`/tickets/${a.ticketId}/comments`),
  );

  tool('list_staff', 'Senior only: list staff and their ids', {}, () =>
    callApi('/tickets/staff'),
  );

  // ---------- WRITE ----------
  tool(
    'create_ticket',
    'Client only: raise a new complaint. Use only when the user asks',
    { title: text(100), description: text(1000) },
    (a) => callApi('/tickets', 'POST', a),
  );

  tool(
    'add_comment',
    'Post a comment the client can see. Use only when the user asks',
    { ticketId, message: text(1000) },
    (a) =>
      callApi(`/tickets/${a.ticketId}/comments`, 'POST', {
        message: a.message,
      }),
  );

  tool(
    'assign_ticket',
    'Senior only: assign a staff member and priority. Use only when the user asks',
    {
      ticketId,
      assigneeId: z.number().int().positive(),
      priority: z.enum(['high', 'medium', 'low']),
    },
    (a) =>
      callApi(`/tickets/${a.ticketId}/assign`, 'PATCH', {
        assigneeId: a.assigneeId,
        priority: a.priority,
      }),
  );

  tool(
    'update_status',
    'Assigned staff only: move to the next status. Closing is final. Use only when the user asks',
    { ticketId, status: z.enum(['in_progress', 'resolved', 'closed']) },
    (a) =>
      callApi(`/tickets/${a.ticketId}/status`, 'PATCH', { status: a.status }),
  );

  return server;
});