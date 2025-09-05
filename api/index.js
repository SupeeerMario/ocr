const app = require('../backend/index'); // import Express app
const serverless = require('serverless-http');

// Wrap Express app for Vercel
module.exports = serverless(app);
