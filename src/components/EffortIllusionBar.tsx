import React from "react";
import { Clock, Sliders, AlertTriangle, Sparkles, RefreshCw } from "lucide-react";

interface EffortIllusionBarProps {
  availableHours: number;
  setAvailableHours: (hours: number) => void;
  committedHours: number;
  onAutoDefer: () => void;
  selectedFocusSlots?: number[];
  setSelectedFocusSlots?: (slots: number[]) => void;
}

export default function EffortIllusionBar({
  availableHours,
  setAvailableHours,
  committedHours,
  onAutoDefer,
  selectedFocusSlots,
  setSelectedFocusSlots,
}: EffortIllusionBarProps) {
  const loadPercentage = availableHours > 0 ? (committedHours / availableHours) * 100 : 0;

  // Segment fills calculation (capped at 100% per segment zone)
  // Zone 1: 0% to 100%
  const fill1 = Math.min(loadPercentage, 100);
  // Zone 2: 100% to 200%
  const fill2 = loadPercentage > 100 ? Math.min(loadPercentage - 100, 100) : 0;
  // Zone 3: 200%+
  const fill3 = loadPercentage > 200 ? Math.min(loadPercentage - 200, 100) : 0;

  // Handle toggling of individual hour blocks
  const handleToggleBlock = (hour: number) => {
    if (setSelectedFocusSlots && selectedFocusSlots) {
      if (selectedFocusSlots.includes(hour)) {
        setSelectedFocusSlots(selectedFocusSlots.filter((h) => h !== hour));
      } else {
        setSelectedFocusSlots([...selectedFocusSlots, hour].sort((a, b) => a - b));
      }
    } else {
      // Fallback sequential logic if slots state is not passed
      const index = hour - 9;
      setAvailableHours(index + 1);
    }
  };

  // Student presets
  const applyPreset = (type: "afternoon" | "evening" | "clear" | "all") => {
    if (!setSelectedFocusSlots) return;
    if (type === "afternoon") {
      setSelectedFocusSlots([13, 14, 15, 16]); // Afternoon default (1 PM - 5 PM)
    } else if (type === "evening") {
      setSelectedFocusSlots([17, 18, 19, 20]); // Evening default (5 PM - 9 PM)
    } else if (type === "clear") {
      setSelectedFocusSlots([]);
    } else if (type === "all") {
      setSelectedFocusSlots([9, 10, 11, 12, 13, 14, 15, 16, 17]); // All slots
    }
  };

  return (
    <div className="bg-[#161B2E] border border-slate-800 rounded-2xl p-6 space-y-6 text-left">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-black text-white flex items-center gap-2 tracking-tight">
          <Clock className="h-5 w-5 text-indigo-400" />
          Focus Capacity Calibration
        </h3>
      </div>

      {/* 9am - 6pm Timeline Block Picker */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
          <span className="text-slate-400 flex items-center gap-1.5 font-medium">
            <Sliders className="h-4 w-4 text-indigo-400" />
            Interactive Timeline (9:00 AM - 6:00 PM):
          </span>
          <span className="font-mono font-black text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-lg border border-indigo-500/20 text-xs self-start sm:self-auto">
            {availableHours} hrs selected
          </span>
        </div>

        {/* Student scheduling note */}
        <p className="text-[11px] text-slate-500 leading-relaxed">
          🎓 <strong>Students:</strong> Tap individual hour blocks to toggle them between <strong>Available Focus</strong> (free) and <strong>Class/Busy</strong> (occupied). Perfect for breaking up non-continuous schedules!
        </p>

        {/* Timeline Track with Labels and Overlay Blocks */}
        <div className="relative pt-7 pb-3 px-2 bg-slate-950/40 rounded-xl border border-slate-800/80">
          {/* Time Labels */}
          <div className="absolute top-1.5 left-2 right-2 flex justify-between text-[10px] font-mono font-black text-slate-500 px-1">
            <span>9 AM</span>
            <span>10 AM</span>
            <span>11 AM</span>
            <span>12 PM</span>
            <span>1 PM</span>
            <span>2 PM</span>
            <span>3 PM</span>
            <span>4 PM</span>
            <span>5 PM</span>
            <span>6 PM</span>
          </div>

          {/* Block visualization */}
          <div className="relative h-14 flex items-center gap-1.5 px-1 mt-1">
            {Array.from({ length: 9 }).map((_, i) => {
              const hourStart = 9 + i;
              const isAvailable = selectedFocusSlots 
                ? selectedFocusSlots.includes(hourStart)
                : (i + 1) <= availableHours;
              const isCommitted = (i + 1) <= committedHours;
              const isOverloadedBlock = isCommitted && !isAvailable;

              let blockBg = "bg-slate-900/50 border-slate-850 text-slate-600 hover:border-slate-700 hover:bg-slate-900";
              let statusText = "Class/Busy Hour (Unavailable)";
              
              if (isAvailable && isCommitted) {
                blockBg = "bg-indigo-600/20 border-indigo-500/40 text-indigo-300 hover:border-indigo-400/50";
                statusText = "Committed Task Slot";
              } else if (isAvailable) {
                blockBg = "bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 hover:border-emerald-500/50";
                statusText = "Available Focus Hour";
              } else if (isOverloadedBlock) {
                blockBg = "bg-red-500/20 border-red-500/50 text-red-400 animate-pulse";
                statusText = "Overcommitted Slot (Capacity Exceeded!)";
              }

              return (
                <button 
                  key={i} 
                  type="button"
                  className={`flex-1 h-12 rounded-lg border flex flex-col items-center justify-center text-[10px] font-bold transition-all duration-200 select-none cursor-pointer ${blockBg}`}
                  title={`${hourStart}:00 - ${hourStart+1}:00: ${statusText}. Click to toggle.`}
                  onClick={() => handleToggleBlock(hourStart)}
                >
                  <span className="font-mono text-[9px] opacity-60">{hourStart}:00</span>
                  <span className="text-[8px] font-black tracking-wider uppercase opacity-80 mt-0.5">
                    {isOverloadedBlock ? "Over" : isCommitted ? "Busy" : isAvailable ? "Focus" : "Class"}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Quick presets for students */}
          {setSelectedFocusSlots && (
            <div className="flex flex-wrap gap-2 justify-start items-center px-1.5 mt-3.5">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mr-1">
                Student Presets:
              </span>
              <button
                type="button"
                onClick={() => applyPreset("afternoon")}
                className="px-2 py-1 bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 rounded text-[9px] font-bold transition cursor-pointer"
              >
                Afternoon Gaps (1-5 PM)
              </button>
              <button
                type="button"
                onClick={() => applyPreset("evening")}
                className="px-2 py-1 bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 rounded text-[9px] font-bold transition cursor-pointer"
              >
                Evening Study (5-9 PM)
              </button>
              <button
                type="button"
                onClick={() => applyPreset("all")}
                className="px-2 py-1 bg-indigo-950/40 hover:bg-indigo-900/40 text-indigo-300 border border-indigo-500/20 rounded text-[9px] font-bold transition cursor-pointer"
              >
                Toggle All Free
              </button>
              <button
                type="button"
                onClick={() => applyPreset("clear")}
                className="px-2 py-1 bg-rose-950/20 hover:bg-rose-900/30 text-rose-400 border border-rose-500/10 rounded text-[9px] font-bold transition cursor-pointer ml-auto"
              >
                Clear All Busy
              </button>
            </div>
          )}

          {/* Fallback Range Slider if hooks are not supplied */}
          {!setSelectedFocusSlots && (
            <div className="px-1.5 mt-4 space-y-1">
              <input
                type="range"
                min="1"
                max="9"
                step="0.5"
                value={availableHours}
                onChange={(e) => setAvailableHours(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-[#7F5AF0] focus:outline-none"
              />
              <div className="flex justify-between text-[9px] text-slate-500 font-mono pt-1">
                <span>Drag to resize available focus window</span>
                <span>Focus load: {committedHours.toFixed(1)} hrs</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Segmented Progress Capacity Bar */}
      <div className="space-y-3 pt-2">
        <div className="flex justify-between items-center text-sm">
          <span className="text-slate-400 font-medium">Capacity Load Tracker</span>
          <span className={`font-mono font-black ${
            loadPercentage > 200 
              ? "text-red-400 animate-pulse" 
              : loadPercentage > 100 
                ? "text-amber-400" 
                : "text-emerald-400"
          }`}>
            {Math.round(loadPercentage)}%
          </span>
        </div>

        {/* 3 Segment Bars with Threshold Markers */}
        <div className="grid grid-cols-3 gap-3">
          {/* Segment 1: 0% - 100% */}
          <div className="space-y-1">
            <div className="relative h-3 bg-slate-950 border border-slate-900 rounded-full overflow-hidden">
              <div 
                className="h-full bg-emerald-500 transition-all duration-500 ease-out"
                style={{ width: `${fill1}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[9px] text-slate-500 font-mono">
              <span>0%</span>
              <span className="font-black text-slate-400">100% (Optimal)</span>
            </div>
          </div>

          {/* Segment 2: 100% - 200% */}
          <div className="space-y-1">
            <div className="relative h-3 bg-slate-950 border border-slate-900 rounded-full overflow-hidden">
              <div 
                className="h-full bg-amber-500 transition-all duration-500 ease-out"
                style={{ width: `${fill2}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[9px] text-slate-500 font-mono">
              <span>100%</span>
              <span className="font-black text-slate-400">200% (Manageable)</span>
            </div>
          </div>

          {/* Segment 3: 200%+ */}
          <div className="space-y-1">
            <div className="relative h-3 bg-slate-950 border border-slate-900 rounded-full overflow-hidden">
              <div 
                className="h-full bg-red-500 transition-all duration-500 ease-out"
                style={{ width: `${fill3}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[9px] text-slate-500 font-mono">
              <span>200%</span>
              <span className="font-black text-red-400">Severe Overload</span>
            </div>
          </div>
        </div>
      </div>

      {/* Capacity Alert Banner */}
      {loadPercentage > 100 ? (
        loadPercentage <= 200 ? (
          // Amber Overload Manageable (100% - 200%)
          <div className="p-4 bg-amber-950/20 border border-amber-500/30 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-sm animate-fadeIn">
            <div className="flex items-start space-x-2.5">
              <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
              <div className="text-slate-300">
                <span className="font-bold text-amber-400">Overloaded but manageable. </span>
                Your focus schedule is over-committed by {(committedHours - availableHours).toFixed(1)} hrs. Refine priorities.
              </div>
            </div>
            <button
              onClick={onAutoDefer}
              className="w-full md:w-auto px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl text-xs transition cursor-pointer text-center whitespace-nowrap"
            >
              Auto-Defer Overload
            </button>
          </div>
        ) : (
          // Red Overload Severe (>200%)
          <div className="p-4 bg-red-950/20 border border-red-500/30 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-sm animate-fadeIn">
            <div className="flex items-start space-x-2.5">
              <AlertTriangle className="h-5 w-5 text-red-500 shrink-0 mt-0.5 animate-pulse" />
              <div className="text-slate-300">
                <span className="font-bold text-red-400">CRITICAL OVERLOAD. </span>
                Severe paralysis risk! Schedule is at {Math.round(loadPercentage)}% capacity limit. Over-committed by {(committedHours - availableHours).toFixed(1)} hrs.
              </div>
            </div>
            <button
              onClick={onAutoDefer}
              className="w-full md:w-auto px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-black rounded-xl text-xs transition cursor-pointer text-center whitespace-nowrap shadow-lg shadow-red-950/40"
            >
              Auto-Defer Overload
            </button>
          </div>
        )
      ) : (
        // Safe green
        <div className="p-4 bg-emerald-950/10 border border-emerald-500/20 rounded-xl flex items-center space-x-2.5 text-sm text-slate-400">
          <div className="h-2 w-2 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
          <span>Workload is within safety boundaries. Focus schedule ready for smooth execution.</span>
        </div>
      )}
    </div>
  );
}
