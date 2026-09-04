import React, { useState } from 'react';
import { Cpu, AlertCircle, Download, RefreshCw, ShieldCheck, ChevronDown, ChevronUp, Zap, CheckCircle2 } from 'lucide-react';

export default function ModelStatus({ status, progress, error, onRetry, onUseFallback }) {
  const [showTroubleshooting, setShowTroubleshooting] = useState(false);

  if (status === 'idle') {
    return (
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <ShieldCheck size={20} />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider">100% On-Device Privacy</h3>
            <p className="text-xs text-slate-400 mt-0.5">Powered by Chrome's local LanguageModel. Zero network calls or API keys.</p>
          </div>
        </div>
      </div>
    );
  }

  const steps = [
    { num: 1, label: 'Check Chrome AI' },
    { num: 2, label: 'Init Session' },
    { num: 3, label: 'Prompt Gemini' },
    { num: 4, label: 'Validate Schema' }
  ];

  const currentStepNum = progress.step || 1;

  if (['checking', 'preparing', 'downloading', 'generating', 'validating'].includes(status)) {
    return (
      <div className="bg-slate-900/90 border border-indigo-500/30 rounded-xl p-4 shadow-md space-y-3">
        {/* Step Progress Header */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-cyan-400 flex items-center gap-1.5">
            <Cpu size={15} className="animate-spin text-indigo-400" />
            {progress.stepName || 'Processing On-Device AI...'}
          </span>
          <span className="text-xs font-mono font-bold text-indigo-300 bg-indigo-950/80 px-2 py-0.5 rounded border border-indigo-800/50">
            {progress.percent || 20}%
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-800/80 h-2 rounded-full overflow-hidden border border-slate-700/50">
          <div 
            className="h-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 transition-all duration-300 ease-out" 
            style={{ width: `${progress.percent || 20}%` }}
          />
        </div>

        {/* 4 Steps Visual Tracker */}
        <div className="grid grid-cols-4 gap-1.5 pt-1">
          {steps.map((s) => {
            const isDone = currentStepNum > s.num;
            const isCurrent = currentStepNum === s.num;
            return (
              <div 
                key={s.num} 
                className={`text-center p-1.5 rounded-lg border text-[10px] font-semibold transition-all ${
                  isDone 
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300' 
                    : isCurrent 
                    ? 'bg-indigo-950/80 border-indigo-500/60 text-cyan-300 shadow-sm shadow-indigo-950' 
                    : 'bg-slate-950/40 border-slate-800 text-slate-500'
                }`}
              >
                <div className="flex justify-center mb-0.5">
                  {isDone ? <CheckCircle2 size={12} className="text-emerald-400" /> : <span>Step {s.num}</span>}
                </div>
                <div className="truncate">{s.label}</div>
              </div>
            );
          })}
        </div>

        <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/50 p-2 rounded-lg border border-slate-800/60">
          {progress.text || 'Executing on-device pipeline...'}
        </p>

        {/* Fast Fallback Option if loading takes > 5s */}
        <div className="pt-1 text-center">
          <button 
            onClick={onUseFallback}
            className="inline-flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 underline underline-offset-2 font-medium"
          >
            <Zap size={13} />
            <span>Taking long? Click here to use Instant Local Engine</span>
          </button>
        </div>
      </div>
    );
  }

  if (['error', 'unavailable', 'not_supported'].includes(status)) {
    return (
      <div className="bg-rose-950/30 border border-rose-500/30 rounded-xl p-4 shadow-sm space-y-3">
        <div className="flex items-start gap-3">
          <AlertCircle className="text-rose-400 shrink-0 mt-0.5" size={20} />
          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-bold text-rose-300">
              {status === 'not_supported' ? 'Chrome Prompt API Missing' : 'Local AI Model Error'}
            </h4>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              {error || progress?.text || 'The Chrome local LanguageModel could not complete inference.'}
            </p>
          </div>
        </div>

        {/* Fallback CTA */}
        <button
          onClick={onUseFallback}
          className="w-full py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs rounded-lg flex items-center justify-center gap-1.5 shadow-md transition-all"
        >
          <Zap size={15} />
          <span>Switch to Instant Local Engine (Demo Mode)</span>
        </button>

        {/* Toggle Flags Guide */}
        <button
          onClick={() => setShowTroubleshooting(!showTroubleshooting)}
          className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-medium pt-1"
        >
          {showTroubleshooting ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          <span>{showTroubleshooting ? 'Hide Setup Guide' : 'How to enable Chrome Gemini Nano flags'}</span>
        </button>

        {showTroubleshooting && (
          <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 text-xs space-y-2 text-slate-300">
            <p className="font-bold text-cyan-400">Required Chrome Configuration:</p>
            <ol className="list-decimal pl-4 space-y-1.5 text-slate-300">
              <li>Open <code className="bg-slate-800 px-1 py-0.5 rounded text-amber-300 font-mono">chrome://flags/#prompt-api-for-gemini-nano</code> and set to <strong>Enabled</strong>.</li>
              <li>Open <code className="bg-slate-800 px-1 py-0.5 rounded text-amber-300 font-mono">chrome://flags/#optimization-guide-on-device-model</code> and set to <strong>Enabled BypassPerfRequirement</strong>.</li>
              <li>Relaunch Chrome.</li>
              <li>Open <code className="bg-slate-800 px-1 py-0.5 rounded text-amber-300 font-mono">chrome://components</code> and click <strong>Check for update</strong> on <em>Optimization Guide On Device Model</em>.</li>
            </ol>
          </div>
        )}

        {onRetry && (
          <button
            onClick={onRetry}
            className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all border border-slate-700"
          >
            <RefreshCw size={14} /> Retry Chrome Gemini Nano
          </button>
        )}
      </div>
    );
  }

  return null;
}
