/**
 * JSON Schema for Quizora MCQ Generation.
 * Strictly defines array of 5 Multiple-Choice Questions.
 */
export const MCQ_ITEM_SCHEMA = {
  type: "object",
  properties: {
    question: {
      type: "string",
      description: "Clear and specific question based on the passage."
    },
    options: {
      type: "array",
      items: { type: "string" },
      minItems: 4,
      maxItems: 4,
      description: "Array of exactly 4 distinct candidate answer choices."
    },
    correctAnswer: {
      type: "string",
      description: "The exact option string corresponding to the correct answer. Must match one of the 4 options verbatim."
    },
    explanation: {
      type: "string",
      description: "Clear concise explanation of why the correct answer is right and others are incorrect."
    },
    difficulty: {
      type: "string",
      enum: ["easy", "medium", "hard"],
      description: "Difficulty level of the question."
    },
    source: {
      type: "string",
      description: "Exact quotation or sentence excerpt from the text passage supporting this question."
    }
  },
  required: ["question", "options", "correctAnswer", "explanation", "difficulty", "source"]
};

export const MCQ_QUIZ_SCHEMA = {
  type: "array",
  items: MCQ_ITEM_SCHEMA,
  minItems: 5,
  maxItems: 5,
  description: "An array of exactly 5 multiple choice questions."
};

/**
 * Returns stringified representation of the schema for prompt inclusion
 */
export function getSchemaDescription() {
  return JSON.stringify(MCQ_QUIZ_SCHEMA, null, 2);
}
