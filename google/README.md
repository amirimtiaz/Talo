# Direct Google sign-in

This optional server runs one instance of Talo on Node 24.12+ with SQLite and Auth.js. The private hosted workspace uses its own sign-in gateway and separate database. No credentials or personal records ship in the archive.

## Start

1. In the [Google Cloud console](https://console.cloud.google.com/), configure Google Auth Platform for your project. Create a Web application OAuth client. For local testing register `http://localhost:3030/auth/callback/google` as the authorized redirect URI. Allow your Google account as a test user if the project is in testing.
2. From the repository root, run

       cd lab
       npm ci
       npm run build
       cd ../google
       npm ci
       npm test
       cp .env.example .env
       node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"

3. Set AUTH_SECRET in `.env` to that random output. Fill in AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET with the client ID and secret. Keep this file out of Git. Start the server with `npm start` in the google folder.
4. Open [Talo](http://localhost:3030/). Choose **Upgrade my resume** or **Track applications**, then **Continue with Google**. Each choice returns you to the appropriate page. Choose **Settings** to set a name, goals and preferences or to sign out. **Explore demo** uses fictional data in the tab.

## How it works

Google supplies the verified identity. The server uses the stable Google subject as the owner of each workspace. Auth.js manages a seven-day session. Talo requests basic identity scopes only. It sends no messages and reads no inboxes or calendars. The first workspace open inserts a member record with the account ID, verified email and join date. Resume versions, applications, contacts and settings use the same owner checks and revision handling as the hosted edition. Unsaved drafts stay in the browser.

The default data file is `google/talo.sqlite`. The server applies pending SQL migrations on startup. Keep this file and its SQLite sidecars private and on persistent storage. Back up the database before upgrading. The tests use an in-memory database, local session fixtures and the Google authorization redirect. They require no Google account.

## Hosting

The server listens on loopback. Use a TLS reverse proxy on the same host for external access. Preserve the Host header and set AUTH_URL to the external HTTPS origin. Register that origin followed by `/auth/callback/google` in Google Cloud. Set PORT to the local listening port. Set DATA_FILE to a private persistent file outside the public asset directory. Review the font licenses, data retention, backups, traffic limits and access controls before opening this prototype to other people.
