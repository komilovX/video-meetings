# API Reference

REST API exposed by the `api` app. All request/response bodies are JSON.

Base URL (local dev): `http://localhost:3001` (see `PORT` in `.env`).

Every endpoint below is covered by an e2e spec under `test/` (`auth.e2e-spec.ts`,
`meetings.e2e-spec.ts`) that exercises it against a real Postgres database — see
[Running tests](README.md#run-tests) for how to run them.

## Modules

| Module     | HTTP surface                                           | Notes                                                                                                                           |
| ---------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `auth`     | `POST /auth/register`, `POST /auth/login`              | Issues/verifies JWTs. See [Auth / Users split](CLAUDE.md#auth--users-split).                                                    |
| `users`    | none                                                   | Internal CQRS module — user persistence only, reached from `auth` via `CommandBus`/`QueryBus`, never called directly over HTTP. |
| `meetings` | `POST /meetings`, `GET /meetings`, `GET /meetings/:id` | All routes require authentication.                                                                                              |

## Authentication

`POST /auth/register` and `POST /auth/login` return a JWT `accessToken` (15 minutes
lifetime). Send it on every protected request:

```
Authorization: Bearer <accessToken>
```

Requests with a missing, malformed, or expired/invalid token get `401 Unauthorized`
from `JwtAuthGuard` before reaching the controller.

### Error shape

Errors follow Nest's default exception filter format:

```json
{
  "statusCode": 400,
  "message": "Validation or business-rule message(s)",
  "error": "Bad Request"
}
```

`message` is a string for most errors and an array of strings for `class-validator`
failures (one entry per invalid field).

---

## Auth

### `POST /auth/register`

Creates a user and returns an access token. Delegates the actual write to the
`users` module (`CreateUserCommand`); `auth` hashes the password before dispatching it.

**Body**

| Field      | Type     | Rules        |
| ---------- | -------- | ------------ |
| `email`    | `string` | valid email  |
| `password` | `string` | min length 8 |

```json
{ "email": "alice@example.com", "password": "Str0ngP@ssword!" }
```

**Responses**

| Status | When                                                                          |
| ------ | ----------------------------------------------------------------------------- |
| `201`  | `{ "accessToken": "<jwt>" }`                                                  |
| `400`  | body fails validation (invalid email, missing/short password, unknown fields) |
| `409`  | `email` is already registered                                                 |

### `POST /auth/login`

Verifies credentials and returns a fresh access token. Never creates a user.
Implemented as a query (`LoginQuery`) since it has no side effects — it fetches the
user via `FindUserByEmailQuery` against `users`, then `bcrypt.compare`s the password.

**Body**

| Field      | Type     | Rules       |
| ---------- | -------- | ----------- |
| `email`    | `string` | valid email |
| `password` | `string` | non-empty   |

```json
{ "email": "alice@example.com", "password": "Str0ngP@ssword!" }
```

**Responses**

| Status | When                                               |
| ------ | -------------------------------------------------- |
| `200`  | `{ "accessToken": "<jwt>" }`                       |
| `400`  | body fails validation                              |
| `401`  | no user with that email, or password doesn't match |

---

## Meetings

All routes require `Authorization: Bearer <accessToken>`. A meeting's `ownerId` is
always the caller's user id (`sub` from the JWT) — there is no way to create or read
another user's meeting through this API.

### `POST /meetings`

Creates a meeting owned by the caller.

**Body**

| Field          | Type       | Rules                    |
| -------------- | ---------- | ------------------------ |
| `title`        | `string`   | min length 1             |
| `date`         | `string`   | ISO 8601 date string     |
| `participants` | `string[]` | each entry a valid email |

```json
{
  "title": "Sprint Planning",
  "date": "2026-08-05T10:00:00.000Z",
  "participants": ["alice@example.com", "bob@example.com"]
}
```

**Responses**

| Status | When                                |
| ------ | ----------------------------------- |
| `201`  | created `Meeting` (see shape below) |
| `400`  | body fails validation               |
| `401`  | missing/invalid access token        |

### `GET /meetings`

Lists meetings owned by the caller (empty array if none).

**Responses**

| Status | When                         |
| ------ | ---------------------------- |
| `200`  | `Meeting[]`                  |
| `401`  | missing/invalid access token |

### `GET /meetings/:id`

Fetches a single meeting by id.

**Responses**

| Status | When                                                       |
| ------ | ---------------------------------------------------------- |
| `200`  | `Meeting`                                                  |
| `401`  | missing/invalid access token                               |
| `404`  | no meeting with that id, or it belongs to a different user |

### `Meeting` shape

```json
{
  "id": "uuid",
  "title": "Sprint Planning",
  "date": "2026-08-05T10:00:00.000Z",
  "participants": ["alice@example.com", "bob@example.com"]
}
```

`ownerId` is never included in responses.
