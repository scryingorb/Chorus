# Chorus

Chorus is a full-stack social media app inspired by modern short-form social networks. Users can create accounts, customize their profile picture, publish text/photo/video posts, follow people, comment, like, repost, bookmark, receive notifications, and send direct messages.

## UI Preview

Source-generated UI preview, not an actual application screenshot. Reconstructed from the UI markup, original stylesheet, and Lucide icons; shows the desktop home interface in its empty-feed state with the documented demo identity and initials avatar.

![Chorus source-generated UI preview — desktop home interface in its empty-feed state](docs/screenshots/main-interface.png)

## Stack

- React + Vite
- Node.js + Express
- Prisma + SQLite
- JWT authentication
- Local image and video uploads

## Open it in VS Code on Windows

1. Extract the ZIP.
2. Open VS Code.
3. Select **File → Open Folder** and choose the extracted `chorus-vscode` folder.
4. Open **Terminal → New Terminal**.
5. Run:

```powershell
npm.cmd run setup
npm.cmd run dev
```

6. Open `http://localhost:5173`.

The setup command installs everything, creates the local environment file, builds the SQLite database, and adds demo content.

## Test accounts

Every seeded account uses the password `chorus123`:

| Name | Email | Username |
| --- | --- | --- |
| Alex Morgan | `demo@chorus.local` | `alexmorgan` |
| Lena Ortiz | `lena@chorus.local` | `lenaortiz` |
| Marcus Lee | `marcus@chorus.local` | `marcuslee` |
| Amara Brooks | `amara@chorus.local` | `amarabrooks` |
| Noah Patel | `noah@chorus.local` | `noahpatel` |

These are fictional but fully functional accounts with seeded posts, follows, likes, comments, reposts, messages, and notifications. Sign in as any account to post and interact as that person.

You can also create your own account from the registration screen.

To change your profile picture, open your own profile and click the red camera button on your avatar. Chorus accepts JPEG, PNG, WebP, and GIF images up to 5 MB.

## Commands

```powershell
npm.cmd run setup   # Install and initialize the database
npm.cmd run dev     # Start the API and React app
npm.cmd run build   # Build the React client
```

The API runs at `http://localhost:3001` and the React app runs at `http://localhost:5173`.

## Before deploying publicly

- Replace the local `JWT_SECRET` with a strong production secret.
- Move uploads to a cloud service such as Cloudinary or Amazon S3.
- Replace SQLite with PostgreSQL if you expect significant traffic.
- Add email verification, password resets, reporting, blocking, and moderation.
