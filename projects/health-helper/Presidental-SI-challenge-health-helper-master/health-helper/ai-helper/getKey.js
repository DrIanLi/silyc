/* global __dirname */

const fs = require('node:fs');
const path = require('node:path');
let dotenv;

try {
  dotenv = require('dotenv');
} catch {
  // Vercel supplies KEYGEN_URL and KEYGEN_TOKEN directly as environment variables.
}

const appFolder = path.resolve(__dirname, '..');
const workspaceFolder = path.resolve(appFolder, '..');
const envCandidates = [
  path.join(appFolder, '.env'),
  path.join(appFolder, '..', '.env'),
  path.join(workspaceFolder, '.env'),
];
const envPath = envCandidates.find((candidate) => fs.existsSync(candidate));

if (envPath && dotenv) {
  dotenv.config({ path: envPath });
}

let cached = null;

function makeError(code, message, fix) {
  const error = new Error(message);
  error.code = code;
  error.fix = fix;
  return error;
}

function getKeygenUrl() {
  const value = String(process.env.KEYGEN_URL || '').trim();
  if (!value || value.toLowerCase() === 'paste-here') {
    throw makeError(
      'MISSING_KEYGEN_URL',
      'The MindDo key service is not configured yet.',
      'Put the real KEYGEN_URL in health-helper/.env locally or in Vercel environment settings online.',
    );
  }
  return value.replace(/\/+$/, '');
}

function getKeygenToken() {
  const value = String(process.env.KEYGEN_TOKEN || '').trim();
  if (!value || value.toLowerCase() === 'paste-here') {
    throw makeError(
      'MISSING_KEYGEN_TOKEN',
      'The MindDo key service token is not configured yet.',
      'Put the real KEYGEN_TOKEN in health-helper/.env locally or in Vercel environment settings online.',
    );
  }
  return value;
}

function getExpirationMs(expiresAt) {
  const expirationMs = typeof expiresAt === 'number' ? expiresAt : Date.parse(String(expiresAt));
  if (!Number.isFinite(expirationMs) || expirationMs <= Date.now()) {
    throw makeError(
      'INVALID_KEY_EXPIRATION',
      'MindDo returned an unusable or expired AI key.',
      'Check that MindDo returns a future expiresAt value, then try again.',
    );
  }
  return expirationMs;
}

async function getKey(options = {}) {
  if (!options.forceRefresh && cached && Date.now() < cached.expiresAtMs) {
    return cached.apiKey;
  }

  const keygenUrl = getKeygenUrl();
  const keygenToken = getKeygenToken();
  let response;

  try {
    response = await fetch(`${keygenUrl}/api/lookup-key`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${keygenToken}`,
        'Content-Type': 'application/json',
      },
      body: '{}',
    });
  } catch {
    throw makeError(
      'KEYGEN_NETWORK_ERROR',
      'The MindDo key service could not be reached.',
      'Check the computer internet connection and KEYGEN_URL, then restart the helper.',
    );
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw makeError(
      'KEYGEN_INVALID_RESPONSE',
      'The MindDo key service returned an unreadable response.',
      'Check the MindDo service response and try again.',
    );
  }

  if (!response.ok || payload?.error) {
    const returnedError = payload?.error || {};
    throw makeError(
      returnedError.code || 'KEYGEN_REQUEST_FAILED',
      returnedError.message || 'The MindDo key service could not provide an AI key.',
      returnedError.fix || 'Check KEYGEN_URL and KEYGEN_TOKEN, then try again.',
    );
  }

  if (!payload || typeof payload.apiKey !== 'string' || !payload.apiKey.trim()) {
    throw makeError(
      'KEYGEN_REQUEST_FAILED',
      'The MindDo key service did not provide an AI key.',
      'Check KEYGEN_URL and KEYGEN_TOKEN, then try again.',
    );
  }

  const expiresAtMs = getExpirationMs(payload.expiresAt);
  cached = { apiKey: payload.apiKey.trim(), expiresAtMs };
  return cached.apiKey;
}

function invalidateKey(apiKey) {
  if (cached && cached.apiKey === apiKey) {
    cached = null;
  }
}

module.exports = { getKey, invalidateKey };
