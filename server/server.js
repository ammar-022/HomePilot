// Entry point: loads environment variables, connects to MongoDB, then starts Express.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const connectDB = require('./config/db');

async function start() {
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 16) {
    console.error('SESSION_SECRET is missing or too short. Check your .env file.');
    process.exit(1);
  }
  try {
    await connectDB();
  } catch (err) {
    console.error('Could not connect to MongoDB. Check MONGODB_URI and MongoDB Atlas Network Access.');
    console.error(err.message);
    process.exit(1);
  }
  const app = require('./app'); // required after dotenv so app.js can read the variables
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`HomePilot server running on http://localhost:${port}`));
}

start();
