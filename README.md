# ClubGear

Club property management and borrowing system. Web Programming final project, Fall 2026.

**Live site: https://club-gear.bsb-relay.workers.dev** (officer site: [/admin/](https://club-gear.bsb-relay.workers.dev/admin/))

No sign-in is needed to browse. To try the rest, open the sign-in page and choose **Demo member** or **Demo officer**. **Reset demo data** on the officer dashboard restores the sample data.

## Features

**Members**

- Browse equipment and see which dates it is available
- Request to borrow, then follow or cancel the request
- Report damaged or missing equipment

**Officers**

- Add, edit and remove equipment
- Approve or reject requests and mark items returned
- Handle problem reports
- Manage member accounts

## How it is built

| Part | Technology | Folder |
| --- | --- | --- |
| Pages | Next.js, React, Tailwind CSS, exported as static files | `app/`, `components/`, `lib/` |
| API | Cloudflare Worker | `worker/` |
| Database | Cloudflare D1 (SQLite) | `migrations/` |

## Pages

| Address | Who | Purpose |
| --- | --- | --- |
| `/` | Everyone | Equipment list |
| `/equipment/?id=1` | Everyone | Details, availability calendar, request form |
| `/login/`, `/register/` | Everyone | Sign in or create an account |
| `/my-requests/` | Members | Request history and status |
| `/report/` | Members | Report a problem |
| `/admin/` | Officers | Dashboard |
| `/admin/equipment/`, `/admin/requests/`, `/admin/reports/`, `/admin/accounts/` | Officers | Management pages |

The API routes are listed at the end of `worker/index.ts`.

## Run it on your computer

Needs Node.js 22 or newer. No Cloudflare account needed.

```
npm install
npm run preview
```

Open http://localhost:8787. The local database is separate from the live one.

To see edits immediately, run `npm run preview` once, keep it open, then run `npm run dev` in a second terminal and open http://localhost:3000.

## Deploy the first time

Only needed to host your own copy on a different Cloudflare account.

```
npx wrangler login
npx wrangler d1 create club-gear-db --location apac
```

If it asks to add the database to your config file, answer **No**. Copy the printed `database_id` into `wrangler.jsonc`, then:

```
npm run deploy
```

Answer **yes** when it asks to apply the migrations. The site address is printed at the end.

## Deploy again

Needs access to the Cloudflare account that hosts the site. Pushing to GitHub does not update the live site.

```
npm run deploy
```

After changing the database, add a new file such as `migrations/0003_something.sql`. Do not edit files that were already deployed.

## Rules in the system

- A loan lasts at most 14 days and can be booked up to 90 days ahead.
- Only approved loans hold stock. Availability is checked when a member sends a request and again when an officer approves it.
- An overdue item counts as unavailable until an officer marks it returned.
- Units in repair cannot be borrowed until the report is resolved.

## Known limits

- Anyone can use the demo officer account, so anyone can change the data. Do not store real personal information.
- There is no email notification, password reset or limit on sign-in attempts.

## Credits

- Member site template: [Bloom](https://github.com/themewagon/bloomtpl) by Bloomtpl (MIT)
- Officer site template: [DropX Admin](https://github.com/Zainpreneur/dropx-admin) by [DataDropX](https://datadropx.net). See `licenses/`. The footer credit must stay visible.
- Photos: [Unsplash](https://unsplash.com)
