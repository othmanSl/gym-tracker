// Logging what you actually lifted, and reading progress back out.

const Exercise = require('../models/Exercise');
const LogEntry = require('../models/LogEntry');

const notFound = (res, message) =>
    res.status(404).render('error', { title: 'Not found', message });

// Turns the flat form fields reps1, weight1, reps2, weight2... into
// [{ reps, weight }]. Rows left blank are skipped so you can log three sets
// on a form that offers six.
function parseSets(body, maxRows = 8) {
    const sets = [];
    for (let i = 1; i <= maxRows; i++) {
        const reps = body[`reps${i}`];
        const weight = body[`weight${i}`];
        if (reps && weight !== '' && weight !== undefined) {
            sets.push({ reps: Number(reps), weight: Number(weight) });
        }
    }
    return sets;
}

// Today as yyyy-mm-dd, which is the format <input type="date"> expects.
function todayISO() {
    return new Date().toISOString().split('T')[0];
}

exports.showNew = async (req, res, next) => {
    try {
        const exercise = await Exercise.findOne({
            _id: req.params.exerciseId,
            owner: req.user._id
        });
        if (!exercise) return notFound(res, 'That exercise does not exist.');

        // Show the last session so you know what to beat. This is the whole
        // point of progressive overload: same weight more reps, or more weight.
        const lastEntry = await LogEntry.findOne({ exercise: exercise._id })
                                        .sort({ date: -1 });

        res.render('logs/new', {
            title: `Log ${exercise.name}`,
            exercise,
            lastEntry,
            today: todayISO(),
            rows: Math.max(exercise.targetSets, 3),
            error: null
        });
    } catch (error) {
        next(error);
    }
};

exports.create = async (req, res, next) => {
    try {
        const exercise = await Exercise.findOne({
            _id: req.params.exerciseId,
            owner: req.user._id
        });
        if (!exercise) return notFound(res, 'That exercise does not exist.');

        const sets = parseSets(req.body);

        if (sets.length === 0) {
            const lastEntry = await LogEntry.findOne({ exercise: exercise._id })
                                            .sort({ date: -1 });
            return res.status(400).render('logs/new', {
                title: `Log ${exercise.name}`,
                exercise,
                lastEntry,
                today: req.body.date || todayISO(),
                rows: Math.max(exercise.targetSets, 3),
                error: 'Fill in at least one set with both reps and weight.'
            });
        }

        // create() runs the schema validators and the pre-save hook that
        // calculates totalVolume, so we never compute it here.
        await LogEntry.create({
            exercise: exercise._id,
            owner: req.user._id,
            date: req.body.date ? new Date(req.body.date) : new Date(),
            sets,
            notes: req.body.notes
        });

        res.redirect(`/logs/exercise/${exercise._id}`);
    } catch (error) {
        next(error);
    }
};

// Progress overview: every exercise you have ever logged, newest first.
exports.overview = async (req, res, next) => {
    try {
        // One aggregation instead of a query per exercise: group all of this
        // user's entries by exercise and summarise each group.
        const summary = await LogEntry.aggregate([
            { $match: { owner: req.user._id } },
            {
                $group: {
                    _id: '$exercise',
                    sessions: { $sum: 1 },
                    lastDate: { $max: '$date' },
                    bestVolume: { $max: '$totalVolume' },
                    totalVolume: { $sum: '$totalVolume' }
                }
            },
            { $sort: { lastDate: -1 } }
        ]);

        // The aggregation returns ids, not exercise documents, so fetch the
        // names in one query and stitch them together.
        const ids = summary.map((row) => row._id);
        const exercises = await Exercise.find({ _id: { $in: ids } });
        const byId = {};
        exercises.forEach((ex) => { byId[ex._id.toString()] = ex; });

        const rows = summary
            .filter((row) => byId[row._id.toString()])
            .map((row) => ({
                exercise: byId[row._id.toString()],
                sessions: row.sessions,
                lastDate: row.lastDate,
                bestVolume: row.bestVolume,
                totalVolume: row.totalVolume
            }));

        res.render('progress/index', { title: 'Progress', rows });
    } catch (error) {
        next(error);
    }
};

// Full history for one exercise, with a simple bar per session.
exports.history = async (req, res, next) => {
    try {
        const exercise = await Exercise.findOne({
            _id: req.params.exerciseId,
            owner: req.user._id
        });
        if (!exercise) return notFound(res, 'That exercise does not exist.');

        const entries = await LogEntry.find({ exercise: exercise._id })
                                      .sort({ date: -1 });

        // The bars are drawn with inline width percentages rather than a chart
        // library: each session's volume as a share of the best one.
        const peak = entries.reduce((max, e) => Math.max(max, e.totalVolume), 0);

        const withBars = entries.map((entry) => ({
            entry,
            barWidth: peak > 0 ? Math.round((entry.totalVolume / peak) * 100) : 0,
            bestSet: entry.sets.reduce(
                (best, s) => (s.weight > best.weight ? s : best),
                entry.sets[0] || { reps: 0, weight: 0 }
            )
        }));

        res.render('progress/show', {
            title: exercise.name,
            exercise,
            withBars,
            peak,
            totalSessions: entries.length
        });
    } catch (error) {
        next(error);
    }
};

exports.remove = async (req, res, next) => {
    try {
        const entry = await LogEntry.findOne({
            _id: req.params.id,
            owner: req.user._id
        });
        if (!entry) return notFound(res, 'That log entry does not exist.');

        const exerciseId = entry.exercise;
        await entry.deleteOne();

        res.redirect(`/logs/exercise/${exerciseId}`);
    } catch (error) {
        next(error);
    }
};
