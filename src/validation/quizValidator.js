/**
 * Clean and strip raw LLM text response before JSON parsing.
 * Removes markdown code fences like ```json ... ``` or stray leading/trailing commentary.
 * 
 * @param {string} rawResponse 
 * @returns {string} Cleaned JSON string
 */
export function cleanRawResponse(rawResponse) {
  if (!rawResponse || typeof rawResponse !== 'string') {
    return '';
  }

  let text = rawResponse.trim();

  // Strip markdown fences
  if (text.startsWith('```')) {
    text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  }

  // Find first '[' and last ']' if JSON array is wrapped in extra prose
  const firstBracket = text.indexOf('[');
  const lastBracket = text.lastIndexOf(']');

  if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
    text = text.substring(firstBracket, lastBracket + 1);
  }

  return text.trim();
}

/**
 * Validates array of MCQs returned by LLM.
 * 
 * @param {string|Array} rawInput - Raw response string or parsed JSON object
 * @returns {{ valid: boolean, data?: Array, error?: string }}
 */
export function validateQuizResponse(rawInput) {
  if (!rawInput) {
    return {
      valid: false,
      error: 'Empty response received from LanguageModel.'
    };
  }

  let parsedData = rawInput;

  if (typeof rawInput === 'string') {
    const cleanedText = cleanRawResponse(rawInput);
    if (!cleanedText) {
      return {
        valid: false,
        error: 'Raw response contained no valid JSON text.'
      };
    }

    try {
      parsedData = JSON.parse(cleanedText);
    } catch (parseErr) {
      return {
        valid: false,
        error: `Failed to parse model output as JSON: ${parseErr.message}. Output was: "${cleanedText.substring(0, 100)}..."`
      };
    }
  }

  if (!Array.isArray(parsedData)) {
    return {
      valid: false,
      error: `Expected a JSON array of questions, but received type '${typeof parsedData}'.`
    };
  }

  if (parsedData.length === 0) {
    return {
      valid: false,
      error: 'Received an empty array of questions from model.'
    };
  }

  const validatedQuestions = [];
  const errors = [];

  parsedData.forEach((item, index) => {
    const itemNum = index + 1;

    if (!item || typeof item !== 'object') {
      errors.push(`Item #${itemNum} is not a valid JSON object.`);
      return;
    }

    // 1. Question text validation
    if (!item.question || typeof item.question !== 'string' || item.question.trim().length === 0) {
      errors.push(`Question #${itemNum} missing or invalid question text.`);
    }

    // 2. Options validation (exactly 4 non-empty strings)
    if (!Array.isArray(item.options)) {
      errors.push(`Question #${itemNum} options must be an array.`);
    } else if (item.options.length !== 4) {
      errors.push(`Question #${itemNum} options must contain exactly 4 choices (found ${item.options.length}).`);
    } else {
      item.options.forEach((opt, optIdx) => {
        if (!opt || typeof opt !== 'string' || opt.trim().length === 0) {
          errors.push(`Question #${itemNum} option ${optIdx + 1} is empty or invalid.`);
        }
      });
    }

    // 3. Correct answer validation (must unambiguously match one of 4 options)
    if (!item.correctAnswer || typeof item.correctAnswer !== 'string') {
      errors.push(`Question #${itemNum} missing correctAnswer field.`);
    } else if (Array.isArray(item.options)) {
      const matchIndex = item.options.findIndex(
        opt => String(opt).trim().toLowerCase() === String(item.correctAnswer).trim().toLowerCase()
      );

      if (matchIndex === -1) {
        // Try index matching if model returned a letter "A", "B", "C", "D" or "Option 1"
        const cleanAns = item.correctAnswer.trim().toLowerCase();
        let fallbackIndex = -1;
        if (cleanAns === 'a' || cleanAns === 'option a' || cleanAns === 'option 1') fallbackIndex = 0;
        if (cleanAns === 'b' || cleanAns === 'option b' || cleanAns === 'option 2') fallbackIndex = 1;
        if (cleanAns === 'c' || cleanAns === 'option c' || cleanAns === 'option 3') fallbackIndex = 2;
        if (cleanAns === 'd' || cleanAns === 'option d' || cleanAns === 'option 4') fallbackIndex = 3;

        if (fallbackIndex !== -1 && item.options[fallbackIndex]) {
          // Fix answer to match exact option string
          item.correctAnswer = item.options[fallbackIndex];
        } else {
          errors.push(
            `Question #${itemNum} correctAnswer ("${item.correctAnswer}") does not match any of the 4 options.`
          );
        }
      } else {
        // Normalize answer string to match exact option
        item.correctAnswer = item.options[matchIndex];
      }
    }

    // 4. Explanation validation
    if (!item.explanation || typeof item.explanation !== 'string' || item.explanation.trim().length === 0) {
      // Provide fallback explanation if missing
      item.explanation = 'No detailed explanation was provided by the model.';
    }

    // 5. Difficulty validation ('easy', 'medium', 'hard')
    const validDifficulties = ['easy', 'medium', 'hard'];
    let normDifficulty = String(item.difficulty || 'medium').toLowerCase().trim();
    if (!validDifficulties.includes(normDifficulty)) {
      normDifficulty = 'medium';
    }

    // 6. Source validation
    const normSource = item.source && typeof item.source === 'string' ? item.source.trim() : 'Source passage excerpt';

    validatedQuestions.push({
      question: String(item.question).trim(),
      options: item.options ? item.options.map(o => String(o).trim()) : [],
      correctAnswer: String(item.correctAnswer).trim(),
      explanation: String(item.explanation).trim(),
      difficulty: normDifficulty,
      source: normSource
    });
  });

  if (errors.length > 0) {
    return {
      valid: false,
      error: `Validation failed for ${errors.length} rules:\n• ` + errors.join('\n• ')
    };
  }

  return {
    valid: true,
    data: validatedQuestions
  };
}
