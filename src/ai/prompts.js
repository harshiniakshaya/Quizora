/**
 * System prompt for Chrome LanguageModel (Gemini Nano)
 */
export const SYSTEM_PROMPT = `You are Quizora, an on-device AI study assistant. Generate multiple choice questions in valid JSON format. Return ONLY a raw JSON object. No Markdown code fences (\`\`\`json), no preamble, no commentary.`;

/**
 * Builds prompt string for Chrome Gemini Nano with full-passage coverage and anti-duplication rules.
 * 
 * @param {string} passage - Source study passage text
 * @param {number} count - Requested number of questions
 * @param {Array} existingQuestions - Currently displayed questions to exclude
 * @returns {string} Prompt string
 */
export function buildMCQPrompt(passage, count = 5, existingQuestions = []) {
  let existingBlock = '';
  if (Array.isArray(existingQuestions) && existingQuestions.length > 0) {
    const existingTexts = existingQuestions.map((q, i) => `${i + 1}. ${q.question}`).join('\n');
    existingBlock = `
EXCLUDE THESE ALREADY ASKED QUESTIONS (DO NOT DUPLICATE OR REPEAT SIMILAR CONCEPTS):
${existingTexts}
`;
  }

  return `Passage:
"${passage}"
${existingBlock}
Task: Generate exactly ${count} multiple choice questions based on the passage.

CRITICAL COVERAGE RULES:
1. READ THE ENTIRE PASSAGE from beginning to end before generating questions.
2. Distribute the questions evenly across the BEGINNING, MIDDLE, and END sections of the text.
3. Do NOT generate all questions from just one section or paragraph.
4. Use ONLY information explicitly present in the passage.
5. Make sure every new question is meaningfully different from any existing questions listed above.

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
- Return ONLY the raw JSON object starting with '{' and ending with '}'.
- Do NOT use markdown code blocks (\`\`\`json).
- "correctAnswer" must be an integer index: 0, 1, 2, or 3.
- Keep explanations and quotes concise.

JSON Object (${count} questions):`;
}
