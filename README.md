# Employee Management System

**COMP3123 — Full Stack Development I · Assignment 2**

**Student ID** `101092172`

This full-stack application gives each signed-in user a private employee directory. Users can register, sign in, list and search their employees, view details, add employees, edit records, and delete employees after confirmation. Employee profiles support optional pictures with previews and an initials fallback. The frontend also provides a backend status page at `/status`.

## Technology stack and project structure

- **Frontend** uses JavaScript, React 19, React Router, Vite, and Axios. `frontend/src/pages/` holds the screens, `frontend/src/components/` holds shared UI, `frontend/src/auth/` manages the session, and `frontend/src/api/client.js` configures the shared Axios client.
- **Backend** uses Node.js, Express 5, MongoDB with Mongoose, bcrypt, JSON Web Tokens (JWTs), and Multer. `backend/server.js` starts the server. `backend/routes/`, `backend/controllers/`, `backend/models/`, and `backend/middleware/` contain the API, data models, and request handling.
- **Docker** uses `docker-compose.yml`, separate frontend and backend Dockerfiles, and `frontend/nginx.conf`. Nginx serves the built frontend and supports direct navigation to React Router URLs.
- **Evidence** is stored in [`evidence/`](evidence/), including the [two-user authorization test summary](evidence/docker-cross-user-authorization.txt).

## Local development

Use Node.js 24, npm, and an accessible MongoDB instance. Run the backend and frontend in separate terminals. The two `.env` files in this section are for local development.

**Backend**

From the repository root, install the locked dependencies and copy the environment template if needed.

```sh
cd backend
npm ci
if [ ! -f .env ]; then
  cp .env.example .env
fi
```

In `backend/.env`, set `MONGODB_URI` to your development database and set `JWT_SECRET` to a private random value. Run `openssl rand -hex 32` to generate a secret. Keep `PORT=3000` and `CORS_ORIGIN=http://localhost:5173` for the commands below. Express connects to MongoDB before it starts accepting requests.

```sh
node server.js
```

The backend is available at <http://localhost:3000>. Check <http://localhost:3000/health> for an HTTP `200` response. The backend starts directly with Node because `backend/package.json` has no `start` script.

**Frontend**

From the repository root in a second terminal, run the following commands. The template sets `VITE_API_BASE_URL=http://localhost:3000`, which is also the Axios fallback.

```sh
cd frontend
npm ci
if [ ! -f .env ]; then
  cp .env.example .env
fi
npm run dev -- --port 5173 --strictPort
```

Open <http://localhost:5173>. Run `npm run lint` and `npm run build` from `frontend/` to check the frontend and produce a production build. The React employee list, add, details, and edit routes require a session. `/login`, `/signup`, and `/status` are public.

## Run with Docker Compose

