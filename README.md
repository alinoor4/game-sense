# Game Sense

Short lessons that teach you to play competitive games better, with tools and demos to practise in the browser: a "W3Schools for gamers".

It is a MERN project (MongoDB, Express, React, Node.js) for a university Web Technologies course.

## Features

- **Visitors** can read 33 lessons in four tracks (FPS Fundamentals, Valorant, Counter-Strike 2, Fighting Game Fundamentals), search them with <kbd>Ctrl</kbd>+<kbd>K</kbd>, and use five tools: sensitivity converter, crosshair generator, 3D aim trainer, daily routine and lineup maps. Some lessons have an interactive demo.
- **Registered users** also get a short quiz that finds their weakest skill, a dashboard with recommended lessons, and saved progress.
- **Admins** also manage the lessons, games, maps and users.

## Tech stack

| Part | Built with |
|------|------------|
| Website | React 19, React Router 7, Vite 8, three.js, one hand-written stylesheet |
| API | Node.js, Express 5, MongoDB with Mongoose 9 |
| Login | JWT in an httpOnly cookie, bcrypt password hashes, `user` and `admin` roles checked by the API |
| Checks | ESLint and Node's built-in test runner |

## Run it locally

You need Git, [Node.js](https://nodejs.org/) 22.12 or newer, and about 2 GB of free disk space. You do not need to install MongoDB, because the server runs its own copy.

**1. Install everything and load the lessons**

```bash
git clone https://github.com/alinoor4/game-sense.git
cd game-sense
npm run install:all
npm run seed
```

The first time, this also downloads MongoDB (about 820 MB on Windows, less on Mac and Linux). That can take 10 to 15 minutes and may print nothing, so let it finish.

**2. Start the API**

```bash
npm --prefix server run dev
```

**3. Start the website in a second terminal**

```bash
npm --prefix client run dev
```

Open the address it prints, usually <http://127.0.0.1:5173>, and log in with a [demo account](#demo-accounts). Do not switch to `localhost`: the login cookie is not shared between the two, so you would look logged out.

If port 5000 is taken, copy `server/.env.example` to `server/.env`, change `PORT` in it, and restart the API and the website.

## Demo accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@gamesense.test` | `Admin#12345` |
| User | `player@gamesense.test` | `Player#12345` |

These are for local demonstration only. Change or delete them before putting the site online.

## Commands

| Command | What it does |
|---------|--------------|
| `npm run check` | Runs `npm run lint`, `npm test` and `npm run build` in one go |
| `npm run seed` | Deletes all lessons, games and maps, loads the original ones again, and clears everyone's progress (stop the API first) |

## Project structure

| Folder | What is in it |
|--------|---------------|
| `client/` | The website: pages, components, demos and tools |
| `server/` | The API: routes, database models, and the lessons as Markdown files in `src/seed/lessons/` |
| `plan/` | The specification, with [every API endpoint](plan/01-spec.md#5-api-contract), and the build plan |

## Known limits

- The site is not deployed. It runs on your own computer.
- There is no password reset, email verification or image upload.
- The 3D views need a browser with WebGL. Without it they show a notice.
- Lesson tips are general and may not match a game's latest patch.
- Training Yard, the only lineup map, is made up.

## Credits

Built for the Web Technologies course. Not affiliated with or endorsed by any game publisher. Game names are trademarks of their owners.
