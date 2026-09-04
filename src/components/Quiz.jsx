import React, { useState } from 'react';
import QuestionCard from './QuestionCard.jsx';
import { Award, CheckCircle2, RotateCcw } from 'lucide-react';

export default function Quiz({ questions, onGenerateAgain }) {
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
            <Award className="text-cyan-400" size={16} /> 5 Active Recall MCQs
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {isComplete ? 'Quiz Finished!' : `${answeredCount} of ${totalQuestions} questions answered`}
          </p>
        </div>

        <div className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-indigo-950/80 border border-indigo-700/50 text-cyan-300">
          Score: {correctCount} / {totalQuestions}
        </div>
      </div>

      {/* 5 Questions */}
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

      {/* Completion Card */}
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

      {/* Generate Again Action */}
      <div className="sticky bottom-2 pt-2 bg-slate-950/80 backdrop-blur-md">
        <button
          onClick={onGenerateAgain}
          className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-950 flex items-center justify-center gap-2 transition-all"
        >
          <RotateCcw size={15} />
          <span>Generate Again (New 5 Questions)</span>
        </button>
      </div>
    </div>
  );
}
