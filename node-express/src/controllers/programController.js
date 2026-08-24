// Programs are the top level: a weekly plan that holds exercises.

const Program = require('../models/Program');
const Exercise = require('../models/Exercise');
const LogEntry = require('../models/LogEntry');

// Every query filters by owner as well as id. Without that, changing the id in
// the URL would let one user read or delete another user's data.
const owned = (req) => ({ _id: req.params.id, owner: req.user._id });

exports.list = async (req, res, next) => {
    try {
        const programs = await Program.find({ owner: req.user._id })
                                      .sort({ createdAt: -1 });

        // How many exercises each program has. Counting inside the loop would
        // mean one query per program; this asks the database to group them in
        // a single round trip.
        const counts = await Exercise.aggregate([
            { $match: { owner: req.user._id } },
            { $group: { _id: '$program', total: { $sum: 1 } } }
        ]);

        const countByProgram = {};
        counts.forEach((row) => { countByProgram[row._id.toString()] = row.total; });

        res.render('programs/index', {
            title: 'My programs',
            programs,
            countByProgram
        });
    } catch (error) {
        next(error);
    }
};

exports.showNew = (req, res) => {
    res.render('programs/form', {
        title: 'New program',
        program: {},
        action: '/programs',
        error: null
    });
};

exports.create = async (req, res, next) => {
    try {
        await Program.create({
            name: req.body.name,
            notes: req.body.notes,
            owner: req.user._id       // taken from the session, never the form
        });
        res.redirect('/programs');
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).render('programs/form', {
                title: 'New program',
                program: req.body,
                action: '/programs',
                error: Object.values(error.errors).map((e) => e.message).join(' ')
            });
        }
        next(error);
    }
};

// One program with its exercises grouped by day of the week.
exports.show = async (req, res, next) => {
    try {
        const program = await Program.findOne(owned(req));
        if (!program) {
            return res.status(404).render('error', {
                title: 'Not found',
                message: 'That program does not exist.'
            });
        }

        const exercises = await Exercise.find({ program: program._id })
                                        .sort({ name: 1 });

        // Build { Monday: [...], Tuesday: [...] } so the view can just loop.
        const byDay = {};
        Exercise.DAYS.forEach((day) => { byDay[day] = []; });
        exercises.forEach((ex) => { byDay[ex.day].push(ex); });

        res.render('programs/show', {
            title: program.name,
            program,
            byDay,
            days: Exercise.DAYS,
            exerciseCount: exercises.length
        });
    } catch (error) {
        next(error);
    }
};

exports.showEdit = async (req, res, next) => {
    try {
        const program = await Program.findOne(owned(req));
        if (!program) {
            return res.status(404).render('error', {
                title: 'Not found',
                message: 'That program does not exist.'
            });
        }
        res.render('programs/form', {
            title: 'Edit program',
            program,
            action: `/programs/${program._id}/edit`,
            error: null
        });
    } catch (error) {
        next(error);
    }
};

exports.update = async (req, res, next) => {
    try {
        const program = await Program.findOne(owned(req));
        if (!program) {
            return res.status(404).render('error', {
                title: 'Not found',
                message: 'That program does not exist.'
            });
        }

        program.name = req.body.name;
        program.notes = req.body.notes;

        // save() rather than findOneAndUpdate, so the schema validators run.
        await program.save();
        res.redirect(`/programs/${program._id}`);
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).render('programs/form', {
                title: 'Edit program',
                program: { ...req.body, _id: req.params.id },
                action: `/programs/${req.params.id}/edit`,
                error: Object.values(error.errors).map((e) => e.message).join(' ')
            });
        }
        next(error);
    }
};

// Deleting a program removes its exercises and their logs too, otherwise the
// database fills with orphans that point at something that no longer exists.
exports.remove = async (req, res, next) => {
    try {
        const program = await Program.findOne(owned(req));
        if (!program) {
            return res.status(404).render('error', {
                title: 'Not found',
                message: 'That program does not exist.'
            });
        }

        // Collect the ids first - once the exercises are gone we would have no
        // way to find the log entries that belonged to them.
        const exercises = await Exercise.find({ program: program._id }).select('_id');
        const exerciseIds = exercises.map((ex) => ex._id);

        await LogEntry.deleteMany({ exercise: { $in: exerciseIds } });
        await Exercise.deleteMany({ program: program._id });
        await program.deleteOne();

        res.redirect('/programs');
    } catch (error) {
        next(error);
    }
};
