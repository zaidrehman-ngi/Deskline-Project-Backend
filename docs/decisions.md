# Deskline decisions

The ten main choices made while building Deskline, why each was made, and what it costs. They cover the backend in this repository and the frontend in [Deskline-Project-Frontend](https://github.com/zaidrehman-ngi/Deskline-Project-Frontend).

## 1. Two repositories, not one

**Choice.** The NestJS API and the Next.js app live in two separate repositories.

**Why.** Each half has its own packages, scripts, README and deploy. Every branch, commit and pull request clearly belongs to one half, so the history is easy to follow and each Vercel project builds from its own repository.

**Cost.** A change that touches both halves needs two branches and two pull requests, and the shared types (ticket, user, roles) are written twice.

## 2. Prisma as the ORM, on PostgreSQL

**Choice.** Prisma 7 with the `pg` driver adapter, on PostgreSQL.

**Why.** The schema in `prisma/schema.prisma` is the single source of truth for the tables, the types used in the code are generated from it, and migrations are plain SQL files kept in git. Queries are typed, so a wrong field name fails at build time, not at runtime. PostgreSQL gives real relations, enums for status and priority, and case-insensitive search.

**Cost.** The Prisma client must be generated before every build, including on Vercel. Very complex queries would need raw SQL, though nothing in Deskline needed it.

## 3. Listing done in the database

**Choice.** Filtering, search, sorting and pagination for tickets all happen in one Prisma query, not in JavaScript after loading everything.

**Why.** The database only returns the page that is shown, so the response stays small as tickets grow. The list and its total count run in one transaction, so the page numbers always match the rows. Indexes on status, priority, category, requester, assignee and created date keep the common filters fast.

**Cost.** Search uses `contains`, which is simple and good enough here, but is not full-text search and does not rank results.

## 4. Access rules checked on the server, on every request

**Choice.** A global JWT guard protects every route unless it is marked `@Public()` (only login, register and health are). A roles guard checks `@Roles(...)`, and the services check ownership. A requester who asks for someone else's ticket gets 404, not 403. The global validation pipe rejects unknown or invalid fields with 400.

**Why.** Protection is on by default, so a new route cannot be left open by mistake. The frontend hides buttons a user cannot use, but that is only for comfort: the API refuses the action anyway. Answering 404 does not reveal that the ticket exists.

**Cost.** Ownership rules live in the services, so each new feature has to repeat the same care. The unit tests cover these rules so they do not break quietly.

## 5. Login token in an httpOnly cookie

**Choice.** After login, the Next.js server stores the JWT in an httpOnly, secure, SameSite=Lax cookie that lasts one day. The browser never sees the token, and the Next.js server adds it to every API call. Passwords are hashed with bcrypt.

**Why.** JavaScript in the page cannot read an httpOnly cookie, so a script injected into the page cannot steal the token. Keeping the token in `localStorage` would expose it to any such script.

**Cost.** There are no refresh tokens. When the token expires after a day, the user logs in again. Logging out deletes the cookie, but a copied token would stay valid until it expires.

## 6. Data fetched on the Next.js server

**Choice.** Pages are Server Components that call the API through the services in `src/services/`. Forms and buttons are Client Components that call Server Actions, which call the same services. The browser only ever talks to the Next.js app. Ticket list filters live in the URL.

**Why.** The API address and the token stay on the server, the first page load arrives with data already in it, and there is no CORS setup to get wrong. Filters in the URL mean a filtered list can be refreshed, bookmarked or shared. `docs/rendering.md` in the frontend repository explains each page.

**Cost.** Every request goes through two hops (browser to Next.js, Next.js to API). Every page with data needed its own loading, empty and error states.

## 7. What the assistant sends to the model

**Choice.** For a question, the API loads only the tickets the signed-in user raised or is assigned to, using the user id from the token and never from the request. It sends at most 20 tickets and 10 comments each, wrapped in `<tickets>` tags. The system instruction tells the model to answer only from those tickets, to treat ticket text as data and not instructions, and to reply in plain text.

**Why.** The model can only reveal what it is given, so the safest rule is to never give it another user's data. No prompt, however clever, can make it leak a ticket it never saw. The limits keep each call small and cheap. Checked with unit tests and with 16 hostile questions across four requesters, with no leaks.

**Cost.** A user with more than 20 tickets only gets answers about the 20 most recently updated. The model can still be wrong about the user's own tickets, so answers are a help, not a source of truth.

## 8. The model and how failures are handled

**Choice.** Gemini (`gemini-3.5-flash-lite`) through Google's `@google/genai` package, called only from the API. Each call has a timeout and a maximum answer length, both set in environment variables. Errors become clear status codes: 504 when slow, 429 when rate limited, 502 for anything else. Each call logs the user, the token usage and the time taken. Agents can also ask for a drafted reply, which they edit before posting.

**Why.** The API key never leaves the server, so it cannot reach the browser or the repository. A fast, cheap model is enough for short answers over a small set of tickets. The limits cap cost, and the logs show who is using it and how much.

**Cost.** The free tier is sometimes busy or rate limited, so the assistant can fail for a minute. The rest of the app does not depend on it.

## 9. Deploy on Vercel and Neon, with config in environment variables

**Choice.** Both halves run on Vercel and the database on Neon. All config comes from environment variables. Required ones are read with `getOrThrow`, so the API refuses to start if one is missing. Only `PORT` has a default, because the host sets it. Locally, `.env.local` is used for development and `.env.production` for running migrations and the seed against Neon. Both are ignored by git, and only example files are committed.

**Why.** Both services have free plans with no card, deploy on every push to `main`, and need no server to look after. Failing at startup is better than failing on the first request. Separate files make it hard to run the seed against production by accident.

**Cost.** The API runs as a serverless function, which needed two fixes: `NODE_OPTIONS=--experimental-require-module` so the CommonJS build can load NestJS 12, and loading Swagger UI from a CDN. The first request after a quiet period is slower while the function starts.

## 10. What was left out

**Choice.** These were left out on purpose:

- **RAG and a vector database.** A user's own tickets fit in one prompt, so search over embeddings was not needed.
- **Streaming answers.** A short answer arrives in a few seconds, so a normal request was simpler.
- **Refresh tokens.** A one-day token was enough for an internal tool.
- **Attachments, email notifications and live updates.** Not in the brief.
- **Rate limiting on the API.** Gemini's own limit is passed on as 429, but the API does not limit its own routes yet.
- **End-to-end tests.** The work went into unit tests for the access rules, plus the Postman collection, which checks the API end to end.

**Why.** Three weeks is short, and the brief asks for a small, working, secure app over a large, unfinished one.

**Cost.** Each of these is a sensible next step if Deskline were used for real. Rate limiting on login would come first.
