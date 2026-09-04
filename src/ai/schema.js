/**
 * JSON Schema helper for Quizora Gemini Nano MCQ Generation.
 * Supports dynamic question counts (default 5).
 * 
 * @param {number} count 
 * @returns {Object} JSON Schema
 */
export function getMcqQuizSchema(count = 5) {
  return {
    type: "object",
    properties: {
      questions: {
        type: "array",
        minItems: 1,
        maxItems: count,
        items: {
          type: "object",
          properties: {
            question: { type: "string" },
            options: {
              type: "array",
              items: { type: "string" },
              minItems: 4,
              maxItems: 4
            },
            correctAnswer: { type: "number" }, // 0, 1, 2, or 3
            explanation: { type: "string" },
            difficulty: { type: "string", enum: ["easy", "medium", "hard"] },
            sourceQuote: { type: "string" }
          },
          required: ["question", "options", "correctAnswer", "explanation", "sourceQuote"]
        }
      }
    },
    required: ["questions"]
  };
}
