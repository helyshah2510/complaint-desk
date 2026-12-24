import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import * as z from 'zod/v4';

const API_URL = process.env.API_URL ?? 'http://localhost:4000';
const TOKEN = process.env.TICKET_TOKEN;

// One helper for every tool
async function callApi(path) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { Authorization: `Bearer ${TOKEN}` },
  });
  const data = await res.json();

  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
    isError: !res.ok,
  };
}

const ticketInput = z.object({
  ticketId: z.number().int().positive(),
});

serveStdio(() => {
  const server = new McpServer({ name: 'complaint-desk', version: '1.0.0' });

  server.registerTool(
    'list_tickets',
    {
      description: 'List the complaint tickets the logged-in user can see',
      inputSchema: z.object({}),
    },
    () => callApi('/tickets'),
  );

  server.registerTool(
    'get_ticket',
    {
      description: 'Get one ticket with its history',
      inputSchema: ticketInput,
    },
    ({ ticketId }) => callApi(`/tickets/${ticketId}`),
  );

  server.registerTool(
    'get_comments',
    {
      description: 'Get the comments on one ticket',
      inputSchema: ticketInput,
    },
    ({ ticketId }) => callApi(`/tickets/${ticketId}/comments`),
  );

  return server;
});