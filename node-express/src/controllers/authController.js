// Register, log in, log out.

const User = require('../models/User');

exports.showRegister = (req, res) => {
    res.render('auth/register', { title: 'Sign up', error: null, form: {} });
};

exports.register = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;

        // Fields are listed explicitly rather than spreading req.body. If we
        // passed the whole body, a crafted form could set fields we never
        // intended to expose.
        const user = await User.create({ name, email, password });

        // Log them straight in - no need to type the password again.
        req.session.userId = user._id.toString();

        // save() is given a callback because express-session writes to its
        // store asynchronously. Redirecting immediately can outrun that write,
        // which produces an intermittent "logged out right after signing up".
        req.session.save(() => res.redirect('/programs'));
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).render('auth/register', {
                title: 'Sign up',
                error: 'That email is already registered.',
                form: req.body
            });
        }
        if (error.name === 'ValidationError') {
            const details = Object.values(error.errors).map((e) => e.message).join(' ');
            return res.status(400).render('auth/register', {
                title: 'Sign up',
                error: details,
                form: req.body
            });
        }
        next(error);
    }
};

exports.showLogin = (req, res) => {
    res.render('auth/login', { title: 'Log in', error: null, form: {} });
};

exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        // The typeof checks block a MongoDB injection: a JSON body could send
        // { "$ne": null } as the email, which as a query would match any user.
        if (!email || !password ||
            typeof email !== 'string' || typeof password !== 'string') {
            return res.status(400).render('auth/login', {
                title: 'Log in',
                error: 'Email and password are required.',
                form: req.body
            });
        }

        // select('+password') is mandatory - the schema hides that field by
        // default, and without it comparePassword compares against undefined
        // and every login silently fails.
        const user = await User.findOne({ email: email.toLowerCase() })
                               .select('+password');

        // The same message for "no such account" and "wrong password" is
        // deliberate. Different messages would let someone discover which
        // emails are registered by watching which error comes back.
        const ok = user && await user.comparePassword(password);

        if (!ok) {
            return res.status(401).render('auth/login', {
                title: 'Log in',
                error: 'Invalid email or password.',
                form: { email }
            });
        }

        req.session.userId = user._id.toString();
        req.session.save(() => res.redirect('/programs'));
    } catch (error) {
        next(error);
    }
};

exports.logout = (req, res) => {
    // destroy() takes a callback: the redirect goes inside it so the response
    // is only sent once the session is genuinely gone server-side.
    req.session.destroy(() => {
        res.clearCookie('connect.sid');
        res.redirect('/login');
    });
};

exports.home = (req, res) => {
    if (req.user) return res.redirect('/programs');
    res.render('home', { title: 'Gym Tracker' });
};
