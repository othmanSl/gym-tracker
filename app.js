// Builds and configures the Express application.
// Kept separate from server.js so the app can be required by tests without
// actually opening a port.

const path = require('path');
const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo');

const { attachUser } = require('./src/middleware/auth');
const errorHandler = require('./src/middleware/errorHandler');

const authRoutes = require('./src/routes/auth');
const programRoutes = require('./src/routes/programs');
const exerciseRoutes = require('./src/routes/exercises');
const logRoutes = require('./src/routes/logs');

const app = express();

// --- View engine -----------------------------------------------------------
// One line says "my templates are Pug", the other says where they live.
app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'src', 'views'));

// --- Body parsing ----------------------------------------------------------
// HTML forms send url-encoded data (NOT JSON), so this is the parser we need.
// Without it req.body is undefined in every POST handler.
// It must be registered BEFORE the routes that read req.body.
app.use(express.urlencoded({ extended: true }));

// --- Static files ----------------------------------------------------------
// Files in src/public are served from the URL root, so
// src/public/css/style.css is reachable at /css/style.css
app.use(express.static(path.join(__dirname, 'src', 'public')));

// --- Sessions --------------------------------------------------------------
// The session itself lives in MongoDB; the browser only holds a signed cookie
// containing the session id. Storing sessions in the database (rather than in
// memory) means they survive a server restart.
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: process.env.MONGODB_URI }),
    cookie: {
        httpOnly: true,
        maxAge: 1000 * 60 * 60 * 24 * 7
    }
}));

// --- Current user ----------------------------------------------------------
// Runs on every request. Turns the id in the session into a real user object
// on req.user, and copies it to res.locals so Pug templates can see it too.
app.use(attachUser);

// --- Routes ----------------------------------------------------------------
app.use('/', authRoutes);
app.use('/programs', programRoutes);
app.use('/exercises', exerciseRoutes);
app.use('/logs', logRoutes);

// --- 404 -------------------------------------------------------------------
// Reached only when nothing above matched, so it must be registered last.
app.use((req, res) => {
    res.status(404).render('error', {
        title: 'Not found',
        message: 'That page does not exist.'
    });
});

// --- Errors ----------------------------------------------------------------
// Four parameters is what marks this as an error handler to Express.
app.use(errorHandler);

module.exports = app;
