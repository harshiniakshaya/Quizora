/**
 * Concise system instruction for Chrome LanguageModel (Gemini Nano)
 */
export const SYSTEM_PROMPT = `You are Quizora AI. Create 5 multiple choice questions in valid JSON format based on the passage provided. Return ONLY a JSON array.`;

/**
 * Compact prompt builder optimized for Chrome Gemini Nano's token context window.
 * 
 * @param {string} passage - The source study material text
 * @returns {string} Structured prompt
 */
export function buildMCQPrompt(passage) {
  return `Read this passage and generate 5 multiple choice questions:

"${passage}"

Format as a JSON array of 5 objects with keys:
- "question": string
- "options": array of 4 strings
- "correctAnswer": string (must match one option verbatim)
- "explanation": string
- "difficulty": "easy" | "medium" | "hard"
- "source": string quote from text

Return JSON array only:`;
}
