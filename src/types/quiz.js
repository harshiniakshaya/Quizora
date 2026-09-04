/**
 * @typedef {'easy' | 'medium' | 'hard'} Difficulty
 * 
 * @typedef {Object} MCQ
 * @property {string} question - The question text
 * @property {string[]} options - Exactly 4 multiple choice option strings
 * @property {string} correctAnswer - Unambiguous string matching one of the options
 * @property {string} explanation - Detailed explanation of why the answer is correct
 * @property {Difficulty} difficulty - Difficulty level (easy, medium, hard)
 * @property {string} source - Direct quotation/excerpt from source passage supporting the question
 * 
 * @typedef {'idle' | 'checking' | 'downloading' | 'generating' | 'ready' | 'error' | 'unavailable'} ModelStatus
 * 
 * @typedef {Object} ValidationResult
 * @property {boolean} valid - Whether validation succeeded
 * @property {MCQ[]} [data] - Validated MCQ array
 * @property {string} [error] - Error message if invalid
 */

export {};
