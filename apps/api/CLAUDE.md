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

## Running tests

- `npm run test` (unit): there are currently no unit specs (all coverage lives in e2e);
  Jest is configured with `passWithNoTests: true` so this still exits `0`.
- `npm run test:e2e`: hits a real Postgres database — nothing is mocked. Before running it:
  1. `docker compose up -d postgres` (from the repo root; see `docker-compose.yml`).
  2. Ensure `apps/api/.env` has a `DATABASE_URL` pointing at that database (see
     `.env.example`).
  3. `npx prisma migrate deploy` (from `apps/api`) to apply `prisma/migrations/`.
  - Each e2e test registers a fresh user via `randomUUID()`-based emails
    (`test/auth.e2e-spec.ts`, `test/meetings.e2e-spec.ts`), so the suite is safe to re-run
    without resetting the database between runs.
  - Run the whole refactor/test loop from the repo root with
    `npm run test --workspace=api && npm run test:e2e --workspace=api` (or `cd apps/api`
    first) — always re-run both after touching `auth`, `users`, or `meetings` to confirm
    no regression.

## Structure

- `src/` — app module (`AppModule`, just wires up feature modules) + entrypoint (`main.ts`)
- `src/auth/` — token issuance/verification (CQRS) + `JwtAuthGuard` / `@CurrentUser()` shared by other feature modules
- `src/users/` — user persistence (CQRS): create user, find user by email
- `src/meetings/` — meetings CRUD (CQRS)
- `src/recordings/` — recording upload (CQRS), nested under a meeting
- `src/prisma/` — global `PrismaModule` / `PrismaService` (Postgres via `@prisma/adapter-pg`)
- `prisma/schema.prisma` + `prisma/migrations/` — Prisma schema and migrations
- `test/` — e2e tests (Jest config in `test/jest-e2e.json`)

## CQRS pattern

Every feature module (`auth`, `users`, `meetings`) uses `@nestjs/cqrs` instead of calling
Prisma directly from controllers. Controllers never touch `PrismaService` — they only
translate HTTP input into a Command/Query object and dispatch it.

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
`GetMeetingByIdHandler` fetch one and throw `NotFoundException` if it's missing, or if the
caller is neither the owner nor listed in `participants`.

**`recordings`:** `POST /meetings/:meetingId/recordings` (`RecordingsController.upload()`)
accepts a `multipart/form-data` upload via `FileInterceptor('file', ...)`, storing the file
to disk with `multer.diskStorage` (`recordings.storage.ts`, directory configurable via
`RECORDINGS_UPLOAD_DIR`, default `<cwd>/uploads/recordings`) before dispatching an
`UploadRecordingCommand`. `UploadRecordingHandler` is the only place that calls
`prisma.recording.create(...)`; it throws `NotFoundException` if the meeting doesn't exist,
`ForbiddenException` if the caller isn't `meeting.ownerId` (an upload is a write, so unlike
`GetMeetingByIdHandler` it doesn't need to mask existence), and `BadRequestException` for a
disallowed MIME type (`video/*`/`audio/*` only) or a file over `RECORDING_MAX_UPLOAD_SIZE_BYTES`
(default 500MB, capped at Postgres's 32-bit `Int` max since `Recording.size` is an `Int`). The
same default size is also passed to `FileInterceptor`'s `limits.fileSize` as a transport-level
ceiling, so multer stops writing to disk once the hard limit is hit rather than relying solely
on the handler's post-write check. Since multer's interceptor runs before the handler, a
rejected upload's file has already been written to disk — the handler deletes it via `unlink`
before throwing.

## Auth / Users split

`auth` and `users` are independent modules — neither imports the other's module class.
They only share message contracts (Command/Query classes), dispatched through the global
`CommandBus`/`QueryBus`:

- **`users`** owns all `PrismaService.user.*` access: `CreateUserCommand` (throws
  `ConflictException` if the email is taken) and `FindUserByEmailQuery`. Both return a
  `UserRecord` (`{ id, email, passwordHash }`) — an internal shape, never sent over HTTP.
  `users` has no knowledge of bcrypt or JWTs.
- **`auth`** owns credential hashing/verification (`bcrypt`) and JWT issuance/verification
  (`JwtService`, `JwtAuthGuard`). `RegisterHandler` hashes the password, then dispatches
  `CreateUserCommand` via `CommandBus` and signs a token from the returned `UserRecord`.
  `LoginHandler` dispatches `FindUserByEmailQuery` via `QueryBus`, `bcrypt.compare`s the
  result, and signs a token.
- Both modules are imported side-by-side in `AppModule` (not one inside the other); Nest's
  CQRS explorer registers handlers app-wide regardless of which module declared them, so
  `auth`'s handlers can resolve `users`' command/query without a module-level dependency.

## Notes

- Auth (`src/auth`), Users (`src/users`), Prisma/Postgres (`src/prisma`), and meetings
  (`src/meetings`) are wired up — see `docker-compose.yml` for local Postgres and
  `.env.example` for required env vars.
- Routes that require a logged-in user apply `@UseGuards(JwtAuthGuard)` on the controller and
  read the caller via `@CurrentUser()`; `JwtModule` is registered as `global: true` in
  `AuthModule` so any module can inject `JwtService`/use the guard without re-importing it.
- Part of an npm workspaces monorepo; dependencies are installed from the repo root (`npm install` at `/`), not from within this directory.


## Test User
- Login: test@gmail.com
- Password:  Password1!