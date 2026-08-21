// Entry point. Loads secrets, connects to the database, THEN starts listening.
// Order matters: if the database is unreachable we never open the port at all,
// so the app can't accept requests it has no hope of answering.

require('dotenv').config();

const app = require('./app');
const connectDB = require('./src/config/db');

const PORT = process.env.PORT || 3000;

connectDB()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`Gym Tracker running at http://localhost:${PORT}`);
        });
    })
    .catch((error) => {
        console.error('Could not start the server:', error.message);
        process.exit(1);
    });

// Close the database connection cleanly on Ctrl+C instead of just dying,
// so we do not leave an abandoned connection open on the server.
process.on('SIGINT', async () => {
    const mongoose = require('mongoose');
    await mongoose.connection.close();
    console.log('\nMongoDB connection closed. Bye.');
    process.exit(0);
});
