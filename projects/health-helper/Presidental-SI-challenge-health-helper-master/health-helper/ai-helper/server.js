const http = require('node:http');
const os = require('node:os');
const { askOpenAI } = require('./askOpenAI');
const { makeUserMessage, parseHealthResponse } = require('./healthApi');

const PORT = Number(process.env.AI_HELPER_PORT || 8787);

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  });
  response.end(JSON.stringify(payload));
}

function sendError(response, statusCode, code, message, fix) {
  sendJson(response, statusCode, {
    code,
    error: { message, fix },
  });
}

function readRequestBody(request) {
  return new Promise((resolve, reject) => {
    let raw = '';
    request.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 12000) {
        reject(new Error('Request is too large'));
        request.destroy();
      }
    });
    request.on('end', () => resolve(raw));
    request.on('error', reject);
  });
}

const server = http.createServer(async (request, response) => {
  if (request.method === 'OPTIONS') {
    sendJson(response, 204, {});
    return;
  }

  if (request.method === 'GET' && request.url === '/health') {
    sendJson(response, 200, { ok: true, service: 'Health Helper AI helper' });
    return;
  }

  if (request.method !== 'POST' || request.url !== '/ask') {
    sendError(
      response,
      404,
      'NOT_FOUND',
      'That Health Helper helper route was not found.',
      'Use the Health Helper app or send a POST request to /ask.',
    );
    return;
  }

  try {
    const body = JSON.parse(await readRequestBody(request));
    if (!body.message || typeof body.message !== 'string') {
      sendError(
        response,
        400,
        'MISSING_MESSAGE',
        'Please enter a health question or symptom.',
        'Type a message in the Health Helper app, then try again.',
      );
      return;
    }

    const rawAnswer = await askOpenAI(makeUserMessage(body));
    sendJson(response, 200, parseHealthResponse(rawAnswer));
  } catch (error) {
    const errorCode = error.code || 'HELPER_ERROR';
    const errorMessage = error.message || 'The Health Helper request failed.';
    const errorFix = error.fix || 'Check the helper setup and try again.';
    console.error(`[health-helper] ${errorCode}: ${errorMessage}`);
    console.error(`[health-helper] fix: ${errorFix}`);
    sendError(response, 503, errorCode, errorMessage, errorFix);
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Health Helper AI helper is running on port ${PORT}.`);
  console.log(`Local check: http://127.0.0.1:${PORT}/health`);

  const interfaces = os.networkInterfaces();
  Object.values(interfaces)
    .flat()
    .filter((entry) => entry && entry.family === 'IPv4' && !entry.internal)
    .forEach((entry) => console.log(`Phone URL: http://${entry.address}:${PORT}`));
});
