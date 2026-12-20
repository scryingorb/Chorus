# Chorus

Chorus is a social app for sharing short posts, photos and videos. Open a reply preview to read the whole conversation, follow an alert to the exact reply, or go back to the same place in your feed.

![Chorus home feed showing a Big Sur photo, a reply preview, and the discovery sidebar](docs/screenshots/chorus-home.jpg)

[View the mobile feed](docs/screenshots/chorus-mobile.jpg) · Both previews show the React client with the local demo data.

## Run locally

Use Node.js 24 and npm. From the project root in PowerShell, run these commands.

```powershell
npm.cmd run setup
npm.cmd run dev
```

On macOS and Linux use `npm` in place of `npm.cmd`. Open [localhost:5173](http://localhost:5173) and select **Try the demo account** or create an account. The Vite client proxies requests to the Express API at [localhost:3001](http://localhost:3001/api/health).

**Upgrading an existing checkout?** Stop the running app, pull the latest code and run the same two commands. Setup installs dependencies, creates `server/.env` if missing and updates the SQLite schema. It keeps existing accounts and content. New reply alerts can highlight an individual comment. Older alerts that lack a comment ID open the conversation.

## Explore the app

- Switch between **For you** and **Following**. Search for a name, handle or post in **Explore**.
- Write up to 280 characters and attach up to four photos or videos, each up to 25 MB. Close and reopen the composer to continue a draft. Reply drafts stay with each conversation until you send them, reload or sign out.
- Like, repost and bookmark from the feed. Open **Notifications → Replies** to jump to a specific comment.
- Open a profile to follow someone or send a private message. Use **Edit profile** on your own profile to change your name, bio or photo. Avatars can be JPEG, PNG, WebP or GIF up to 5 MB.
- On mobile, tap your avatar on Home for your profile, theme and sign-out controls.

## Demo accounts

An empty database starts with five fictional accounts, nine posts, replies and messages. Each demo account uses `chorus123`. Try a second account in a private browser window to see both sides of a conversation.

| Name | Email | Username |
| --- | --- | --- |
| Alex Morgan | `demo@chorus.local` | `alexmorgan` |
| Lena Ortiz | `lena@chorus.local` | `lenaortiz` |
| Marcus Lee | `marcus@chorus.local` | `marcuslee` |
| Amara Brooks | `amara@chorus.local` | `amarabrooks` |
| Noah Patel | `noah@chorus.local` | `noahpatel` |

## Development

The client uses React, React Router, Lucide and Vite. The Node.js API uses Express, Prisma, SQLite, JWT and bcrypt. Uploaded files live in `server/uploads`.

- `npm run build` builds the web client.
- `npm --prefix server run db:upgrade` updates the schema without running the demo seed.
- [App checks](.github/workflows/chorus.yml) build the client, check the upgrade with existing data, run API smoke tests and exercise desktop and mobile flows in Chrome. The browser tests write sample posts and create an account. Run them only against a disposable test database.

Chorus is set up for local development. Before a public launch, remove demo access and credentials, configure a production signing secret and durable media storage, and add account recovery, reporting, blocking and moderation.
