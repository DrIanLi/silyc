const { askOpenAI } = require('../health-helper/ai-helper/askOpenAI');
const { makeUserMessage, parseHealthResponse } = require('../health-helper/ai-helper/healthApi');

function sendJson(response, statusCode, payload) {
  response.status(statusCode).setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  response.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  response.json(payload);
}

function sendError(response, statusCode, code, message, fix) {
  sendJson(response, statusCode, { code, error: { message, fix } });
}

function readBody(request) {
  if (!request.body) return {};
  if (typeof request.body === 'object') return request.body;
  try {
    return JSON.parse(request.body);
  } catch {
    return {};
  }
}

module.exports = async function handler(request, response) {
  if (request.method === 'OPTIONS') {
    response.status(204).end();
    return;
  }

  if (request.method !== 'POST') {
    sendError(
      response,
      405,
      'METHOD_NOT_ALLOWED',
      'That Health Helper route only accepts a POST request.',
      'Use the Health Helper app to send a question.',
    );
    return;
  }

  const body = readBody(request);
  if (!body.message || typeof body.message !== 'string' || !body.message.trim()) {
    sendError(
      response,
      400,
      'MISSING_MESSAGE',
      'Please enter a health question or symptom.',
      'Type a message in the Health Helper app, then try again.',
    );
    return;
  }

  try {
    const rawAnswer = await askOpenAI(makeUserMessage(body));
    sendJson(response, 200, parseHealthResponse(rawAnswer));
  } catch (error) {
    const errorCode = error.code || 'HELPER_ERROR';
    const errorMessage = error.message || 'The Health Helper request failed.';
    const errorFix = error.fix || 'Check the Vercel environment variables and try again.';
    console.error(`[health-helper] ${errorCode}: ${errorMessage}`);
    console.error(`[health-helper] fix: ${errorFix}`);
    sendError(response, 503, errorCode, errorMessage, errorFix);
  }
};
