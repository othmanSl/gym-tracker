// A person who can log in. Owns programs, exercises and log entries.

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true,      // also creates the index used for login lookups
        lowercase: true,   // so Bob@x.com and bob@x.com cannot both register
        trim: true,
        match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'That does not look like an email address']
    },
    name: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 50
    },
    password: {
        type: String,
        required: true,
        minlength: 8,
        maxlength: 72,     // bcrypt silently ignores anything past 72 bytes
        select: false      // never comes back from a query unless asked for
    }
}, { timestamps: true });

// Runs automatically before every save, so no controller can forget to hash.
// The isModified check matters: without it, editing an unrelated field would
// re-hash the already-hashed password and lock the user out permanently.
userSchema.pre('save', async function () {
    if (!this.isModified('password')) return;
    this.password = await bcrypt.hash(this.password, 10);
});

// Used at login. A hash cannot be reversed, so we hash the attempt and compare.
// Because password uses select: false, the login query must ask for it back
// explicitly with .select('+password') or this compares against undefined.
userSchema.methods.comparePassword = function (candidate) {
    return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('User', userSchema);
