/* global __dirname */

const fs = require('node:fs');
const path = require('node:path');
const { getKey, invalidateKey } = require('./getKey');

const appFolder = path.resolve(__dirname, '..');
const workspaceFolder = path.resolve(appFolder, '..');

function readBrief() {
  const briefPath = path.join(workspaceFolder, 'BRIEF.md');
  return fs.readFileSync(briefPath, 'utf8');
}

function makeError(code, message, fix) {
  const error = new Error(message);
  error.code = code;
  error.fix = fix;
  return error;
}

async function callOpenAI(apiKey, systemInstructions, userMessage) {
  try {
    return await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-5.4-mini',
        input: [
          { role: 'system', content: systemInstructions },
          { role: 'user', content: userMessage },
        ],
        max_output_tokens: 500,
      }),
    });
  } catch {
    throw makeError(
      'OPENAI_NETWORK_ERROR',
      'The AI service could not be reached.',
      'Check the computer internet connection, then try again.',
    );
  }
}

function isInvalidKeyResponse(response) {
  return response.status === 401 || response.status === 403;
}

async function askOpenAI(userMessage) {
  const brief = readBrief();
  const systemInstructions = `${brief}

For this app, return only valid JSON with these keys:
{
  "sickGuess": "a short, careful guess",
  "confidence": "high, medium, or unsure",
  "answer": "a helpful answer in under 220 words",
  "callDoctor": true or false,
  "doctorReason": "a short reason, or an empty string"
}
Never claim certainty or give a definitive diagnosis. If the information is not enough, set confidence to "unsure" and callDoctor to true. If the user may need urgent help, say so clearly and tell them to contact local emergency services. Only use information in the user's message and the project brief. Do not ask for private information that the user did not provide.`;

  let apiKey = await getKey();
  let response = await callOpenAI(apiKey, systemInstructions, userMessage);

  // Refresh once when OpenAI rejects the key. There is deliberately no retry loop.
  if (isInvalidKeyResponse(response)) {
    invalidateKey(apiKey);
    apiKey = await getKey({ forceRefresh: true });
    response = await callOpenAI(apiKey, systemInstructions, userMessage);
  }

  if (!response.ok) {
    if (isInvalidKeyResponse(response)) {
      throw makeError(
        'OPENAI_KEY_REJECTED',
        'OpenAI rejected the AI key from MindDo.',
        'Ask MindDo for a valid key, then try again. The server already tried one fresh key.',
      );
    }

    if (response.status === 429) {
      throw makeError(
        'OPENAI_RATE_LIMITED',
        'The AI service is busy right now.',
        'Wait a moment and try again.',
      );
    }

    throw makeError(
      'OPENAI_API_ERROR',
      'The AI service could not answer this request.',
      'Check the MindDo key service and try again.',
    );
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw makeError(
      'OPENAI_INVALID_RESPONSE',
      'The AI returned an unreadable answer.',
      'Try the request again, and check the helper logs if it keeps happening.',
    );
  }

  if (!data.output_text) {
    throw makeError(
      'EMPTY_OPENAI_RESPONSE',
      'The AI returned no answer.',
      'Try the request again, and check the helper logs if it keeps happening.',
    );
  }

  return data.output_text;
}

module.exports = { askOpenAI };
