import { buildMCQPrompt, SYSTEM_PROMPT } from './prompts.js';

/**
 * Detects Chrome's built-in LanguageModel / Prompt API in global scope.
 * Supports standard `ai.languageModel` or `LanguageModel` per Chrome Built-in AI specification.
 */
function getLanguageModelApi() {
  if (typeof LanguageModel !== 'undefined') return LanguageModel;
  if (typeof self !== 'undefined' && self.ai?.languageModel) return self.ai.languageModel;
  if (typeof window !== 'undefined' && window.ai?.languageModel) return window.ai.languageModel;
  return null;
}

/**
 * Checks Chrome Built-in LanguageModel availability state before sending any passage.
 * 
 * @returns {Promise<{ status: 'available'|'downloadable'|'unavailable'|'not_supported', rawStatus: string, message: string }>}
 */
export async function checkModelAvailability() {
  const lm = getLanguageModelApi();

  if (!lm) {
    console.warn('[Quizora AI Debug] LanguageModel API object not found in browser scope.');
    return {
      status: 'not_supported',
      rawStatus: 'missing_api',
      message: 'On-device AI is unavailable in this Chrome environment. Please use a supported Chrome version and device.'
    };
  }

  try {
    let rawStatus = 'unavailable';
    
    if (typeof lm.availability === 'function') {
      rawStatus = await lm.availability();
    } else if (typeof lm.capabilities === 'function') {
      const caps = await lm.capabilities();
      rawStatus = caps.available;
    }

    console.log('[Quizora AI Debug] Raw Chrome API availability returned:', rawStatus);

    let normalized = 'unavailable';
    if (rawStatus === 'available' || rawStatus === 'readily') {
      normalized = 'available';
    } else if (rawStatus === 'downloading' || rawStatus === 'after-download' || rawStatus === 'downloadable') {
      normalized = 'downloadable';
    } else {
      normalized = 'unavailable';
    }

    return {
      status: normalized,
      rawStatus: String(rawStatus),
      message: normalized === 'available' 
        ? 'On-device AI ready'
        : normalized === 'downloadable'
        ? 'Preparing on-device AI...'
        : 'On-device AI is unavailable in this Chrome environment. Please use a supported Chrome version and device.'
    };
  } catch (err) {
    console.error('[Quizora AI Debug] Error querying availability API:', err);
    return {
      status: 'unavailable',
      rawStatus: 'exception',
      message: 'On-device AI is unavailable in this Chrome environment. Please use a supported Chrome version and device.'
    };
  }
}

/**
 * Executes the sequential Gemini Nano flow:
 * 1. Check API availability FIRST (no passage sent).
 * 2. If downloadable/preparing, allow Chrome to manage download.
 * 3. Confirm readiness -> "On-device AI ready".
 * 4. Send passage -> "Generating questions...".
 * 5. Return raw response for post-generation schema validation.
 * 
 * @param {string} passage - Source study passage text
 * @param {Function} onProgress - Clean status callback: ({ status, text })
 * @returns {Promise<string>} Raw text output from Gemini Nano
 */
export async function generateMCQsWithLocalAI(passage, onProgress = () => {}) {
  const lm = getLanguageModelApi();

  // Step 1: Show "Checking on-device AI..."
  onProgress({
    status: 'checking',
    text: 'Checking on-device AI...'
  });

  console.log('[Quizora AI Debug] Step 1: Ping/check Chrome on-device AI API availability FIRST...');
  const availability = await checkModelAvailability();
  console.log('[Quizora AI Debug] Availability result:', availability);

  // Step 2: Stop immediately if API is unavailable
  if (availability.status === 'not_supported' || availability.status === 'unavailable') {
    console.warn('[Quizora AI Debug] On-device AI API is unavailable. Aborting flow before passage send.');
    throw new Error('API_UNAVAILABLE');
  }

  // Step 3: Handle model preparation if downloadable/initializing
  if (availability.status === 'downloadable') {
    onProgress({
      status: 'preparing',
      text: 'Preparing on-device AI...'
    });
  }

  let session = null;
  try {
    const createOptions = {
      systemPrompt: SYSTEM_PROMPT,
      monitor: (m) => {
        if (m && typeof m.addEventListener === 'function') {
          m.addEventListener('downloadprogress', (e) => {
            console.log('[Quizora AI Debug] Download progress event:', e.loaded, '/', e.total);
            onProgress({
              status: 'preparing',
              text: 'Preparing on-device AI...'
            });
          });
        }
      }
    };

    console.log('[Quizora AI Debug] Creating LanguageModel session...');
    session = await lm.create(createOptions);
    console.log('[Quizora AI Debug] Session created successfully.');

    // Step 4: Confirm readiness
    onProgress({
      status: 'ready_status',
      text: 'On-device AI ready'
    });

    // Brief pause to visually communicate "On-device AI ready" before sending passage
    await new Promise(res => setTimeout(res, 350));

    // Step 5: Send passage -> "Generating questions..."
    onProgress({
      status: 'generating',
      text: 'Generating questions...'
    });

    console.log('[Quizora AI Debug] Sending passage prompt to Gemini Nano on-device LLM...');
    const promptText = buildMCQPrompt(passage);
    
    let rawOutput = '';

    if (typeof session.promptStreaming === 'function') {
      const stream = session.promptStreaming(promptText);
      for await (const chunk of stream) {
        rawOutput = chunk;
        // Keep UI status text clean without exposing character count
        onProgress({
          status: 'generating',
          text: 'Generating questions...'
        });
      }
    } else {
      rawOutput = await session.prompt(promptText);
    }

    console.log('[Quizora AI Debug] Raw response received. Length:', rawOutput ? rawOutput.length : 0);
    if (rawOutput) {
      console.log('[Quizora AI Debug] Raw response preview (first 150 chars):', rawOutput.substring(0, 150));
    }

    return rawOutput;
  } catch (err) {
    console.error('[Quizora AI Debug] Session or prompt generation error:', err);
    if (err.message === 'API_UNAVAILABLE') {
      throw err;
    }
    throw new Error(`SESSION_ERROR:${err.message || err}`);
  } finally {
    if (session && typeof session.destroy === 'function') {
      try {
        session.destroy();
      } catch (e) {
        // ignore
      }
    }
  }
}
