// One movement inside a program, pinned to a day of the week.
// Target sets and reps are the PLAN. What you actually did lives in LogEntry.

const mongoose = require('mongoose');

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday',
              'Friday', 'Saturday', 'Sunday'];

const MUSCLE_GROUPS = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps',
                       'Legs', 'Core', 'Cardio', 'Other'];

const exerciseSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 80
    },
    muscleGroup: {
        type: String,
        enum: MUSCLE_GROUPS,
        default: 'Other'
    },
    day: {
        type: String,
        enum: DAYS,
        required: true
    },
    targetSets: { type: Number, min: 1, max: 20, default: 3 },
    targetReps: { type: Number, min: 1, max: 100, default: 10 },
    program: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Program',
        required: true
    },
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, { timestamps: true });

exerciseSchema.index({ program: 1 });
exerciseSchema.index({ owner: 1 });

const Exercise = mongoose.model('Exercise', exerciseSchema);

// Exported alongside the model so controllers and views build their dropdowns
// from one source of truth instead of repeating the lists.
Exercise.DAYS = DAYS;
Exercise.MUSCLE_GROUPS = MUSCLE_GROUPS;

module.exports = Exercise;
