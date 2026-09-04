/**
 * Cleans raw LLM response string by stripping markdown code block fences.
 * 
 * @param {string} rawResponse 
 * @returns {string} Cleaned JSON string
 */
export function cleanRawResponse(rawResponse) {
  if (!rawResponse || typeof rawResponse !== 'string') return '';
  let text = rawResponse.trim();
  if (text.startsWith('```')) {
    text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  }
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    text = text.substring(firstBrace, lastBrace + 1);
  } else {
    const firstBracket = text.indexOf('[');
    const lastBracket = text.lastIndexOf(']');
    if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
      text = text.substring(firstBracket, lastBracket + 1);
    }
  }
  return text.trim();
}

/**
 * Validates array/object of MCQs returned by Chrome Gemini Nano.
 * 
 * @param {string|Object} rawInput 
 * @returns {{ valid: boolean, data?: Array, error?: string }}
 */
export function validateQuizResponse(rawInput) {
  if (!rawInput) {
    return { valid: false, error: 'Empty response received from Chrome LanguageModel.' };
  }

  let parsedData = rawInput;

  if (typeof rawInput === 'string') {
    const cleanedText = cleanRawResponse(rawInput);
    try {
      parsedData = JSON.parse(cleanedText);
    } catch (err) {
      return {
        valid: false,
        error: `Failed to parse Gemini Nano output as JSON: ${err.message}`
      };
    }
  }

  // Support both { "questions": [...] } and raw [...] array
  let questionList = Array.isArray(parsedData) ? parsedData : parsedData?.questions;

  if (!Array.isArray(questionList) || questionList.length === 0) {
    return {
      valid: false,
      error: 'Expected JSON object with "questions" array containing 5 MCQs.'
    };
  }

  const validatedQuestions = [];

  for (let i = 0; i < questionList.length; i++) {
    const item = questionList[i];
    const num = i + 1;

    if (!item || typeof item !== 'object') {
      return { valid: false, error: `Question #${num} is not a valid object.` };
    }

    if (!item.question || typeof item.question !== 'string' || item.question.trim().length === 0) {
      return { valid: false, error: `Question #${num} is missing question text.` };
    }

    if (!Array.isArray(item.options) || item.options.length !== 4) {
      return { valid: false, error: `Question #${num} must have an "options" array with exactly 4 choices.` };
    }

    const options = item.options.map(o => String(o).trim());
    let correctAnswerString = '';

    // Handle correctAnswer as index 0, 1, 2, 3 OR string
    if (typeof item.correctAnswer === 'number' && item.correctAnswer >= 0 && item.correctAnswer < 4) {
      correctAnswerString = options[item.correctAnswer];
    } else if (typeof item.correctAnswer === 'string') {
      const matchOpt = options.find(o => o.toLowerCase() === item.correctAnswer.trim().toLowerCase());
      if (matchOpt) {
        correctAnswerString = matchOpt;
      } else {
        // Fallback check if it's "0", "1", "2", "3" or "A", "B", "C", "D"
        const cleanAns = item.correctAnswer.trim().toLowerCase();
        let idx = -1;
        if (cleanAns === '0' || cleanAns === 'a' || cleanAns === 'option a') idx = 0;
        if (cleanAns === '1' || cleanAns === 'b' || cleanAns === 'option b') idx = 1;
        if (cleanAns === '2' || cleanAns === 'c' || cleanAns === 'option c') idx = 2;
        if (cleanAns === '3' || cleanAns === 'd' || cleanAns === 'option d') idx = 3;
        
        if (idx !== -1 && options[idx]) {
          correctAnswerString = options[idx];
        } else {
          return { valid: false, error: `Question #${num} correctAnswer ("${item.correctAnswer}") does not match any option.` };
        }
      }
    } else {
      correctAnswerString = options[0]; // fallback default to first option
    }

    const difficulty = ['easy', 'medium', 'hard'].includes(String(item.difficulty || '').toLowerCase())
      ? String(item.difficulty).toLowerCase()
      : 'medium';

    const source = String(item.sourceQuote || item.source || 'Passage excerpt').trim();
    const explanation = String(item.explanation || 'Detailed explanation supporting the correct choice.').trim();

    validatedQuestions.push({
      question: item.question.trim(),
      options,
      correctAnswer: correctAnswerString,
      explanation,
      difficulty,
      source
    });
  }

  return {
    valid: true,
    data: validatedQuestions
  };
}
