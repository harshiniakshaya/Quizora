import React, { useState } from 'react';
import { Cpu, AlertCircle, Download, RefreshCw, ShieldCheck, ChevronDown, ChevronUp, Zap, CheckCircle2 } from 'lucide-react';

export default function ModelStatus({ status, progress, error, onRetry, onUseFallback, onTriggerDownload }) {
  const [showTroubleshooting, setShowTroubleshooting] = useState(false);
  const [showConfirmDownload, setShowConfirmDownload] = useState(false);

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
    { num: 1, label: 'Check AI' },
    { num: 2, label: 'Init Session' },
    { num: 3, label: 'Prompt Gemini' },
    { num: 4, label: 'Validate JSON' }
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

        {/* Fast Fallback Option */}
        <div className="pt-1 text-center">
          <button 
            onClick={onUseFallback}
            className="inline-flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 underline underline-offset-2 font-medium"
          >
            <Zap size={13} />
            <span>Click here for Instant Offline Engine (No Waiting)</span>
          </button>
        </div>
      </div>
    );
  }

  if (['error', 'unavailable', 'not_supported'].includes(status)) {
    return (
      <div className="bg-slate-900 border border-indigo-500/30 rounded-xl p-4 shadow-md space-y-3">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 shrink-0 mt-0.5">
            <Download size={20} />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-bold text-cyan-300">
              {status === 'not_supported' ? 'Chrome Prompt API Disabled' : 'Gemini Nano Binary Not Downloaded (~1.5GB)'}
            </h4>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              Chrome's local Gemini Nano model file is not present on disk. You can trigger Chrome to download it (~1.5GB) or use Instant Engine.
            </p>
          </div>
        </div>

        {/* Trigger Download CTA with User Acknowledgment */}
        {!showConfirmDownload ? (
          <div className="space-y-2">
            <button
              onClick={() => setShowConfirmDownload(true)}
              className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white font-bold text-xs rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all"
            >
              <Download size={15} />
              <span>Trigger Chrome Gemini Nano Download (~1.5GB)</span>
            </button>

            <button
              onClick={onUseFallback}
              className="w-full py-2 bg-slate-800 hover:bg-slate-750 text-amber-400 border border-amber-500/30 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all"
            >
              <Zap size={15} />
              <span>Use Instant Offline Engine (0.05s)</span>
            </button>
          </div>
        ) : (
          <div className="bg-slate-950 p-3 rounded-xl border border-indigo-500/40 text-xs space-y-2.5 text-slate-200">
            <p className="font-bold text-cyan-400 flex items-center gap-1">
              <Download size={14} /> Confirm Chrome Model Download
            </p>
            <p className="text-slate-300 text-[11px] leading-relaxed">
              Chrome will download <strong>~1.5GB</strong> of Gemini Nano model binaries directly into your Chrome browser profile.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={() => {
                  setShowConfirmDownload(false);
                  if (onTriggerDownload) onTriggerDownload();
                }}
                className="flex-1 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg text-xs"
              >
                Yes, Start Download
              </button>
              <button
                onClick={() => setShowConfirmDownload(false)}
                className="py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Toggle Flags Guide */}
        <button
          onClick={() => setShowTroubleshooting(!showTroubleshooting)}
          className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-medium pt-1"
        >
          {showTroubleshooting ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          <span>{showTroubleshooting ? 'Hide Setup Guide' : 'Manual Download Guide (chrome://components)'}</span>
        </button>

        {showTroubleshooting && (
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-xs space-y-2 text-slate-300">
            <p className="font-bold text-cyan-400">Manual Chrome Setup:</p>
            <ol className="list-decimal pl-4 space-y-1.5 text-slate-300">
              <li>Open <code className="bg-slate-800 px-1 py-0.5 rounded text-amber-300 font-mono">chrome://flags/#prompt-api-for-gemini-nano</code> (Enabled).</li>
              <li>Open <code className="bg-slate-800 px-1 py-0.5 rounded text-amber-300 font-mono">chrome://flags/#optimization-guide-on-device-model</code> (Enabled BypassPerfRequirement).</li>
              <li>Open <code className="bg-slate-800 px-1 py-0.5 rounded text-amber-300 font-mono">chrome://components</code> and click <strong>Check for update</strong> under <em>Optimization Guide On Device Model</em>.</li>
            </ol>
          </div>
        )}
      </div>
    );
  }

  return null;
}
