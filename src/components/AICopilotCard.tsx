import React from "react";
import { Play, Sparkles, Clock, ArrowRight, CornerUpRight } from "lucide-react";
import { Task } from "../types";

interface AICopilotCardProps {
  task: Task | null;
  onStartSession: (task: Task) => void;
  onDeferTask?: (taskId: string) => void;
}

export default function AICopilotCard({ task, onStartSession, onDeferTask }: AICopilotCardProps) {
  if (!task) {
    return (
      <div id="ai-copilot-card-empty" className="bg-slate-900/40 border border-dashed border-slate-800 rounded-3xl p-8 text-center flex flex-col items-center justify-center space-y-3">
        <div className="h-12 w-12 rounded-full bg-slate-800/50 flex items-center justify-center text-slate-500">
          <Sparkles className="h-6 w-6 animate-pulse" />
        </div>
        <h3 className="text-sm font-bold text-slate-300">No active targets</h3>
        <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
          Your prioritizer backlog is clear. Enter a new task below to get started!
        </p>
      </div>
    );
  }

  // Get a short one-line reason
  let rawReason = task.reason_for_rank || task.explanation || "This is your highest priority task based on your study schedule and focus goals.";
  // Ensure it's a short one-liner
  const shortReason = rawReason.length > 120 ? rawReason.substring(0, 117) + "..." : rawReason;

  return (
    <div id={`ai-copilot-card-${task.id}`} className="relative overflow-hidden bg-gradient-to-br from-[#1c183a]/70 via-[#120f26]/80 to-[#0c0a1a]/90 border border-indigo-500/30 rounded-3xl p-6 md:p-8 shadow-xl text-left">
      {/* Background radial accent */}
      <div className="absolute top-0 right-0 h-64 w-64 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="space-y-4 relative z-10">
        {/* Header */}
        <div className="flex items-center space-x-2 border-b border-indigo-500/10 pb-3">
          <Sparkles className="h-4.5 w-4.5 text-indigo-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-[#7F5AF0] font-mono">
            What Should I Work On Now?
          </span>
        </div>

        {/* Task Title & Details */}
        <div className="space-y-2">
          <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight leading-tight">
            {task.title}
          </h2>
          
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400">
            <span className="px-2.5 py-0.5 bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 rounded-md font-bold">
              {task.category}
            </span>
            <span className="flex items-center space-x-1 bg-slate-900/60 border border-slate-800 px-2 py-0.5 rounded-md">
              <Clock className="h-3.5 w-3.5 text-slate-500" />
              <span>{task.user_override_time_block || task.recommended_time_block}</span>
            </span>
            {task.deadline && (
              <span className="text-amber-400 font-medium">
                • Due: {task.deadline}
              </span>
            )}
          </div>
        </div>

        {/* Short, friendly one-line reason */}
        <div className="py-2.5 px-4 bg-indigo-500/5 border border-indigo-500/10 rounded-2xl">
          <p className="text-xs text-slate-300">
            {shortReason}
          </p>
        </div>

        {/* Action Buttons Side-by-Side */}
        <div className="flex flex-wrap gap-3 pt-2">
          <button
            id={`btn-copilot-start-${task.id}`}
            onClick={() => onStartSession(task)}
            className="flex-1 min-w-[180px] py-3 px-6 bg-[#7F5AF0] hover:bg-[#6c47df] text-white font-bold text-sm rounded-xl transition-all duration-300 flex items-center justify-center space-x-2 shadow-lg shadow-[#7F5AF0]/20 hover:shadow-[#7F5AF0]/35 active:scale-95 cursor-pointer group"
          >
            <Play className="h-4 w-4 fill-white text-white" />
            <span>Start Focus Session</span>
            <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
          </button>

          {onDeferTask && (
            <button
              id={`btn-copilot-defer-${task.id}`}
              onClick={() => onDeferTask(task.id)}
              className="py-3 px-5 bg-slate-900 hover:bg-slate-850 text-slate-300 font-bold text-sm rounded-xl border border-slate-800 hover:border-slate-700 transition active:scale-95 flex items-center justify-center space-x-2 cursor-pointer"
              title="Postpone this task to tomorrow"
            >
              <CornerUpRight className="h-4 w-4 text-slate-400" />
              <span>Skip / Defer</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
