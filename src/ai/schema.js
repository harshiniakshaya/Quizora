/**
 * JSON Schema for Quizora Chrome Built-in AI (Gemini Nano) MCQ Generation.
 * Strictly requires 5 Multiple Choice Questions.
 */
export const MCQ_QUIZ_SCHEMA = {
  type: "object",
  properties: {
    questions: {
      type: "array",
      minItems: 5,
      maxItems: 5,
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
          correctAnswer: { type: "number" }, // 0, 1, 2, or 3 index or string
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
