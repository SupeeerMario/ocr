const app = require('../backend/index'); // adjust path if needed
const serverless = require('serverless-http');

// Wrap Express in serverless
module.exports = app;
module.exports.handler = serverless(app);
