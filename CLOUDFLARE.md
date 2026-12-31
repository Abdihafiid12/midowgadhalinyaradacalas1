# Cloudflare Workers

The application is deployed at
https://midowgadhalinyaradacalas1.caqilalan.workers.dev

The Worker serves the React build and the Express API. Each API request opens
its own MongoDB connection and closes it after the response is buffered.
The Worker uses the `MONGO_URI` and `JWT_SECRET` secret bindings.

For a local build, run `npm run build` from the repository root. To publish a
new version after building, run `npx wrangler deploy` while signed in to the
Cloudflare account. The Node server remains available through `Backend`'s
`npm start` command for local hosting.

The live API was checked with an unauthenticated request. Interactive sign-in
and data editing have not been verified with a user account.
