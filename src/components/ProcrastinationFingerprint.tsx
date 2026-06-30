import React from "react";
import { Brain, Sparkles, Clock, Check, Plus, AlertCircle, Calendar } from "lucide-react";
import { UserRule } from "../types";

interface ProcrastinationFingerprintProps {
  score: number;
  setScore: (score: number) => void;
  persona: string;
  onAddRule: (ruleText: string) => void;
  rules: UserRule[];
}

export default function ProcrastinationFingerprint({
  score,
  setScore,
  persona,
  onAddRule,
  rules
}: ProcrastinationFingerprintProps) {
  
  // Custom habits based on selected persona & score
  let focusHabitMsg = "You stay focused best during morning hours.";
  let focusHabitDetail = "Your energy peaks early. You work best with small, focused morning blocks.";
  
  if (score > 60) {
    focusHabitMsg = "You often lose focus after 6 PM.";
    focusHabitDetail = "After a full day, your focus naturally drops in the evening. It's best to reserve evenings for light tasks or resting.";
  } else {
    focusHabitMsg = "You maintain a steady, calm focus pattern throughout the day.";
    focusHabitDetail = "You have consistent energy, but can get distracted if too many small tasks pile up.";
  }

  // Time estimates feedback
  const timeEstimateMsg = "You usually underestimate complex tasks by about 1.5 hours.";
  const timeEstimateDetail = "For larger study or coding projects, things tend to take a bit longer than planned. Priora has padded your slots slightly to give you a stress-free buffer.";

  // Deadline behavior feedback
  const deadlinePatternMsg = score > 60 
    ? "You usually finish tasks right before the deadline." 
    : "You usually finish tasks 3 hours before deadlines.";
  const deadlinePatternDetail = score > 60
    ? "You respond well to active targets, but shifting your start time by just 1 hour will keep your evenings completely peaceful."
    : "You thrive on having a healthy, calm buffer zone, making it easy to handle unexpected changes.";

  // Suggestions list
  const activeSuggestions = [
    {
      text: "Move coding and study blocks to morning slots.",
      reason: "Your focus is highest early in the day, so you'll get them done twice as fast."
    },
    {
      text: "Do not start new study tasks after 9:30 PM.",
      reason: "Protecting your sleep is the best way to stay highly productive tomorrow."
    },
    {
      text: "Take a relaxing 15-minute focus break between heavy tasks.",
      reason: "Gives your mind a chance to reset so you don't feel burnt out."
    }
  ];

  const handleActivateSuggestedRule = (text: string) => {
    const exists = rules.some(r => r.text.toLowerCase() === text.toLowerCase());
    if (!exists) {
      onAddRule(text);
    }
  };

  return (
    <div className="space-y-6 text-left max-w-4xl mx-auto">
      {/* Friendly Coach Header */}
      <div className="flex items-center space-x-3.5 border-b border-slate-800 pb-5">
        <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
          <Brain className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Your Productivity Insights</h2>
          <p className="text-sm text-slate-400">Simple, friendly feedback from your productivity coach to help you plan better days.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* 1. Focus Habits Card */}
        <div className="bg-[#121626]/40 border border-slate-800 rounded-2xl p-5 space-y-3.5 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-indigo-400 font-bold text-xs uppercase tracking-wider font-mono">
              <Sparkles className="h-4 w-4" />
              <span>Focus Habits</span>
            </div>
            <h3 className="text-lg font-bold text-white leading-snug">
              "{focusHabitMsg}"
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {focusHabitDetail}
            </p>
          </div>

          <div className="pt-3 border-t border-slate-800/60">
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-mono">Coach Advice:</span>
            <p className="text-xs text-slate-300 mt-0.5 italic">
              Try setting an alarm for 9 AM to tackle your #1 task first.
            </p>
          </div>
        </div>

        {/* 2. Time Estimates Card */}
        <div className="bg-[#121626]/40 border border-slate-800 rounded-2xl p-5 space-y-3.5 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-emerald-400 font-bold text-xs uppercase tracking-wider font-mono">
              <Clock className="h-4 w-4" />
              <span>Time Estimates</span>
            </div>
            <h3 className="text-lg font-bold text-white leading-snug">
              "{timeEstimateMsg}"
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {timeEstimateDetail}
            </p>
          </div>

          <div className="pt-3 border-t border-slate-800/60">
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-mono">Current Correction:</span>
            <p className="text-xs text-[#2CB67D] font-medium mt-0.5">
              • Added a small buffer to afternoon study slots.
            </p>
          </div>
        </div>

        {/* 3. Deadline Patterns Card */}
        <div className="bg-[#121626]/40 border border-slate-800 rounded-2xl p-5 space-y-3.5 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-amber-400 font-bold text-xs uppercase tracking-wider font-mono">
              <Calendar className="h-4 w-4" />
              <span>Deadline Patterns</span>
            </div>
            <h3 className="text-lg font-bold text-white leading-snug">
              "{deadlinePatternMsg}"
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {deadlinePatternDetail}
            </p>
          </div>

          <div className="pt-3 border-t border-slate-800/60">
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-mono">Work Style:</span>
            <p className="text-xs text-slate-300 mt-0.5 font-medium">
              {score > 60 ? "Active & Energized Under Pressure" : "Organized & Relaxed"}
            </p>
          </div>
        </div>

      </div>

      {/* 4. Coach Suggestions Section */}
      <div className="bg-[#121626]/40 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center space-x-2">
          <Sparkles className="h-5 w-5 text-[#7F5AF0]" />
          <h3 className="text-base font-bold text-white">Coach Suggestions for You</h3>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          I've put together these simple suggestions to help reduce daily cognitive fatigue. Click any button to add them directly to your personalized guidelines list:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {activeSuggestions.map((suggestion, idx) => {
            const ruleActive = rules.some(r => r.text.toLowerCase() === suggestion.text.toLowerCase() && r.enabled);

            return (
              <div 
                key={idx} 
                className="bg-[#0f1220] border border-slate-800/80 p-4 rounded-xl flex flex-col justify-between space-y-3 hover:border-slate-700 transition"
              >
                <div className="space-y-1 text-left">
                  <h4 className="text-xs font-bold text-white leading-normal">
                    {suggestion.text}
                  </h4>
                  <p className="text-[11px] text-slate-500 leading-normal">
                    {suggestion.reason}
                  </p>
                </div>

                <button
                  onClick={() => handleActivateSuggestedRule(suggestion.text)}
                  disabled={ruleActive}
                  className={`w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 transition cursor-pointer ${
                    ruleActive
                      ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400"
                      : "bg-[#7F5AF0] hover:bg-[#6c47df] text-white active:scale-95"
                  }`}
                >
                  {ruleActive ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Applied to Rules</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" />
                      <span>Apply Suggestion</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Calibration Setting Slider (Very simple text) */}
      <div className="bg-slate-950/40 rounded-2xl border border-slate-800 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 md:max-w-md">
          <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider font-mono">Focus Mode Calibration</span>
          <h4 className="text-sm font-bold text-white">How much focus energy do you have today?</h4>
          <p className="text-xs text-slate-400 leading-normal">
            Adjusting this slider updates how buffer times are padded. Set lower if you feel tired or overloaded.
          </p>
        </div>

        <div className="flex-1 max-w-xs space-y-1 text-right">
          <div className="flex justify-between items-center text-xs font-mono text-slate-400">
            <span>Energy Level:</span>
            <span className="font-bold text-indigo-400">{score}%</span>
          </div>
          <input
            type="range"
            min="10"
            max="100"
            value={score}
            onChange={(e) => setScore(parseInt(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-[#7F5AF0]"
          />
          <div className="flex justify-between text-[9px] text-slate-500 font-mono">
            <span>Tired</span>
            <span>Energized</span>
          </div>
        </div>
      </div>

    </div>
  );
}
