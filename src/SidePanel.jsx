import React, { useState, useEffect } from 'react';
import { SAMPLE_PASSAGE } from './data/sampleContent.js';
import { generateMCQsWithLocalAI, checkModelAvailability, generateFallbackMCQs, triggerModelDownload } from './ai/languageModel.js';
import { validateQuizResponse } from './validation/quizValidator.js';
import ModelStatus from './components/ModelStatus.jsx';
import Quiz from './components/Quiz.jsx';
import { Sparkles, BookOpen, ShieldCheck, ChevronDown, ChevronUp, Cpu, Zap, RefreshCw } from 'lucide-react';

export default function SidePanel() {
  const [modelStatus, setModelStatus] = useState('idle');
  const [progress, setProgress] = useState({ step: 1, totalSteps: 4, percent: 0, text: '' });
  const [errorMessage, setErrorMessage] = useState('');
  const [questions, setQuestions] = useState([]);
  const [showPassage, setShowPassage] = useState(true);

  useEffect(() => {
    async function initCheck() {
      const avail = await checkModelAvailability();
      if (avail.status === 'not_supported' || avail.status === 'unavailable') {
        setModelStatus(avail.status);
        setErrorMessage(avail.message);
      }
    }
    initCheck();
  }, []);

  const handleGenerateMCQs = async () => {
    setErrorMessage('');
    setQuestions([]);
    setModelStatus('checking');
    setProgress({ step: 1, totalSteps: 4, percent: 15, text: 'Checking Chrome local AI availability...' });

    try {
      const rawResponse = await generateMCQsWithLocalAI(SAMPLE_PASSAGE.content, (prog) => {
        setProgress(prog);
        if (prog.status) setModelStatus(prog.status);
      });

      const validation = validateQuizResponse(rawResponse);
      if (!validation.valid) {
        throw new Error(validation.error);
      }

      setQuestions(validation.data);
      setModelStatus('ready');
      setShowPassage(false);
    } catch (err) {
      console.error('Quiz Generation Error:', err);
      setModelStatus('error');
      setErrorMessage(err.message || 'Generation error');
    }
  };

  const handleTriggerDownload = async () => {
    setErrorMessage('');
    setModelStatus('downloading');
    try {
      await triggerModelDownload((prog) => {
        setProgress(prog);
        if (prog.status) setModelStatus(prog.status);
      });
      // Automatically proceed to MCQ generation upon download completion
      handleGenerateMCQs();
    } catch (err) {
      setModelStatus('error');
      setErrorMessage(err.message || 'Model download failed.');
    }
  };

  const handleUseFallback = () => {
    setErrorMessage('');
    setModelStatus('validating');
    setProgress({ step: 4, totalSteps: 4, percent: 100, text: 'Generating 5 MCQs using instant local rule engine...' });
    
    setTimeout(() => {
      const fallbackRaw = generateFallbackMCQs();
      const validation = validateQuizResponse(fallbackRaw);
      if (validation.valid) {
        setQuestions(validation.data);
        setModelStatus('ready');
        setShowPassage(false);
      }
    }, 200);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-3 flex flex-col gap-3">
      {/* Header */}
      <header className="pb-2 border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 border border-indigo-500/30 text-cyan-400">
            <Sparkles size={18} />
          </div>
          <div>
            <h1 className="text-base font-extrabold bg-gradient-to-r from-white via-cyan-100 to-indigo-200 bg-clip-text text-transparent">
              Quizora
            </h1>
            <p className="text-[11px] text-slate-400 font-medium">Local AI Study Assistant</p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-950/60 border border-cyan-500/30 text-cyan-400">
          <ShieldCheck size={12} />
          <span>On-Device</span>
        </span>
      </header>

      {/* Main Body */}
      <main className="flex-1 space-y-3">
        {/* Sample Passage Viewer */}
        <section className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <button 
            onClick={() => setShowPassage(!showPassage)}
            className="w-full p-3 flex items-center justify-between text-left hover:bg-slate-850 transition-all"
          >
            <div className="flex items-center gap-2 min-w-0">
              <BookOpen size={16} className="text-cyan-400 shrink-0" />
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block truncate">{SAMPLE_PASSAGE.topic}</span>
                <h2 className="text-xs font-bold text-slate-100 truncate">{SAMPLE_PASSAGE.title}</h2>
              </div>
            </div>
            {showPassage ? <ChevronUp size={16} className="text-slate-400 shrink-0" /> : <ChevronDown size={16} className="text-slate-400 shrink-0" />}
          </button>

          {showPassage && (
            <div className="p-3 pt-0 text-xs text-slate-300 border-t border-slate-800/80 mt-1 leading-relaxed max-h-48 overflow-y-auto">
              <p className="whitespace-pre-line text-slate-300/90">{SAMPLE_PASSAGE.content}</p>
            </div>
          )}
        </section>

        {/* Model Status & Visible Step-by-Step Progress */}
        <ModelStatus
          status={modelStatus}
          progress={progress}
          error={errorMessage}
          onRetry={handleGenerateMCQs}
          onUseFallback={handleUseFallback}
          onTriggerDownload={handleTriggerDownload}
        />

        {/* Generate MCQs Action Buttons */}
        {questions.length === 0 && !['generating', 'checking', 'preparing', 'downloading'].includes(modelStatus) && (
          <div className="space-y-2">
            <button
              onClick={handleGenerateMCQs}
              className="w-full py-3 bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white text-xs font-extrabold rounded-xl shadow-lg shadow-indigo-950 flex items-center justify-center gap-2 transition-all transform active:scale-[0.99]"
            >
              <Cpu size={16} />
              <span>Generate 5 MCQs (Chrome Gemini Nano)</span>
            </button>

            <button
              onClick={handleUseFallback}
              className="w-full py-2 bg-slate-900 hover:bg-slate-850 text-slate-300 border border-slate-800 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-all"
            >
              <Zap size={14} className="text-amber-400" />
              <span>Instant Offline Generator (Demo)</span>
            </button>
          </div>
        )}

        {/* Active Quiz View */}
        {questions.length > 0 && modelStatus === 'ready' && (
          <Quiz questions={questions} onGenerateAgain={handleGenerateMCQs} />
        )}
      </main>

      {/* Footer */}
      <footer className="pt-2 border-t border-slate-900 text-center">
        <p className="text-[10px] text-slate-500 font-medium">
          Quizora Phase 1 MVP • 100% On-Device Local AI
        </p>
      </footer>
    </div>
  );
}
