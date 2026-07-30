# apps/api

Nest.js backend for the video-meetings monorepo.

## Stack

- Nest.js 11, Express platform, TypeScript
- Jest (unit + e2e)
- ESLint (typescript-eslint) + Prettier (`eslint-config-prettier` / `eslint-plugin-prettier`)

## Commands

Run from this directory, or from the repo root with `--workspace=api`.

- `npm run start:dev` — start with watch mode
- `npm run build` — compile to `dist/`
- `npm run start:prod` — run compiled build
- `npm run lint` — ESLint (`--fix`)
- `npm run format` — Prettier write
- `npm run test` / `test:watch` / `test:cov` / `test:e2e`

## Structure

- `src/` — app module, controller, service, entrypoint (`main.ts`)
- `src/auth/` — registration/login (CQRS) + `JwtAuthGuard` / `@CurrentUser()` shared by other feature modules
- `src/meetings/` — meetings CRUD (CQRS)
- `src/prisma/` — global `PrismaModule` / `PrismaService` (Postgres via `@prisma/adapter-pg`)
- `prisma/schema.prisma` + `prisma/migrations/` — Prisma schema and migrations
- `test/` — e2e tests (Jest config in `test/jest-e2e.json`)

## CQRS pattern

Every feature module (`auth`, `meetings`) uses `@nestjs/cqrs` instead of calling Prisma
directly from controllers. Controllers never touch `PrismaService` — they only translate
HTTP input into a Command/Query object and dispatch it.

**Layout per module:**

```
<feature>/
  <feature>.module.ts        # imports CqrsModule; providers = [...CommandHandlers, ...QueryHandlers]
  <feature>.controller.ts    # injects CommandBus + QueryBus, no business logic
  <feature>.types.ts         # plain result interfaces returned to the client
  dto/                       # class-validator request DTOs
  commands/
    <name>.command.ts        # plain class, constructor-only payload (writes)
    handlers/<name>.handler.ts
  queries/
    <name>.query.ts          # plain class, constructor-only payload (reads)
    handlers/<name>.handler.ts
```

**Rules:**

- One command/query per file; one handler per file under `commands/handlers/` or `queries/handlers/`.
- Commands = writes (`RegisterCommand`, `CreateMeetingCommand`). Queries = reads
  (`LoginQuery`, `GetMeetingsQuery`, `GetMeetingByIdQuery`). `LoginQuery` is a query even
  though it's a POST endpoint, since it doesn't mutate state.
- A handler implements `ICommandHandler<TCommand, TResult>` / `IQueryHandler<TQuery, TResult>`,
  is decorated with `@CommandHandler(TCommand)` / `@QueryHandler(TQuery)`, and is the only
  place in the module that talks to `PrismaService`.
- Handlers return a plain result shape from `<feature>.types.ts` (e.g. `AuthResult`,
  `MeetingResult`), never the raw Prisma row — this is how fields like `passwordHash` or
  `ownerId` stay out of API responses.
- Each module declares its own `CommandHandlers` / `QueryHandlers` arrays and spreads them
  into `providers`; `CqrsModule` is imported per-module (it isn't global).
- Controller methods just do
  `return this.commandBus.execute(new XCommand(...))` /
  `return this.queryBus.execute(new XQuery(...))` and return the promise directly.

**Example (`meetings`):** `MeetingsController.create()` builds a `CreateMeetingCommand`
from the validated `CreateMeetingDto` plus `@CurrentUser().sub` (the owner id from the JWT),
and executes it via `CommandBus`. `CreateMeetingHandler` (`@CommandHandler(CreateMeetingCommand)`)
is the only code that calls `prisma.meeting.create(...)`. Reads follow the same shape:
`GetMeetingsQuery`/`GetMeetingsHandler` list a user's meetings, `GetMeetingByIdQuery`/
`GetMeetingByIdHandler` fetch one and throw `NotFoundException` if it's missing or owned
by someone else.

## Notes

- Auth (`src/auth`), Prisma/Postgres (`src/prisma`), and meetings (`src/meetings`) are wired
  up — see `docker-compose.yml` for local Postgres and `.env.example` for required env vars.
- Routes that require a logged-in user apply `@UseGuards(JwtAuthGuard)` on the controller and
  read the caller via `@CurrentUser()`; `JwtModule` is registered as `global: true` in
  `AuthModule` so any module can inject `JwtService`/use the guard without re-importing it.
- Part of an npm workspaces monorepo; dependencies are installed from the repo root (`npm install` at `/`), not from within this directory.
