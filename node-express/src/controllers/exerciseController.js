// Exercises live inside a program and are pinned to a day of the week.

const Program = require('../models/Program');
const Exercise = require('../models/Exercise');
const LogEntry = require('../models/LogEntry');

const notFound = (res, message) =>
    res.status(404).render('error', { title: 'Not found', message });

// New exercise form. The program id arrives as a query string so the form
// knows which program it is adding to: /exercises/new?program=<id>
exports.showNew = async (req, res, next) => {
    try {
        const program = await Program.findOne({
            _id: req.query.program,
            owner: req.user._id
        });
        if (!program) return notFound(res, 'That program does not exist.');

        res.render('exercises/form', {
            title: 'Add exercise',
            exercise: { day: req.query.day || 'Monday' },
            program,
            days: Exercise.DAYS,
            muscleGroups: Exercise.MUSCLE_GROUPS,
            action: `/exercises?program=${program._id}`,
            error: null
        });
    } catch (error) {
        next(error);
    }
};

exports.create = async (req, res, next) => {
    try {
        const program = await Program.findOne({
            _id: req.query.program,
            owner: req.user._id
        });
        if (!program) return notFound(res, 'That program does not exist.');

        // Number() matters: form fields always arrive as strings, and storing
        // "3" where the schema declares a Number would be rejected or coerced.
        await Exercise.create({
            name: req.body.name,
            muscleGroup: req.body.muscleGroup,
            day: req.body.day,
            targetSets: Number(req.body.targetSets),
            targetReps: Number(req.body.targetReps),
            program: program._id,
            owner: req.user._id
        });

        res.redirect(`/programs/${program._id}`);
    } catch (error) {
        if (error.name === 'ValidationError') {
            const program = await Program.findById(req.query.program);
            return res.status(400).render('exercises/form', {
                title: 'Add exercise',
                exercise: req.body,
                program,
                days: Exercise.DAYS,
                muscleGroups: Exercise.MUSCLE_GROUPS,
                action: `/exercises?program=${req.query.program}`,
                error: Object.values(error.errors).map((e) => e.message).join(' ')
            });
        }
        next(error);
    }
};

exports.showEdit = async (req, res, next) => {
    try {
        const exercise = await Exercise.findOne({
            _id: req.params.id,
            owner: req.user._id
        }).populate('program');

        if (!exercise) return notFound(res, 'That exercise does not exist.');

        res.render('exercises/form', {
            title: 'Edit exercise',
            exercise,
            program: exercise.program,
            days: Exercise.DAYS,
            muscleGroups: Exercise.MUSCLE_GROUPS,
            action: `/exercises/${exercise._id}/edit`,
            error: null
        });
    } catch (error) {
        next(error);
    }
};

exports.update = async (req, res, next) => {
    try {
        const exercise = await Exercise.findOne({
            _id: req.params.id,
            owner: req.user._id
        });
        if (!exercise) return notFound(res, 'That exercise does not exist.');

        exercise.name = req.body.name;
        exercise.muscleGroup = req.body.muscleGroup;
        exercise.day = req.body.day;
        exercise.targetSets = Number(req.body.targetSets);
        exercise.targetReps = Number(req.body.targetReps);

        await exercise.save();
        res.redirect(`/programs/${exercise.program}`);
    } catch (error) {
        next(error);
    }
};

// Deleting an exercise also deletes its history - a log entry pointing at a
// missing exercise could never be displayed.
exports.remove = async (req, res, next) => {
    try {
        const exercise = await Exercise.findOne({
            _id: req.params.id,
            owner: req.user._id
        });
        if (!exercise) return notFound(res, 'That exercise does not exist.');

        const programId = exercise.program;

        await LogEntry.deleteMany({ exercise: exercise._id });
        await exercise.deleteOne();

        res.redirect(`/programs/${programId}`);
    } catch (error) {
        next(error);
    }
};
