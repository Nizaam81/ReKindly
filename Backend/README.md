# ReuseConnect backend

## Run locally

Install dependencies with `npm install`, configure `MONGODB_CONNECTION_STRING`
in `Backend/.env`, then run `npm start` from this directory. The API listens on
port `5000` by default; set `PORT` to override it.

The server connects to MongoDB before accepting requests and exits with a
startup error if the connection cannot be established.
Run `npm test` from this directory for the backend HTTP smoke tests.

## Structure

- `config/` contains external service configuration, including MongoDB.
- `controllers/` contains request handling and business logic.
- `middleware/` contains request validation, authorization, and error handling.
- `models/` contains Mongoose models.
- `routes/` maps HTTP endpoints to controllers.

Unhandled API errors use the JSON shape
`{ "success": false, "message": "..." }`. Internal errors are logged on the
server and returned without exposing implementation details.
