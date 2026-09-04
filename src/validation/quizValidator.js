/**
 * Cleans raw LLM response string by safely stripping markdown code block fences and extra prose.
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
 * Validates object/array of MCQs returned by Chrome Gemini Nano.
 * 
 * @param {string|Object} rawInput 
 * @returns {{ valid: boolean, data?: Array, error?: string }}
 */
export function validateQuizResponse(rawInput) {
  // 1. Safely check for empty or non-string input
  if (!rawInput) {
    console.warn('[Quizora AI] Gemini Nano returned an empty response.');
    return { 
      valid: false, 
      error: 'Gemini Nano returned an incomplete response. Please try Generate Again.' 
    };
  }

  let parsedData = rawInput;

  if (typeof rawInput === 'string') {
    // 2. Log raw Gemini Nano response metadata (safe logging without exposing sensitive data)
    console.log(`[Quizora AI] Received raw response from Gemini Nano (${rawInput.length} chars).`);
    console.log('[Quizora AI] Raw output preview:', rawInput.length > 200 ? rawInput.substring(0, 200) + '...' : rawInput);

    const cleanedText = cleanRawResponse(rawInput);

    if (!cleanedText || cleanedText.length === 0) {
      return {
        valid: false,
        error: 'Gemini Nano returned an incomplete response. Please try Generate Again.'
      };
    }

    try {
      parsedData = JSON.parse(cleanedText);
    } catch (err) {
      console.warn('[Quizora AI] JSON parse error:', err.message, 'Cleaned text was:', cleanedText);
      return {
        valid: false,
        error: 'Gemini Nano returned an incomplete response. Please try Generate Again.'
      };
    }
  }

  // 3. Support both { "questions": [...] } object and raw [...] array
  let questionList = Array.isArray(parsedData) ? parsedData : parsedData?.questions;

  if (!Array.isArray(questionList) || questionList.length === 0) {
    return {
      valid: false,
      error: 'Gemini Nano returned an incomplete response. Please try Generate Again.'
    };
  }

  const validatedQuestions = [];

  for (let i = 0; i < questionList.length; i++) {
    const item = questionList[i];
    const num = i + 1;

    if (!item || typeof item !== 'object') {
      return { valid: false, error: `Question #${num} is malformed.` };
    }

    if (!item.question || typeof item.question !== 'string' || item.question.trim().length === 0) {
      return { valid: false, error: `Question #${num} is missing text.` };
    }

    if (!Array.isArray(item.options) || item.options.length !== 4) {
      return { valid: false, error: `Question #${num} options must contain exactly 4 choices.` };
    }

    const options = item.options.map(o => String(o).trim());
    let correctAnswerString = '';

    // Validate correctAnswer as index (0..3) or string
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
        
        if (idx !== -1 && options[idx]) {
          correctAnswerString = options[idx];
        } else {
          correctAnswerString = options[0];
        }
      }
    } else {
      correctAnswerString = options[0];
    }

    const difficulty = ['easy', 'medium', 'hard'].includes(String(item.difficulty || '').toLowerCase())
      ? String(item.difficulty).toLowerCase()
      : 'medium';

    const source = String(item.sourceQuote || item.source || 'Passage excerpt').trim();
    const explanation = String(item.explanation || 'Detailed explanation supporting correct option.').trim();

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
