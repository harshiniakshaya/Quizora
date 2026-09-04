/**
 * System prompt for Chrome LanguageModel (Gemini Nano)
 */
export const SYSTEM_PROMPT = `You are Quizora, an on-device AI study assistant. Generate exactly 5 multiple choice questions in valid JSON format. Return ONLY a JSON object. No Markdown code fences (\`\`\`json), no preamble, no commentary.`;

/**
 * Builds prompt string for Chrome Gemini Nano, optimized for concise output to avoid truncation.
 * 
 * @param {string} passage - Source study passage text
 * @returns {string} Prompt string
 */
export function buildMCQPrompt(passage) {
  return `Passage:
"${passage}"

Task: Generate 5 multiple choice questions based on the passage.

Strict Output Format (RAW JSON ONLY, NO MARKDOWN):
{
  "questions": [
    {
      "question": "Concise question text",
      "options": ["Choice 0", "Choice 1", "Choice 2", "Choice 3"],
      "correctAnswer": 0,
      "explanation": "Short 1-sentence explanation",
      "sourceQuote": "Short quote from passage"
    }
  ]
}

Rules:
1. Return ONLY the raw JSON object starting with '{' and ending with '}'.
2. Do NOT use markdown code blocks (\`\`\`json).
3. "correctAnswer" must be an integer index: 0, 1, 2, or 3.
4. Keep explanations and quotes concise so the output is complete and not truncated.

JSON Object:`;
}
