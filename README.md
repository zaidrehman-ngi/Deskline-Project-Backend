# Deskline API

The backend for Deskline, an internal IT support desk. People raise tickets, agents work on them, and an AI assistant answers questions about a user's own tickets.

Built with NestJS 12, Prisma 7 and PostgreSQL. The frontend is a separate repository: [Deskline-Project-Frontend](https://github.com/zaidrehman-ngi/Deskline-Project-Frontend).

## Live

| What | URL |
|---|---|
| API | https://deskline-project-backend.vercel.app |
| Health check | https://deskline-project-backend.vercel.app/health |
| Swagger | https://deskline-project-backend.vercel.app/api |
| Web app | https://deskline-project-frontend.vercel.app |

The live database holds the seeded sample data, so the [sample users](#sample-users) below work there too.

## What you need

- Node.js 20.19 or newer (22 or 24 recommended)
- PostgreSQL 14 or newer, running locally or hosted
- A Gemini API key for the assistant, from [Google AI Studio](https://aistudio.google.com/apikey). The free tier is enough. Everything except the assistant works without a valid key, but the server needs the variable to be set to start.

## Run it locally

1. Install the packages:

   ```bash
   npm install
   ```

2. Create an empty database, for example `deskline`:

   ```bash
   createdb deskline
   ```

3. Copy the example environment file and fill it in (see [Environment variables](#environment-variables)):

   ```bash
   cp .env.local.example .env.local
   ```

4. Create the tables and generate the Prisma client:

   ```bash
   npx prisma migrate deploy
   npx prisma generate
   ```

5. Fill the database with sample data:

   ```bash
   npx prisma db seed
   ```

   The seed deletes everything in the database first, then adds 7 users, 5 categories, 20 tickets and their comments. Run it again at any time to reset the data.

6. Start the server:

   ```bash
   npm run start:dev
   ```

   The API runs on http://localhost:4000. Check http://localhost:4000/health. It answers with `"status": "ok"` and `"database": "up"` when the database is connected.

## Sample users

Every seeded user has the password `Password123!`.

| Email | Role |
|---|---|
| sara@deskline.test | Admin |
| bilal@deskline.test | Agent |
| hina@deskline.test | Agent |
| usman@deskline.test | Requester |
| ayesha@deskline.test | Requester |
| fahad@deskline.test | Requester |
| maria@deskline.test | Requester |

## Environment variables

| Name | Example | What it is |
|---|---|---|
| `PORT` | `4000` | Port the API listens on |
| `DATABASE_URL` | `postgresql://USER:PASSWORD@localhost:5432/deskline?schema=public` | PostgreSQL connection string |
| `JWT_SECRET` | a long random string | Secret used to sign login tokens. Use a different one in production |
| `JWT_EXPIRES_IN` | `1d` | How long a login token lasts |
| `GEMINI_API_KEY` | | Gemini API key. Lives only here, never in the frontend |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Gemini model used by the assistant |
| `GEMINI_TIMEOUT_MS` | `15000` | How long to wait for the model before answering 504 |
| `GEMINI_MAX_OUTPUT_TOKENS` | `400` | Upper limit on the length of each answer, to cap cost |

There are two environment files, and git ignores both:

| File | Used for | Example to copy |
|---|---|---|
| `.env.local` | Running the API on your machine. The app, Prisma and the seed read it | `.env.local.example` |
| `.env.production` | Running migrations or the seed against the production database from your machine | `.env.production.example` |

On the hosting service the variables are set in its dashboard, not in a file. Variables set there take priority over any file. `PORT` is not in the production file because the host sets it.

## Scripts

| Command | What it does |
|---|---|
| `npm run start:dev` | Start with reload on file changes |
| `npm run build` then `npm run start:prod` | Build to `dist/` and run the built app |
| `npm run db:migrate:prod` | Apply migrations to the production database, using `.env.production` |
| `npm run db:seed:prod` | Reset the production database to the sample data, using `.env.production`. Deletes everything first |
| `npm test` | Run the unit tests |
| `npm run lint` | Check the code with oxlint |
| `npm run format` | Format the code with Prettier |

## Deploy

The live API runs on Vercel as a serverless function, with the database on Neon. Both have free plans that need no card.

1. **Database.** Create a project on [Neon](https://neon.tech) and copy its connection string.

2. **Production env file.** On your machine, copy the example and fill it in. Put the Neon string in `DATABASE_URL` and use a new `JWT_SECRET`:

   ```bash
   cp .env.production.example .env.production
   ```

3. **Tables and sample data.** Run these from your machine. They read `.env.production`, so they change the Neon database, not your local one:

   ```bash
   npm run db:migrate:prod
   npm run db:seed:prod
   ```

   Run `db:migrate:prod` again whenever a new migration is added. Skip the seed if the database holds real data, because it deletes everything first.

4. **Vercel project.** Import this repository on [Vercel](https://vercel.com) and use these settings:

   | Setting | Value |
   |---|---|
   | Framework Preset | NestJS (detected) |
   | Build Command | `npx prisma generate && npm run build` |

   The Prisma client is not in git, so the build must generate it first.

5. **Environment variables.** In the Vercel project settings, add every variable from `.env.production` (`DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN` and the four `GEMINI_*` values), plus this one:

   | Name | Value |
   |---|---|
   | `NODE_OPTIONS` | `--experimental-require-module` |

   NestJS 12 is published as ES modules while this project compiles to CommonJS. Node loads ES modules from CommonJS by default, but Vercel's runtime turns that off, and without this variable every request fails with `ERR_REQUIRE_ESM`.

6. **Deploy and check.** Deploy, then open `/health` on the new URL. It should answer `"database": "up"`. Vercel deploys again on every push to `main`. After changing a variable, redeploy so it takes effect.

Swagger UI loads its CSS and scripts from the jsDelivr CDN (see `src/config/swagger.config.ts`), because Vercel does not bundle the static files of `swagger-ui-dist`.

## API documentation

- **Swagger:** http://localhost:4000/api, or [the live one](https://deskline-project-backend.vercel.app/api), lists every endpoint. Use **Authorize** with a token from `POST /auth/login`.
- **Postman:** import `postman/Deskline.postman_collection.json`. Run "Auth / Login" first, which saves the admin token for the other requests. Each request has tests, so running the whole collection checks the API end to end, including the access checks for each role. The collection changes data (it creates and deletes a ticket and a category, and registers a new user), so run it against seeded data, not real data.

## Roles

| Role | Can do |
|---|---|
| Requester | Raise tickets, see and comment on their own tickets, close their own ticket |
| Agent | Everything a requester can, plus see all tickets, assign tickets to themselves, change status and priority, comment on any ticket |
| Admin | Everything an agent can, plus manage categories and users |

Every route needs a login token except `/auth/login`, `/auth/register` and `/health`. Roles are checked on the server. A requester who asks for someone else's ticket gets 404, so the API does not reveal that the ticket exists.

## The assistant

- `POST /assistant/ask` answers a question using the signed-in user's own tickets. It loads the tickets they raised or are assigned to, using the user id from the token, never from the request, and passes them to the model with the question. Another user's ticket is never sent to the model.
- `POST /assistant/tickets/:id/draft-reply` drafts a reply to a ticket for agents and admins. It does not post anything.
- Failed calls answer 502, slow calls 504, and rate-limited calls 429. Each call logs the user, the token usage and how long it took.

## Project structure

```
prisma/
  schema.prisma      tables: users, categories, tickets, comments
  migrations/        database migrations
  seed.ts            sample data
src/
  auth/              register, login, JWT guard, roles guard, decorators
  users/             user list and roles (admin)
  categories/        categories (admin can change)
  tickets/           tickets with filters, search, sort and pages
  comments/          comments on a ticket
  assistant/         AI assistant and draft replies
  health/            health check
  prisma/            Prisma service used by the modules
  config/            Swagger setup
postman/             Postman collection
```

Unit tests sit next to the code they test, as `*.spec.ts`.
