// Use the local database for development without changing the Atlas settings in .env.
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/finpilot_local';
process.env.PORT = '5000';
process.chdir(__dirname);
require('./server.js');
