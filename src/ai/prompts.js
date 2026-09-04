/**
 * System prompt for Chrome LanguageModel (Gemini Nano)
 */
export const SYSTEM_PROMPT = `You are Quizora, an on-device AI study assistant. Generate exactly 5 multiple-choice questions from the passage provided. Return ONLY valid JSON.`;

/**
 * Builds prompt string for Chrome Gemini Nano.
 * 
 * @param {string} passage - Source study passage text
 * @returns {string} Prompt string
 */
export function buildMCQPrompt(passage) {
  return `Read this technical passage and generate 5 multiple choice questions:

"${passage}"

Return a JSON object matching this structure:
{
  "questions": [
    {
      "question": "question text",
      "options": ["option 0", "option 1", "option 2", "option 3"],
      "correctAnswer": 0,
      "explanation": "explanation why answer is correct",
      "difficulty": "medium",
      "sourceQuote": "exact quote from passage"
    }
  ]
}

Ensure "correctAnswer" is the 0-based index (0, 1, 2, or 3) of the correct option.
Return JSON only:`;
}
