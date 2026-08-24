// The single place errors are turned into pages.
// Four parameters is what tells Express this is an error handler rather than
// ordinary middleware.

function errorHandler(err, req, res, next) {
    // A bad ObjectId in the URL, e.g. /programs/banana
    if (err.name === 'CastError') {
        return res.status(400).render('error', {
            title: 'Bad request',
            message: 'That id is not valid.'
        });
    }

    // A schema rule was broken. Mongoose collects every failing field, so we
    // show them all at once rather than one per attempt.
    if (err.name === 'ValidationError') {
        const details = Object.values(err.errors).map((e) => e.message).join(' ');
        return res.status(400).render('error', {
            title: 'Invalid data',
            message: details
        });
    }

    // A unique index rejected a duplicate, e.g. an email already registered.
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue || {})[0] || 'value';
        return res.status(400).render('error', {
            title: 'Already exists',
            message: `That ${field} is already taken.`
        });
    }

    console.error(err);
    res.status(500).render('error', {
        title: 'Server error',
        message: 'Something went wrong on our end.'
    });
}

module.exports = errorHandler;
