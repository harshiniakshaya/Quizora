import { buildMCQPrompt, SYSTEM_PROMPT } from './prompts.js';

/**
 * Detects Chrome's built-in LanguageModel / Prompt API in global scope.
 */
function getLanguageModelApi() {
  if (typeof LanguageModel !== 'undefined') return LanguageModel;
  if (typeof self !== 'undefined' && self.ai?.languageModel) return self.ai.languageModel;
  if (typeof window !== 'undefined' && window.ai?.languageModel) return window.ai.languageModel;
  return null;
}

/**
 * Checks Chrome Built-in LanguageModel availability state before sending any passage.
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
 * Correctly consumes Gemini Nano stream by accumulating all incoming chunks into fullResponse.
 * Supports dynamic question counts and excluding existing questions.
 * 
 * @param {string} passage - Source study passage text
 * @param {number} count - Number of questions requested
 * @param {Array} existingQuestions - Existing questions array to avoid duplicates
 * @param {Function} onProgress - Status callback
 * @returns {Promise<{ promptText: string, rawOutput: string, chunkCount: number }>}
 */
export async function generateMCQsWithLocalAI(passage, count = 5, existingQuestions = [], onProgress = () => {}) {
  const lm = getLanguageModelApi();

  onProgress({
    status: 'checking',
    text: 'Checking on-device AI...'
  });

  console.log('[Quizora AI Debug] Step 1: Ping/check Chrome on-device AI API availability FIRST...');
  const availability = await checkModelAvailability();
  console.log('[Quizora AI Debug] Availability result:', availability);

  if (availability.status === 'not_supported' || availability.status === 'unavailable') {
    console.warn('[Quizora AI Debug] On-device AI API is unavailable. Aborting flow before passage send.');
    throw new Error('API_UNAVAILABLE');
  }

  if (availability.status === 'downloadable') {
    onProgress({
      status: 'preparing',
      text: 'Preparing on-device AI...'
    });
  }

  let session = null;
  const promptText = buildMCQPrompt(passage, count, existingQuestions);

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

    onProgress({
      status: 'ready_status',
      text: 'On-device AI ready',
      promptText
    });

    await new Promise(res => setTimeout(res, 350));

    onProgress({
      status: 'generating',
      text: existingQuestions.length > 0 ? 'Generating more questions...' : 'Generating questions...',
      promptText
    });

    console.log('[Quizora AI Debug] Streaming prompt to Gemini Nano on-device LLM...');
    
    let fullResponse = '';
    let chunkCount = 0;
    let lastChunk = '';

    if (typeof session.promptStreaming === 'function') {
      const stream = session.promptStreaming(promptText);
      for await (const chunk of stream) {
        if (!chunk) continue;
        chunkCount++;
        lastChunk = chunk;

        if (fullResponse && chunk.startsWith(fullResponse)) {
          fullResponse = chunk;
        } else {
          fullResponse += chunk;
        }

        onProgress({
          status: 'generating',
          text: existingQuestions.length > 0 ? 'Generating more questions...' : 'Generating questions...',
          promptText,
          rawOutput: fullResponse,
          chunkCount,
          lastChunk
        });
      }
    } else {
      fullResponse = await session.prompt(promptText);
      chunkCount = 1;
      lastChunk = fullResponse;
    }

    console.log(`[Quizora AI Debug] Stream finished! Total chunks: ${chunkCount}, Accumulated response length: ${fullResponse.length} chars`);

    return {
      promptText,
      rawOutput: fullResponse,
      chunkCount
    };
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
