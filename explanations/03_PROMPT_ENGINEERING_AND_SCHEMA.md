# Prompt Engineering & JSON Schema Validation

This document explains how Quizora formats prompts for Gemini Nano and validates structured JSON output.

---

## 1. Context Window & Token Limits

Chrome's Gemini Nano has a strict **1,024-token context window limit**.

To ensure reliable performance:
- **System Prompt**: Kept extremely concise (`You are Quizora AI. Create 5 multiple choice questions...`).
- **User Prompt**: Contains the passage and compact structural rules.
- **No Embedded Schemas**: Avoids embedding huge raw JSON schema strings inside the prompt text, ensuring the prompt comfortably fits within the 1024-token budget.

---

## 2. Target JSON Schema

Gemini Nano is instructed to return a JSON object formatted as:

```json
{
  "questions": [
    {
      "question": "Which React hook manages stateful values?",
      "options": ["useEffect", "useState", "useContext", "useReducer"],
      "correctAnswer": 1,
      "explanation": "useState is the primary hook for adding stateful values.",
      "difficulty": "easy",
      "sourceQuote": "The useState hook provides stateful value persistence."
    }
  ]
}
```

---

## 3. Robust Validation Pipeline (`quizValidator.js`)

Before rendering questions to the user, Quizora executes a 5-step validation check:

1. **Markdown Fence Stripping**: Strips markdown wrappers like ```json ... ``` from the raw string.
2. **JSON Parsing**: Safely parses the cleaned output into JavaScript objects.
3. **Array Inspection**: Checks for `{ "questions": [...] }` array containing exactly 5 question objects.
4. **Option & Index Normalization**:
   - Ensures `options` has 4 non-empty strings.
   - Normalizes `correctAnswer` whether Gemini Nano returns an integer index (`0`, `1`, `2`, `3`) or verbatim option text.
5. **Quote & Explanation Verification**: Ensures `sourceQuote`, `explanation`, and `difficulty` are present.
