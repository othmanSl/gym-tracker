// One workout session for one exercise on one date.
// This is the record of what you ACTUALLY lifted.

const mongoose = require('mongoose');

// A set only exists inside a log entry, never on its own, so it is embedded
// as a subdocument rather than being its own collection.
const setSchema = new mongoose.Schema({
    reps:   { type: Number, required: true, min: 1, max: 100 },
    weight: { type: Number, required: true, min: 0, max: 1000 }
}, { _id: false });

const logEntrySchema = new mongoose.Schema({
    exercise: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Exercise',
        required: true
    },
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    date: {
        type: Date,
        required: true,
        default: Date.now
    },
    sets: {
        type: [setSchema],
        validate: {
            validator: (sets) => sets.length > 0,
            message: 'Log at least one set.'
        }
    },
    notes: { type: String, trim: true, maxlength: 300 },

    // Stored rather than recalculated on every page load, because the progress
    // page reads this far more often than we write it.
    totalVolume: { type: Number, default: 0 }
}, { timestamps: true });

// Volume = total weight moved: the sum of (reps x weight) across all sets.
// It is the standard measure of how hard a session was, and the number the
// progress page tracks over time.
logEntrySchema.pre('save', function () {
    this.totalVolume = this.sets.reduce(
        (sum, set) => sum + (set.reps * set.weight),
        0
    );
});

// The progress page constantly asks for "this exercise, newest first".
logEntrySchema.index({ exercise: 1, date: -1 });
logEntrySchema.index({ owner: 1, date: -1 });

module.exports = mongoose.model('LogEntry', logEntrySchema);
