import React, { useState } from 'react';
import QuestionCard from './QuestionCard.jsx';
import { Award, CheckCircle2, RotateCcw, PlusCircle } from 'lucide-react';

export default function Quiz({ questions, onGenerateNew, onGenerateMore }) {
  const [answeredState, setAnsweredState] = useState({});

  const handleAnswerSubmitted = (index, isCorrect) => {
    setAnsweredState(prev => ({
      ...prev,
      [index]: isCorrect
    }));
  };

  const totalQuestions = questions.length;
  const answeredCount = Object.keys(answeredState).length;
  const correctCount = Object.values(answeredState).filter(Boolean).length;
  const isComplete = answeredCount === totalQuestions;

  return (
    <div className="space-y-4">
      {/* Quiz Header Bar */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex items-center justify-between shadow-sm">
        <div>
          <h2 className="text-xs font-bold text-slate-100 flex items-center gap-1.5 uppercase tracking-wider">
            <Award className="text-cyan-400" size={16} /> {totalQuestions} Active Recall MCQs
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {isComplete ? 'Quiz Finished!' : `${answeredCount} of ${totalQuestions} questions answered`}
          </p>
        </div>

        <div className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-indigo-950/80 border border-indigo-700/50 text-cyan-300">
          Score: {correctCount} / {totalQuestions}
        </div>
      </div>

      {/* Questions List */}
      <div className="space-y-4">
        {questions.map((q, idx) => (
          <QuestionCard
            key={idx}
            index={idx}
            questionData={q}
            totalQuestions={totalQuestions}
            onAnswerSubmitted={handleAnswerSubmitted}
          />
        ))}
      </div>

      {/* Completion Summary */}
      {isComplete && (
        <div className="bg-emerald-950/30 border border-emerald-500/40 rounded-xl p-4 text-center space-y-2">
          <div className="flex justify-center text-emerald-400">
            <CheckCircle2 size={32} />
          </div>
          <h3 className="text-sm font-bold text-slate-100">Quiz Completed!</h3>
          <p className="text-xs text-slate-300">
            You scored <strong className="text-emerald-400">{correctCount} out of {totalQuestions}</strong> ({Math.round((correctCount / totalQuestions) * 100)}%).
          </p>
        </div>
      )}

      {/* Dual Action Buttons: Generate New vs Generate More */}
      <div className="sticky bottom-2 pt-2 bg-slate-950/90 backdrop-blur-md grid grid-cols-2 gap-2">
        <button
          onClick={onGenerateNew}
          className="py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-950 flex items-center justify-center gap-1.5 transition-all"
          title="Replace current questions with a fresh set"
        >
          <RotateCcw size={14} />
          <span>Generate New</span>
        </button>

        <button
          onClick={onGenerateMore}
          className="py-2.5 bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-cyan-950 flex items-center justify-center gap-1.5 transition-all"
          title="Append additional new questions without duplicates"
        >
          <PlusCircle size={14} />
          <span>Generate More</span>
        </button>
      </div>
    </div>
  );
}