Install Docker Desktop with Docker Engine and Compose, or install the Compose plugin on Linux with Docker Engine and the Docker CLI already installed. Start Docker and verify the installation with `docker info` and `docker compose version`. [Docker Compose installation guide](https://docs.docker.com/compose/install/)

From the repository root, copy the Compose template if a root `.env` does not already exist.

```sh
if [ ! -f .env ]; then
  cp .env.example .env
fi
```

In the root `.env`, configure `COMPOSE_MONGO_USERNAME` and `COMPOSE_MONGO_EXPRESS_USERNAME`. Generate a separate value with `openssl rand -hex 32` for each of `COMPOSE_MONGO_PASSWORD`, `COMPOSE_MONGO_EXPRESS_PASSWORD`, `COMPOSE_MONGO_EXPRESS_COOKIE_SECRET`, `COMPOSE_MONGO_EXPRESS_SESSION_SECRET`, and `COMPOSE_JWT_SECRET`. Keep the MongoDB username and password URI-safe. Keep `VITE_API_BASE_URL=http://localhost:3001` for this setup. Local `.env` files are ignored by Git.

Compose connects Express to the internal `mongo` service and the `comp3123_assignment2` database. It sets the allowed browser origin to `http://localhost:5174`. Vite embeds the API base URL in the production bundle, so changing that URL requires rebuilding the frontend image.

```sh
docker compose config --quiet
docker compose up --build -d
docker compose ps
curl -fsS http://localhost:3001/health
```

| Service | Address | Purpose |
| --- | --- | --- |
| `frontend` | <http://localhost:5174> | React app served by Nginx |
| `backend` | <http://localhost:3001> | Express REST API with a `/health` check |
| `mongo-express` | <http://localhost:8082> | MongoDB admin UI using the configured basic-auth credentials |
| `mongo` | `mongo:27017` on the internal Docker network | MongoDB with a health check and no published host port |

The published ports bind to loopback. MongoDB becomes healthy before Express and Mongo Express start, and the frontend waits for Express to become healthy. The Docker ports allow the local development servers to continue using `5173` and `3000`.

## REST API

Use `http://localhost:3000` for local development or `http://localhost:3001` for Docker. In employee routes, `eid` is a 24-character hexadecimal MongoDB ObjectId. All `/api/v1/emp` endpoints require a bearer JWT.

| Method | Path | Request and successful response |
| --- | --- | --- |
| `GET` | `/` | `200` with a welcome message |
| `GET` | `/health` | `200` with `status` and `message` |
| `POST` | `/api/v1/user/signup` | JSON `username`, `email`, `password`. `201` with `message` and `user`. |
| `POST` | `/api/v1/user/login` | JSON `username` or `email`, plus `password`. `200` with `message`, `token`, and `user`. |
| `GET` | `/api/v1/emp/employees` | `200` with `message` and an `employees` array scoped to the signed-in user. |
| `GET` | `/api/v1/emp/employees/search` | Query parameters `department`, `position`, or both. `200` with an array, including `[]` when nothing matches. |
| `GET` | `/api/v1/emp/employees/:eid` | `200` with `message` and `employee`. |
| `POST` | `/api/v1/emp/employees` | Employee fields and an optional upload. `201` with `message` and `employee`. |
| `PUT` | `/api/v1/emp/employees/:eid` | Employee fields to change and an optional replacement image. `200` with `message` and `employee`. |
| `DELETE` | `/api/v1/emp/employees?eid=<employeeId>` | `204` with an empty body. |
| `GET` | `/uploads/<filename>` | `200` with the stored image when an existing generated filename is requested. |

Employee fields are `first_name`, `last_name`, `email`, `position`, `department`, `salary`, and `date_of_joining`. Creation requires all seven. Send a positive numeric `salary` in JSON and a `YYYY-MM-DD` joining date. Use `application/json` for data-only requests or `multipart/form-data` when including a picture. Search performs case-insensitive substring matching and requires both filters to match when both are supplied.

## Authentication and employee ownership

- Express hashes passwords with bcrypt. Login issues a JWT valid for one hour. The frontend stores the session in `sessionStorage` so a refresh in the same tab restores it.
- The shared Axios client uses `VITE_API_BASE_URL`. Its request interceptor attaches the bearer token for requests marked `requiresAuth: true` to the configured API origin. Login, signup, and health checks are public.
- A `401` from a protected request clears the current session when that request belongs to it. React Router then redirects to `/login` from protected pages. Explicit logout also clears the browser session.
- Express verifies the JWT and uses the authenticated user ID for all employee queries. Detail, update, and delete operations also match the target employee ID. Requests for another user's employee return `404`. Helmet, origin allowlisting, and API and login rate limits provide additional protections.

## Profile pictures and persistent storage

Send one optional `profile_picture` file as multipart form data. The backend checks JPEG, PNG, and WebP file contents and accepts files up to 2 MiB. The frontend previews a selected image. Axios sends the `FormData` and lets the browser generate the multipart boundary. An edit without a replacement keeps the existing image.

The employee record stores a generated path such as `/uploads/<uuid>.jpg`. Files live in `backend/uploads/` during local development and in the Docker uploads volume when containerized. A successful replacement or employee deletion removes the previous picture file when present.

| Named volume | Container path | Purpose |
| --- | --- | --- |
| `mongo_data` | `/data/db` | MongoDB records |
| `employee_uploads` | `/app/uploads` | Employee profile pictures |
| `backend_logs` | `/app/logs` | Express access logs |

The same Compose project reuses these volumes when containers are recreated. Removing the volumes deletes the stored data.

## Postman testing and authorization evidence

1. Set a Postman `baseUrl` environment variable to `http://localhost:3001` for Docker. Create disposable test accounts with the signup endpoint, then log in to each account. Keep the returned tokens in private local variables and leave authentication off for signup, login, and health requests.
2. Select **Bearer Token** for employee requests. Create one employee under each test account, then verify that the list and details requests return the correct employee. Try department and position searches, including a search with no matches. Use the **form-data** body type and set `profile_picture` to **File** when checking uploads.
3. For the two-user authorization check, request the other disposable account's employee using each account's own token. Compare the resulting statuses with the evidence. Both users should be able to retrieve their own employee with `200`, while cross-user detail, update, and delete requests return `404`.

The [sanitized Task 119 evidence](evidence/docker-cross-user-authorization.txt) records four live cross-user update and delete attempts with `404` responses, both own-employee requests with `200` responses, and verification that the test and original records were preserved. The two temporary accounts and employees used for that run were removed in Task 121.

## Known limitations

- Uploaded image URLs are served without a JWT. Anyone who knows a valid picture URL and can reach Express can retrieve that image.
- JWTs expire after one hour. There is no refresh-token flow. Signing out clears the browser session, while previously issued tokens expire on their original schedule.
- Employee lists and search results are unpaginated. The repository provides frontend lint and build scripts, manual API testing instructions, and a static test evidence summary. It has no automated backend test suite or bundled Postman collection.
- The Compose deployment uses loopback HTTP and local Docker volumes. It is intended for local demonstration and testing.
