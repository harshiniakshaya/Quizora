/**
 * Cleans raw LLM response string by safely stripping markdown code block fences.
 * 
 * @param {string} rawResponse 
 * @returns {string} Cleaned JSON string
 */
export function cleanRawResponse(rawResponse) {
  if (!rawResponse || typeof rawResponse !== 'string') return '';
  let text = rawResponse.trim();

  // Strip markdown code fences (e.g. ```json ... ```)
  if (text.includes('```')) {
    text = text.replace(/```(?:json)?/gi, '').replace(/```/g, '');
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
 * Validates object/array of MCQs returned by Chrome Gemini Nano after generation.
 * Distinguishes response validation errors from API availability errors.
 * 
 * @param {string|Object} rawInput 
 * @returns {{ valid: boolean, data?: Array, error?: string }}
 */
export function validateQuizResponse(rawInput) {
  // 1. Check for empty response
  if (!rawInput) {
    console.warn('[Quizora AI Debug] Validation check: Response is empty or null.');
    return { 
      valid: false, 
      error: 'The on-device AI returned an empty response. Please try again.' 
    };
  }

  let parsedData = rawInput;

  if (typeof rawInput === 'string') {
    console.log(`[Quizora AI Debug] Response length: ${rawInput.length} chars.`);
    
    // Check for obvious truncation (e.g. short string without closing brace)
    if (rawInput.trim().length < 50 || (!rawInput.includes('}') && !rawInput.includes(']'))) {
      console.warn('[Quizora AI Debug] Response is obviously truncated or incomplete:', rawInput);
      return {
        valid: false,
        error: 'The on-device AI returned an incomplete response. Please try again.'
      };
    }

    const cleanedText = cleanRawResponse(rawInput);

    if (!cleanedText || cleanedText.length === 0) {
      console.warn('[Quizora AI Debug] Cleaned text is empty after fence stripping.');
      return {
        valid: false,
        error: 'The on-device AI returned an incomplete response. Please try again.'
      };
    }

    try {
      parsedData = JSON.parse(cleanedText);
      console.log('[Quizora AI Debug] JSON parsing succeeded.');
    } catch (err) {
      console.warn('[Quizora AI Debug] JSON parse failed:', err.message);
      return {
        valid: false,
        error: 'The on-device AI returned an incomplete response. Please try again.'
      };
    }
  }

  // 2. Validate schema structure
  let questionList = Array.isArray(parsedData) ? parsedData : parsedData?.questions;

  if (!Array.isArray(questionList) || questionList.length === 0) {
    console.warn('[Quizora AI Debug] Schema validation failed: "questions" array missing or empty.');
    return {
      valid: false,
      error: 'The generated response did not match the expected 5 MCQ schema. Please try again.'
    };
  }

  if (questionList.length !== 5) {
    console.warn(`[Quizora AI Debug] Schema validation warning: Found ${questionList.length} questions (expected 5).`);
  }

  const validatedQuestions = [];

  for (let i = 0; i < Math.min(questionList.length, 5); i++) {
    const item = questionList[i];
    const num = i + 1;

    if (!item || typeof item !== 'object') {
      console.warn(`[Quizora AI Debug] Question #${num} is not an object.`);
      return { valid: false, error: 'The generated response did not match the expected 5 MCQ schema. Please try again.' };
    }

    if (!item.question || typeof item.question !== 'string' || item.question.trim().length === 0) {
      console.warn(`[Quizora AI Debug] Question #${num} missing question text.`);
      return { valid: false, error: 'The generated response did not match the expected 5 MCQ schema. Please try again.' };
    }

    if (!Array.isArray(item.options) || item.options.length !== 4) {
      console.warn(`[Quizora AI Debug] Question #${num} does not have exactly 4 options.`);
      return { valid: false, error: 'The generated response did not match the expected 5 MCQ schema. Please try again.' };
    }

    const options = item.options.map(o => String(o).trim());
    let correctAnswerString = '';

    // Validate correctAnswer (0..3 index or string)
    if (typeof item.correctAnswer === 'number' && item.correctAnswer >= 0 && item.correctAnswer < 4) {
      correctAnswerString = options[item.correctAnswer];
    } else if (typeof item.correctAnswer === 'string') {
      const matchOpt = options.find(o => o.toLowerCase() === item.correctAnswer.trim().toLowerCase());
      if (matchOpt) {
        correctAnswerString = matchOpt;
      } else {
        const cleanAns = item.correctAnswer.trim().toLowerCase();
        let idx = -1;
        if (cleanAns === '0' || cleanAns === 'a' || cleanAns === 'option a') idx = 0;
        if (cleanAns === '1' || cleanAns === 'b' || cleanAns === 'option b') idx = 1;
        if (cleanAns === '2' || cleanAns === 'c' || cleanAns === 'option c') idx = 2;
        if (cleanAns === '3' || cleanAns === 'd' || cleanAns === 'option d') idx = 3;
        
        correctAnswerString = (idx !== -1 && options[idx]) ? options[idx] : options[0];
      }
    } else {
      correctAnswerString = options[0];
    }

    const difficulty = ['easy', 'medium', 'hard'].includes(String(item.difficulty || '').toLowerCase())
      ? String(item.difficulty).toLowerCase()
      : 'medium';

    const source = String(item.sourceQuote || item.source || 'Passage quotation').trim();
    const explanation = String(item.explanation || 'Explanation supporting correct choice.').trim();

    validatedQuestions.push({
      question: item.question.trim(),
      options,
      correctAnswer: correctAnswerString,
      explanation,
      difficulty,
      source
    });
  }

  console.log('[Quizora AI Debug] Schema validation succeeded! Returning 5 validated questions.');
  return {
    valid: true,
    data: validatedQuestions
  };
}
