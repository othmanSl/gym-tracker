// Single place that knows how to reach MongoDB.

const mongoose = require('mongoose');

async function connectDB() {
    if (!process.env.MONGODB_URI) {
        throw new Error('MONGODB_URI is missing. Did you create your .env file?');
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB connected');

    // These fire for problems that happen AFTER the initial connect succeeded,
    // such as the network dropping mid-session. Without them those failures
    // would be silent.
    mongoose.connection.on('error', (err) => {
        console.error('MongoDB error:', err.message);
    });

    mongoose.connection.on('disconnected', () => {
        console.warn('MongoDB disconnected');
    });

    return mongoose.connection;
}

module.exports = connectDB;
