// Everything to do with "who is making this request?"

const User = require('../models/User');

// Runs on EVERY request. Never rejects anyone - it only identifies them.
// Public pages still need to know whether someone is logged in so the navbar
// can show the right links, which is why this is separate from requireLogin.
async function attachUser(req, res, next) {
    try {
        if (!req.session || !req.session.userId) {
            return next();               // anonymous visitor, carry on
        }

        const user = await User.findById(req.session.userId);

        if (!user) {
            // The session points at a user who no longer exists (deleted
            // account, wiped database). Clear the stale session rather than
            // crashing on a null user later.
            req.session.destroy(() => {});
            return next();
        }

        req.user = user;

        // Pug templates cannot see req - only res.locals and whatever is
        // passed to res.render. Copying it here once means every view can
        // write `if user` without each controller passing it in.
        res.locals.user = user;

        next();
    } catch (error) {
        next(error);
    }
}

// Guards a route. Listed BEFORE the controller so it runs first; if it
// redirects, the controller never runs at all.
function requireLogin(req, res, next) {
    if (!req.user) {
        return res.redirect('/login');
    }
    next();
}

module.exports = { attachUser, requireLogin };
