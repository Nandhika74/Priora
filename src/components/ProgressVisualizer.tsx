import React from "react";
import { CheckCircle2, Clock, Zap, Target } from "lucide-react";
import { Task } from "../types";

interface ProgressVisualizerProps {
  tasks: Task[];
}

export default function ProgressVisualizer({ tasks }: ProgressVisualizerProps) {
  const todayDateString = new Date().toISOString().slice(0, 10);

  // Filter tasks for today
  const todayTasks = tasks.filter(
    (t) => !t.scheduled_date || t.scheduled_date === todayDateString
  );
  
  const completedToday = todayTasks.filter((t) => t.status === "completed");
  const completedCount = completedToday.length;
  const totalCount = todayTasks.length;

  const percentageCompleted = totalCount > 0 
    ? Math.round((completedCount / totalCount) * 100) 
    : 0;

  // Compute Focus Time completed vs total (1 effort_score = 30 minutes / 0.5 hours)
  const completedHours = completedToday.reduce((sum, t) => sum + (t.effort_score * 0.5), 0);
  const totalHours = todayTasks.reduce((sum, t) => sum + (t.effort_score * 0.5), 0);

  return (
    <div id="today-progress-card" className="bg-[#121626]/40 backdrop-blur-md border border-slate-800 rounded-2xl p-5 shadow-xl text-left">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left Side: Summary text */}
        <div className="space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5 text-indigo-400" />
            <span>Today's Progress</span>
          </span>
          <h4 className="text-base font-bold text-white">
            {percentageCompleted === 100 
              ? "All scheduled targets completed! Outstanding."
              : percentageCompleted > 50 
              ? "You are more than halfway through your day!"
              : completedCount > 0
              ? "Keep the momentum going. Every small step counts."
              : "Ready for your first session? Start the recommendation above."}
          </h4>
        </div>

        {/* Right Side: Quick completion rate badge */}
        <div className="shrink-0 flex items-center space-x-1.5 py-1 px-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-lg text-xs font-bold font-mono text-indigo-300">
          <Zap className="h-3.5 w-3.5 text-amber-400 fill-amber-400/20" />
          <span>{percentageCompleted}% Day Progress</span>
        </div>
      </div>

      {/* Simplified two-column status track */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-800/60">
        
        {/* Metric 1: Tasks Completed */}
        <div className="flex items-center space-x-3.5 p-3 bg-slate-950/20 border border-slate-900 rounded-xl">
          <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg shrink-0">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] text-slate-500 uppercase tracking-wider font-mono font-bold block">Tasks Completed</span>
            <div className="text-lg font-black text-white font-mono">
              {completedCount} <span className="text-xs font-medium text-slate-400">/ {totalCount} tasks done</span>
            </div>
          </div>
        </div>

        {/* Metric 2: Focus Time Completed */}
        <div className="flex items-center space-x-3.5 p-3 bg-slate-950/20 border border-slate-900 rounded-xl">
          <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-lg shrink-0">
            <Clock className="h-5 w-5" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[10px] text-slate-500 uppercase tracking-wider font-mono font-bold block">Focus Sprints Completed</span>
            <div className="text-lg font-black text-white font-mono">
              {completedHours.toFixed(1)}h <span className="text-xs font-medium text-slate-400">/ {totalHours.toFixed(1)}h scheduled</span>
            </div>
          </div>
        </div>

      </div>

      {/* Single clean progress bar at the bottom */}
      <div className="w-full h-1.5 bg-slate-950/60 rounded-full overflow-hidden mt-4">
        <div 
          className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400 transition-all duration-500 rounded-full"
          style={{ width: `${percentageCompleted}%` }}
        />
      </div>
    </div>
  );
}
