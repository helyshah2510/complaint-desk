# Client Complaint Desk

A complaint ticketing app for a stock broking firm. Clients raise complaints, seniors assign them, and support staff resolve them.

This is a personal learning project. It uses made-up data only.

## Features

| Role | What they can do |
|---|---|
| Client | Raise a complaint, track its progress, see who is assigned, comment |
| Support staff | See assigned tickets, move their status, comment, view history |
| Senior | See all tickets, assign staff and priority, comment, view history and workload |

- Login is limited to 3 tries, then locked for 1 minute

### Ticket flow

```
open -> assigned -> in_progress -> resolved -> closed
```

- Only a senior can assign a ticket.
- Only the assigned staff member can change its status, one step at a time.
- A closed ticket takes no new comments.

### Overdue rules

| Priority | Due after ticket is raised |
|---|---|
| High | 4 hours |
| Medium | 24 hours |
| Low | 48 hours |

A scheduled job runs every minute. A late ticket is escalated and its priority becomes high. A ticket left unassigned for 2 hours shows as overdue on the senior dashboard.

## Tech stack

- **Frontend:** Next.js (App Router), Tailwind CSS v4
- **Backend:** NestJS, TypeORM, PostgreSQL
- **Auth:** JWT, bcryptjs, role guards
- **AI integration:** Model Context Protocol (MCP) server
- **CI:** GitHub Actions

## MCP server

The `mcp/` folder lets an AI app, such as Claude Desktop, work with the tickets in plain language.

- **Read:** `list_tickets`, `get_ticket`, `get_comments`, `list_staff`
- **Write:** `create_ticket`, `add_comment`, `assign_ticket`, `update_status`

The MCP server never touches the database directly. It calls the API with one user's token, so the AI can do no more than that user.

## Run it locally

You need Node.js 22.19 or newer and PostgreSQL.

### 1. Backend (port 4000)

```bash
cd backend
npm install
```

Create a `.env` file with your `DATABASE_URL` and JWT secret. Run the database migrations, then start:

```bash
npm run start:dev
```

API docs (Swagger): http://localhost:4000/api

### 2. Frontend (port 3000)

```bash
cd frontend
npm install
npm run dev
```

The frontend calls `http://localhost:4000` unless you set `NEXT_PUBLIC_API_URL`.

### 3. MCP server (optional)

```bash
cd mcp
npm install
```

Add this to your Claude Desktop config, using your own path and a login token:

```json
{
  "mcpServers": {
    "complaint-desk": {
      "command": "node",
      "args": ["/full/path/to/mcp/server.js"],
      "env": { "TICKET_TOKEN": "your-token" }
    }
  }
}
```

The backend must be running.

## Known limitations

- No automated tests yet
- Not deployed
- Login token is stored in `localStorage`
- The first senior account is created in the database
- A role change needs a new login
- The scheduled job stops if the server sleeps
- The MCP token has to be replaced when it expires

## What I would add next

- Automated tests for permissions and ticket rules
- A deployment pipeline
- Live updates for new comments
