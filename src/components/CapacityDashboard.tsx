import React, { useState } from "react";
import { Task, TaskPriority } from "../types";
import { Sparkles, Info, Flame, AlertCircle } from "lucide-react";

interface CapacityDashboardProps {
  tasks: Task[];
  availableHours: number;
  onSelectTask: (id: string) => void;
  selectedTaskId: string | null;
  onTriggerPanic: () => void;
  onCalibrateWindow: () => void;
}

export default function CapacityDashboard({
  tasks,
  availableHours,
  onSelectTask,
  selectedTaskId,
  onTriggerPanic,
  onCalibrateWindow,
}: CapacityDashboardProps) {
  const [hoveredTask, setHoveredTask] = useState<Task | null>(null);

  // 1. Completion Ratio Data
  const completedTasks = tasks.filter((t) => t.status === "completed");
  const activeTasks = tasks.filter((t) => t.status !== "completed");
  const totalCount = tasks.length;
  const completedCount = completedTasks.length;
  const completionPercentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // 2. Heatmap mapping
  const getHeatmapColor = (task: Task) => {
    const priority = task.user_override_priority || task.suggested_priority;
    if (task.status === "completed") return "bg-emerald-600 border-emerald-500/20";
    if (priority === "Critical") return "bg-red-500 shadow-md shadow-red-500/20 border-red-400/20";
    if (priority === "High") return "bg-amber-500 shadow-sm shadow-amber-500/10 border-amber-400/20";
    if (priority === "Medium") return "bg-indigo-500/80 border-indigo-500/20";
    return "bg-slate-700/60 border-slate-600/20";
  };

  // 3. Gauge Capacity load percentage
  const totalEffortScore = activeTasks.reduce((acc, t) => acc + (t.effort_score || 5), 0);
  const committedHours = totalEffortScore * 0.5; // Each effort point represents 30 mins
  const capacityLoad = availableHours > 0 ? Math.round((committedHours / availableHours) * 100) : 0;

  // Color zone based on capacity
  const getCapacityZoneColor = (load: number) => {
    if (load > 100) return "text-red-500";
    if (load >= 80) return "text-amber-500";
    return "text-emerald-500";
  };

  // SVG parameters for semicircular gauge
  const radius = 50;
  const strokeWidth = 10;
  const circumference = Math.PI * radius; // half circle
  const dashOffset = circumference - (Math.min(capacityLoad, 150) / 100) * (circumference * 0.67); // scaled arc

  // Workload vs Capacity calculations
  const totalWorkload = tasks.reduce((sum, t) => sum + (t.effort_score || 5), 0);
  const activeWorkload = activeTasks.reduce((sum, t) => sum + (t.effort_score || 5), 0);
  
  // Available Hours capacity in terms of effort score (30 mins per effort score point)
  const totalCapacityPoints = availableHours * 2;
  
  // Percentage of capacity filled
  const workloadRatio = totalCapacityPoints > 0 ? (totalWorkload / totalCapacityPoints) * 100 : 0;
  const activeWorkloadRatio = totalCapacityPoints > 0 ? (activeWorkload / totalCapacityPoints) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* 1. Donut Ring Card */}
        <div className="bg-[#111625] border border-slate-800/80 rounded-2xl p-5 flex items-center justify-between h-36 relative overflow-hidden group">
          <div className="flex flex-col justify-between h-full text-left relative z-10">
            <span className="text-xs text-slate-400 font-bold tracking-wider uppercase font-mono">Completion Ratio</span>
            <div className="flex flex-col">
              <span className="text-xl font-black text-white">{completionPercentage}% Cleared</span>
              <span className="text-[11px] text-slate-500 font-bold mt-1">
                {completedCount} of {totalCount} tasks complete
              </span>
            </div>
            <span className="text-[10px] text-slate-400/70 font-mono italic">
              Focus ratio calibrated for today
            </span>
          </div>
          
          {/* SVG Donut Ring */}
          <div className="relative h-20 w-20 flex items-center justify-center shrink-0">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="40"
                cy="40"
                r="30"
                className="text-slate-800/60"
                strokeWidth="6"
                stroke="currentColor"
                fill="transparent"
              />
              <circle
                cx="40"
                cy="40"
                r="30"
                className="text-indigo-500 transition-all duration-500 ease-out"
                strokeWidth="6"
                strokeDasharray={2 * Math.PI * 30}
                strokeDashoffset={2 * Math.PI * 30 * (1 - completionPercentage / 100)}
                strokeLinecap="round"
                stroke="currentColor"
                fill="transparent"
              />
            </svg>
            <span className="absolute text-xs font-mono font-black text-white">
              {completionPercentage}%
            </span>
          </div>
        </div>

        {/* 2. Urgency Heatmap Card */}
        <div className="bg-[#111625] border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between h-36 text-left relative group">
          <div className="flex justify-between items-start">
            <span className="text-xs text-slate-400 font-bold tracking-wider uppercase font-mono">Urgency Heatmap</span>
            <div className="relative">
              <Info className="h-3.5 w-3.5 text-slate-500 hover:text-indigo-400 cursor-pointer transition" />
              <div className="hidden group-hover:block absolute bottom-full right-0 mb-2 w-48 bg-slate-900 border border-slate-800 p-2 rounded-xl text-[9px] text-slate-400 leading-relaxed shadow-xl z-20">
                Backlog grid. Red are critical bottlenecks, amber are high priority, indigo medium, green are completed. Click block to select.
              </div>
            </div>
          </div>

          {/* Square cells grid */}
          <div className="my-2 flex-1 flex flex-col justify-center">
            {tasks.length === 0 ? (
              <span className="text-xs text-slate-600 italic">No tasks active today.</span>
            ) : (
              <div className="flex flex-wrap gap-2 max-h-[50px] overflow-y-auto pr-1">
                {tasks.map((task, i) => {
                  const priority = task.user_override_priority || task.suggested_priority;
                  const isSelected = selectedTaskId === task.id;
                  return (
                    <div
                      key={task.id}
                      onClick={() => onSelectTask(task.id)}
                      onMouseEnter={() => setHoveredTask(task)}
                      onMouseLeave={() => setHoveredTask(null)}
                      className={`h-6 w-6 rounded-md cursor-pointer transition-all duration-200 border border-transparent hover:scale-115 shrink-0 ${getHeatmapColor(task)} ${
                        isSelected ? "ring-2 ring-indigo-400 scale-110" : "hover:border-white/20"
                      }`}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {/* Hover feedback status row */}
          <div className="h-4 truncate text-[10px] text-slate-400 font-mono mt-1">
            {hoveredTask ? (
              <span className="flex items-center space-x-1.5">
                <span className={`h-1.5 w-1.5 rounded-full ${
                  hoveredTask.status === "completed" 
                    ? "bg-emerald-500" 
                    : (hoveredTask.user_override_priority || hoveredTask.suggested_priority) === "Critical" 
                      ? "bg-red-500 animate-ping" 
                      : "bg-amber-400"
                }`} />
                <span className="truncate text-white font-medium">{hoveredTask.title}</span>
              </span>
            ) : (
              <span className="text-slate-500">Hover squares to view tasks / Click to detail</span>
            )}
          </div>
        </div>

        {/* 3. Semicircular Gauge Card */}
        <div className="bg-[#111625] border border-slate-800/80 rounded-2xl p-5 flex items-center justify-between h-36 relative overflow-hidden text-left group">
          <div className="flex flex-col justify-between h-full">
            <span className="text-xs text-slate-400 font-bold tracking-wider uppercase font-mono">Capacity Load</span>
            <div className="flex flex-col">
              <span className={`text-xl font-black ${getCapacityZoneColor(capacityLoad)}`}>
                {capacityLoad}% Load
              </span>
              <span className="text-[11px] text-slate-500 font-bold mt-1">
                {committedHours.toFixed(1)}h committed vs {availableHours}h limit
              </span>
            </div>
            <button
              onClick={onCalibrateWindow}
              className="text-[10px] text-indigo-400 hover:text-indigo-300 font-bold tracking-wider uppercase transition cursor-pointer"
            >
              Calibrate window
            </button>
          </div>

          {/* Semicircular gauge using SVG */}
          <div className="relative h-16 w-28 flex flex-col items-center justify-end shrink-0">
            <svg className="w-full h-16" viewBox="0 0 100 60">
              {/* Background Arc */}
              <path
                d="M 10 50 A 40 40 0 0 1 90 50"
                fill="none"
                stroke="#1e293b"
                strokeWidth="8"
                strokeLinecap="round"
              />
              {/* Progress Arc */}
              <path
                d="M 10 50 A 40 40 0 0 1 90 50"
                fill="none"
                stroke={capacityLoad > 100 ? "#EF4444" : capacityLoad > 75 ? "#F59E0B" : "#10B981"}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray="125.6"
                strokeDashoffset={125.6 * (1 - Math.min(capacityLoad, 100) / 100)}
                className="transition-all duration-500 ease-out"
              />
            </svg>
            <div className="absolute inset-x-0 bottom-0 flex flex-col items-center text-center">
              <span className="text-xs font-black text-white leading-none">{capacityLoad}%</span>
              <span className="text-[8px] text-slate-500 uppercase tracking-widest font-mono mt-0.5">Tactical Load</span>
            </div>
          </div>
        </div>

      </div>

      {/* 4. WORKLOAD VS. CAPACITY INDICATOR BAR */}
      <div className="bg-[#111625] border border-slate-800/80 rounded-2xl p-5 md:p-6 text-left relative overflow-hidden group space-y-4">
        {/* Header decoration */}
        <div className="flex items-center justify-between border-b border-slate-800/60 pb-3">
          <div className="flex items-center space-x-2.5">
            <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <Flame className="h-4.5 w-4.5" />
            </div>
            <div>
              <h4 className="text-sm font-black text-white tracking-tight uppercase font-mono">Workload vs. Capacity Engine</h4>
              <p className="text-[11px] text-slate-400">Real-time effort allocation balanced against active focus limit.</p>
            </div>
          </div>
          
          {/* Status Badge */}
          <div>
            {activeWorkload > totalCapacityPoints ? (
              <span className="px-2.5 py-1 bg-red-500/10 text-red-400 border border-red-500/20 rounded-full text-[10px] font-black uppercase tracking-wider animate-pulse flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                Capacity Exceeded
              </span>
            ) : activeWorkload >= totalCapacityPoints * 0.8 ? (
              <span className="px-2.5 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full text-[10px] font-black uppercase tracking-wider">
                Near Peak Capacity
              </span>
            ) : (
              <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full text-[10px] font-black uppercase tracking-wider">
                Optimal Plan
              </span>
            )}
          </div>
        </div>

        {/* Indicator Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
          <div className="bg-slate-950/40 border border-slate-900 p-3 rounded-xl">
            <span className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Total Daily Workload</span>
            <div className="flex items-baseline space-x-1">
              <span className="text-lg font-black text-white">{totalWorkload}</span>
              <span className="text-slate-400 text-[10px]">Effort Points</span>
            </div>
            <span className="text-[9px] text-slate-500 block mt-0.5">
              Equivalent to ≈ {(totalWorkload * 0.5).toFixed(1)} hrs of concentration
            </span>
          </div>

          <div className="bg-slate-950/40 border border-slate-900 p-3 rounded-xl">
            <span className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Daily Available Capacity</span>
            <div className="flex items-baseline space-x-1">
              <span className="text-lg font-black text-indigo-400">{availableHours}</span>
              <span className="text-slate-400 text-[10px]">Hours Today</span>
            </div>
            <span className="text-[9px] text-slate-500 block mt-0.5">
              Supports up to {totalCapacityPoints} Effort Points max
            </span>
          </div>

          <div className="bg-slate-950/40 border border-slate-900 p-3 rounded-xl">
            <span className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Remaining Active Workload</span>
            <div className="flex items-baseline space-x-1">
              <span className="text-lg font-black text-[#2CB67D]">{activeWorkload}</span>
              <span className="text-slate-400 text-[10px]">Active Points</span>
            </div>
            <span className="text-[9px] text-slate-500 block mt-0.5">
              ({tasks.length - completedTasks.length} pending tasks)
            </span>
          </div>
        </div>

        {/* Visual Indicator Progress Bar (Workload vs. Capacity) */}
        <div className="space-y-2">
          <div className="flex justify-between items-center text-[11px] font-mono">
            <span className="text-slate-400">Current Workload: {totalWorkload} Effort Points</span>
            <span className="text-slate-400">Available: {totalCapacityPoints} Capacity Points ({availableHours}h)</span>
          </div>

          {/* Bar track container */}
          <div className="relative h-4 bg-slate-950 rounded-full overflow-hidden border border-slate-900 p-0.5 flex">
            {/* Completed Workload segment */}
            {completedCount > 0 && (
              <div 
                className="h-full bg-emerald-500 rounded-l-full transition-all duration-500"
                style={{ width: `${Math.min(100, (tasks.filter(t => t.status === "completed").reduce((sum, t) => sum + (t.effort_score || 5), 0) / Math.max(1, totalWorkload)) * 100)}%` }}
                title="Completed tasks workload"
              />
            )}
            
            {/* Active Workload segment */}
            <div 
              className={`h-full transition-all duration-500 ${
                activeWorkload > totalCapacityPoints 
                  ? "bg-gradient-to-r from-red-500 to-rose-600 animate-pulse" 
                  : activeWorkload >= totalCapacityPoints * 0.8 
                    ? "bg-amber-500" 
                    : "bg-indigo-500"
              }`}
              style={{ 
                width: `${Math.min(100, (activeWorkload / Math.max(1, totalWorkload)) * 100)}%`,
                borderTopRightRadius: activeWorkload >= totalCapacityPoints ? '9999px' : '0px',
                borderBottomRightRadius: activeWorkload >= totalCapacityPoints ? '9999px' : '0px'
              }}
              title="Active tasks workload"
            />
          </div>

          {/* Ratio bar representing fill percentage against capacity limit */}
          <div className="space-y-1">
            <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono">
              <span>0% (Empty Queue)</span>
              <span className="font-bold text-slate-400">100% Capacity limit ({totalCapacityPoints} pts)</span>
              <span>150%+ (Overload)</span>
            </div>
            
            {/* Relative load indicator track with threshold marker */}
            <div className="relative h-2 bg-slate-950/80 rounded-full border border-slate-900 overflow-visible mt-2">
              {/* Capacity Limit Marker (Vertically crossing track) */}
              <div 
                className="absolute top-1/2 -translate-y-1/2 w-0.5 h-4 bg-slate-400 z-10"
                style={{ left: '67%' }}
              >
                <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 text-[8px] font-black text-slate-400 bg-slate-900 border border-slate-800 px-1 py-0.5 rounded uppercase tracking-wider whitespace-nowrap">
                  Limit
                </span>
              </div>

              {/* Progress bar mapped against capacity */}
              <div 
                className={`h-full rounded-full transition-all duration-500 ${
                  activeWorkloadRatio > 100 
                    ? "bg-red-500" 
                    : activeWorkloadRatio >= 80 
                      ? "bg-amber-500" 
                      : "bg-emerald-500"
                }`}
                // Scale so that 100% load aligns exactly with the 67% marker
                style={{ width: `${Math.min(100, activeWorkloadRatio * 0.67)}%` }}
              />
            </div>
            
            {/* Feedback suggestion message */}
            <div className="text-[11px] text-slate-400 leading-relaxed italic bg-slate-950/40 p-3 rounded-xl border border-slate-900/60 mt-2">
              {activeWorkload > totalCapacityPoints ? (
                <span>
                  ⚠️ <strong className="text-red-400">Capacity Alert:</strong> Your current task workload ({activeWorkload} effort points) exceeds your focus available hours limit ({totalCapacityPoints} points capacity). Consider using the <strong className="text-indigo-400 cursor-pointer hover:underline" onClick={onCalibrateWindow}>Calibrate Window</strong> slider below to increase available hours, or click <strong className="text-red-400 hover:underline cursor-pointer" onClick={onTriggerPanic}>Panic Mode</strong> to initiate a focused micro-step sprint block.
                </span>
              ) : activeWorkload >= totalCapacityPoints * 0.8 ? (
                <span>
                  ⚡ <strong className="text-amber-400">Near Limit:</strong> You have optimized {(activeWorkloadRatio).toFixed(0)}% of your available hours for deep concentration today. You are set for peak productivity but watch out for additional distraction requests.
                </span>
              ) : (
                <span>
                  ✅ <strong className="text-emerald-400">Optimal Load:</strong> Your active workload is well-proportioned for your selected available focus window. You have room to absorb unexpected high-priority items.
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
