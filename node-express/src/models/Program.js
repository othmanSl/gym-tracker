// A weekly training plan, e.g. "Push Pull Legs" or "Upper/Lower Split".
// Exercises belong to a program; deleting a program deletes them.

const mongoose = require('mongoose');

const programSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 80
    },
    notes: {
        type: String,
        trim: true,
        maxlength: 500
    },
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',       // stores the user's id, not a copy of the user
        required: true
    }
}, { timestamps: true });

// Every list page filters by owner, so indexing it keeps those queries fast.
programSchema.index({ owner: 1, createdAt: -1 });

module.exports = mongoose.model('Program', programSchema);
