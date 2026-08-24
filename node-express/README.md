# Gym Tracker

Build weekly training programs, log what you actually lift, and watch your volume climb over time.

Express + Pug + MongoDB, in the same MVC shape as the Study Spot Finder project: models hold the data, controllers hold the logic, routes only map URLs, views only render.

---

## What it does

- **Sign up and log in** with sessions and bcrypt-hashed passwords
- **Programs** — create weekly plans (Push Pull Legs, Upper/Lower, whatever). Edit or delete them
- **Exercises** — add movements to a program, pinned to a day of the week, with target sets and reps. Edit or delete
- **Logging** — record the reps and weight of every set, with the date and optional notes
- **Progress** — total volume per session, your best session, and a bar per workout so you can see the trend

Deleting a **program** deletes its exercises and all of their logged sessions.
Deleting an **exercise** deletes its logged sessions.
Everything is scoped to the logged-in user — you can never see or touch someone else's data.

---

## Setup

You need **Node.js 18 or newer** and a MongoDB database (Atlas free tier or a local install).

### 1. Install the dependencies

```bash
cd gym-tracker
npm install
```

That reads `package.json` and downloads everything into `node_modules/`. Run it from the folder that contains `package.json`, not from its parent.

### 2. Create your `.env`

Copy the example and fill in your own values:

```bash
cp .env.example .env
```

Then open `.env` and set:

```
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/gymtracker
SESSION_SECRET=any-long-random-string-you-like
PORT=3000
```

**On the connection string.** The name after the last slash (`gymtracker`) is the database name — you invent it, and MongoDB creates it the first time data is written. Leave it out and everything lands in a default database called `test`.

For a local MongoDB, use `mongodb://localhost:27017/gymtracker` instead.

`.env` is gitignored. Never commit it.

### 3. Run it

```bash
npm run dev     # with auto-restart on save (nodemon)
npm start       # plain node
```

Open **http://localhost:3000**, sign up, and you're in.

You should see `MongoDB connected` followed by `Gym Tracker running at http://localhost:3000`. If the first line is missing, the URI is wrong or the database is unreachable.

---

## How to use it

1. **Sign up** — creates your account and logs you straight in
2. **New program** — name it, e.g. "Push Pull Legs"
3. **Add exercises** — click `+ Add` under any day. Set a name, muscle group, and your target sets and reps
4. **Log a session** — hit `Log` on an exercise. Your last session is shown at the top so you know what to beat
5. **Check progress** — the Progress tab lists everything you've logged; click through for the full history with bars

---

## Project structure

```
gym-tracker/
├── server.js              entry point: loads .env, connects the DB, listens
├── app.js                 Express configuration and middleware order
├── package.json
├── .env.example           copy to .env and fill in
│
└── src/
    ├── config/
    │   └── db.js          the one place that knows how to reach MongoDB
    │
    ├── models/            MODEL - data and its rules
    │   ├── User.js        email, name, hashed password
    │   ├── Program.js     a weekly plan, owned by a user
    │   ├── Exercise.js    a movement in a program, pinned to a day
    │   └── LogEntry.js    one session: date, sets, volume
    │
    ├── middleware/
    │   ├── auth.js        attachUser (who is this?) + requireLogin (guard)
    │   └── errorHandler.js  turns errors into pages, in one place
    │
    ├── controllers/       CONTROLLER - the logic
    │   ├── authController.js
    │   ├── programController.js
    │   ├── exerciseController.js
    │   └── logController.js
    │
    ├── routes/            just URL -> controller. No logic
    │   ├── auth.js
    │   ├── programs.js
    │   ├── exercises.js
    │   └── logs.js
    │
    ├── views/             VIEW - Pug templates
    │   ├── layout.pug     the shared shell every page extends
    │   ├── partials/navbar.pug
    │   ├── auth/          login, register
    │   ├── programs/      index, form, show
    │   ├── exercises/     form
    │   ├── logs/          new
    │   └── progress/      index, show
    │
    └── public/css/style.css
```

---

## The data model

```
User
 └── Program            (owner: User)
      └── Exercise      (program: Program, owner: User)
           └── LogEntry (exercise: Exercise, owner: User)
```

Each level stores the **id** of its parent, not a copy of it. That's what `mongoose.Schema.Types.ObjectId` with `ref` means — MongoDB's version of a foreign key.

**Volume** is the number the whole app revolves around: the sum of `reps x weight` across every set in a session. It's calculated automatically by a `pre('save')` hook on `LogEntry`, so no controller ever computes it.

---

## Things worth reading the code for

The comments explain *why*, not *what*. A few that are worth finding:

| Where | What it teaches |
|---|---|
| `models/User.js` | `select: false` hides the password, and why login must then ask for it back with `.select('+password')` |
| `models/User.js` | the `pre('save')` bcrypt hook, and why `isModified` prevents locking users out |
| `models/LogEntry.js` | embedded subdocuments (a set only exists inside an entry) |
| `middleware/auth.js` | why `res.locals.user` exists at all — Pug can't see `req` |
| `controllers/authController.js` | why the same error message is used for a wrong email and a wrong password |
| `controllers/authController.js` | `req.session.save()` before redirecting, and the race it prevents |
| `controllers/programController.js` | cascade delete, and why the ids must be collected first |
| `controllers/programController.js` | one aggregation instead of a query inside a loop |
| `controllers/exerciseController.js` | `Number()` on form fields — everything arrives as a string |
| `routes/programs.js` | `/new` declared before `/:id`, or the parameter route swallows it |
| `views/logs/new.pug` | flat form fields reassembled into an array of sets |

---

## Common problems

**`MONGODB_URI is missing`** — you haven't created `.env`, or it's in the wrong folder. It belongs next to `package.json`.

**Server starts but no `MongoDB connected`** — wrong URI, wrong password, or your IP isn't allowed. On Atlas, check Network Access.

**`querySrv ECONNREFUSED`** on Windows — a known Node DNS bug with `mongodb+srv://` strings, not your code. Fix: in Atlas use Connect → Drivers and turn off the SRV toggle to get the longer `mongodb://` string.

**Logged out immediately after signing up** — normally the missing `req.session.save()` before the redirect. It's already in this code; if you refactor, keep it.

**`req.body` is undefined** — `express.urlencoded()` is missing or registered after the routes. HTML forms send url-encoded data, not JSON, so `express.json()` is the wrong parser here.

---

## Ideas for extending it

- **Personal records** — surface the heaviest single set per exercise
- **Rest timer** — client-side countdown between sets
- **Copy last session** — pre-fill the log form with last time's numbers
- **Body weight tracking** — a second model with its own progress chart
- **CSV export** — dump all logs for a spreadsheet
- **Charts** — swap the CSS bars for Chart.js
