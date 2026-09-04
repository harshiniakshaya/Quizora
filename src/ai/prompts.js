import { getSchemaDescription } from './schema.js';

/**
 * System instruction for Chrome LanguageModel
 */
export const SYSTEM_PROMPT = `You are Quizora, an expert AI educational assistant. 
Your job is to read technical study passages and construct high-quality, rigorous Multiple Choice Questions (MCQs) for active recall practice.

Rules:
1. Generate exactly 5 distinct multiple choice questions based strictly on the provided passage.
2. Output MUST be valid JSON adhering exactly to the specified JSON Schema. Do NOT include markdown code blocks (\`\`\`json), comments, or introductory text.
3. Each question must have exactly 4 plausible option choices.
4. "correctAnswer" MUST be identical to one of the strings listed in "options".
5. "difficulty" must be one of: "easy", "medium", or "hard".
6. "source" must be a direct excerpt or sentence quote from the passage.`;

/**
 * Builds prompt string for generating 5 MCQs from a text passage.
 * 
 * @param {string} passage - The source study material text
 * @returns {string} Fully structured prompt for local model
 */
export function buildMCQPrompt(passage) {
  return `Generate exactly 5 Multiple Choice Questions based on the following study passage.

PASSAGE:
"""
${passage}
"""

TARGET JSON SCHEMA:
${getSchemaDescription()}

Output ONLY raw JSON array matching the target schema:`;
}
