function parseHealthResponse(rawText) {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/```$/i, '')
    .trim();

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    parsed = {
      sickGuess: 'The AI could not be sure.',
      confidence: 'unsure',
      answer: cleaned,
      callDoctor: true,
      doctorReason: 'The answer was not clear enough to rely on by itself.',
    };
  }

  const confidence = String(parsed.confidence || 'unsure').toLowerCase();
  const callDoctor = parsed.callDoctor === true || !['high'].includes(confidence);

  return {
    sickGuess: String(parsed.sickGuess || 'The AI is not sure.'),
    confidence,
    answer: String(parsed.answer || 'Please ask a doctor for help deciding what to do next.'),
    callDoctor,
    doctorReason: String(
      parsed.doctorReason ||
        'The AI is not fully sure, so a doctor should help you decide what to do next.',
    ),
  };
}

function makeUserMessage(body) {
  const kind = body.kind === 'question' ? 'real health question' : 'symptoms';
  const parts = [`The user is sharing ${kind}:\n${body.message.trim()}`];

  if (body.includeBodyNumbers && body.bodyNumbers) {
    parts.push(
      `The user chose to share these body numbers:\nTemperature: ${body.bodyNumbers.temperatureF || 'not provided'} °F\nHeart rate: ${body.bodyNumbers.heartRateBpm || 'not provided'} bpm`,
    );
  }

  return parts.join('\n\n');
}

module.exports = { makeUserMessage, parseHealthResponse };
