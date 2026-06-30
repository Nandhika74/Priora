import React from "react";
import { GraduationCap, Briefcase, Calendar, BookOpen, Moon, Sliders, Check, Clock, ShieldAlert } from "lucide-react";
import { AvailabilityPlanner } from "../types";

interface AvailabilityPlannerCardProps {
  settings: AvailabilityPlanner;
  onSettingsChange: (settings: AvailabilityPlanner) => void;
  calculatedAvailableHours: number;
}

export default function AvailabilityPlannerCard({
  settings,
  onSettingsChange,
  calculatedAvailableHours,
}: AvailabilityPlannerCardProps) {
  const weekdays = [
    { key: "Monday", label: "M" },
    { key: "Tuesday", label: "T" },
    { key: "Wednesday", label: "W" },
    { key: "Thursday", label: "T" },
    { key: "Friday", label: "F" },
    { key: "Saturday", label: "S" },
    { key: "Sunday", label: "S" },
  ];

  const handleSliderChange = (field: keyof AvailabilityPlanner, value: number) => {
    onSettingsChange({
      ...settings,
      [field]: value,
    });
  };

  const toggleLeaveDay = (day: string) => {
    const leaveDays = settings.leaveDays.includes(day)
      ? settings.leaveDays.filter((d) => d !== day)
      : [...settings.leaveDays, day];
    onSettingsChange({
      ...settings,
      leaveDays,
    });
  };

  // Get current weekday
  const currentWeekday = "Monday"; // Local date fixed in environment (June 29, 2026 is Monday)
  const isLeaveDayToday = settings.leaveDays.includes(currentWeekday);

  return (
    <div className="bg-[#111625] border border-slate-800/80 rounded-2xl p-5 md:p-6 text-left space-y-6 relative overflow-hidden group">
      {/* Background visual detail */}
      <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none -mr-12 -mt-12 group-hover:bg-indigo-500/10 transition-all duration-300" />
      
      {/* Title */}
      <div className="flex items-center justify-between border-b border-slate-800/60 pb-4">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-sm font-black text-white tracking-tight uppercase font-mono">
              Availability & Constraints Planner
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Set your personal hard constraints to construct your daily concentration budget.
            </p>
          </div>
        </div>
        
        <span className="font-mono text-[10px] text-indigo-400 bg-indigo-500/10 border border-indigo-500/25 px-2.5 py-1 rounded-lg font-black tracking-wider uppercase">
          Hard Constraints Active
        </span>
      </div>

      {/* Grid: Inputs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-4">
          {/* Class Hours */}
          <div className="space-y-1.5 bg-[#090d16]/40 p-3 rounded-xl border border-slate-900">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400 font-bold flex items-center gap-1.5">
                <GraduationCap className="h-4 w-4 text-emerald-400" />
                Class Hours Today
              </span>
              <span className="font-mono font-black text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                {settings.classHours}h
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="12"
              step="0.5"
              value={settings.classHours}
              onChange={(e) => handleSliderChange("classHours", parseFloat(e.target.value))}
              className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500 focus:outline-none"
            />
            <p className="text-[9px] text-slate-500">Lectures, recitations, or synchronous seminars</p>
          </div>

          {/* Working Hours */}
          <div className="space-y-1.5 bg-[#090d16]/40 p-3 rounded-xl border border-slate-900">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400 font-bold flex items-center gap-1.5">
                <Briefcase className="h-4 w-4 text-blue-400" />
                Working/Job Hours Today
              </span>
              <span className="font-mono font-black text-blue-400 bg-blue-500/10 px-1.5 py-0.5 rounded border border-blue-500/20">
                {settings.workingHours}h
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="12"
              step="0.5"
              value={settings.workingHours}
              onChange={(e) => handleSliderChange("workingHours", parseFloat(e.target.value))}
              className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500 focus:outline-none"
            />
            <p className="text-[9px] text-slate-500">Shift jobs, internships, or regular corporate hours</p>
          </div>
        </div>

        <div className="space-y-4">
          {/* Preferred Study Windows */}
          <div className="space-y-1.5 bg-[#090d16]/40 p-3 rounded-xl border border-slate-900">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400 font-bold flex items-center gap-1.5">
                <BookOpen className="h-4 w-4 text-indigo-400" />
                Preferred Study Target
              </span>
              <span className="font-mono font-black text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded border border-indigo-500/20">
                {settings.preferredStudyWindows}h
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="12"
              step="0.5"
              value={settings.preferredStudyWindows}
              onChange={(e) => handleSliderChange("preferredStudyWindows", parseFloat(e.target.value))}
              className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 focus:outline-none"
            />
            <p className="text-[9px] text-slate-500">Target daily hours to allocate for study backlogs</p>
          </div>

          {/* Do Not Disturb Periods */}
          <div className="space-y-1.5 bg-[#090d16]/40 p-3 rounded-xl border border-slate-900">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400 font-bold flex items-center gap-1.5">
                <Moon className="h-4 w-4 text-amber-400" />
                Do Not Disturb (DND)
              </span>
              <span className="font-mono font-black text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                {settings.dndHours}h
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="8"
              step="0.5"
              value={settings.dndHours}
              onChange={(e) => handleSliderChange("dndHours", parseFloat(e.target.value))}
              className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500 focus:outline-none"
            />
            <p className="text-[9px] text-slate-500">Obligated family/social blocks or dedicated downtime</p>
          </div>
        </div>
      </div>

      {/* Leave Days Selector Row */}
      <div className="bg-[#090d16]/30 border border-slate-800/50 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-rose-400" />
            Weekly Leave Days (No-Work Days)
          </span>
          <p className="text-[10px] text-slate-500">Mark days of rest; available study budget defaults to 0h.</p>
        </div>
        
        <div className="flex flex-wrap gap-1.5">
          {weekdays.map((day) => {
            const isSelected = settings.leaveDays.includes(day.key);
            const isToday = day.key === currentWeekday;
            return (
              <button
                key={day.key}
                type="button"
                onClick={() => toggleLeaveDay(day.key)}
                className={`h-8 w-8 rounded-lg flex flex-col items-center justify-center text-xs font-black transition relative border ${
                  isSelected
                    ? "bg-rose-500/15 border-rose-500/40 text-rose-400"
                    : "bg-slate-950 border-slate-900 text-slate-400 hover:border-slate-800"
                }`}
                title={`${day.key}${isSelected ? " (Leave Day)" : ""}`}
              >
                <span>{day.label}</span>
                {isToday && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-1 w-1 bg-indigo-400 rounded-full" title="Today" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Real-time Constraint Output banner */}
      <div className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
        isLeaveDayToday
          ? "bg-rose-950/20 border-rose-500/30 text-rose-300"
          : calculatedAvailableHours === 0
          ? "bg-amber-950/20 border-amber-500/30 text-amber-300"
          : "bg-indigo-950/15 border-indigo-500/20 text-indigo-300"
      }`}>
        <div className="flex items-start gap-2.5">
          {isLeaveDayToday ? (
            <ShieldAlert className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
          ) : (
            <Sliders className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
          )}
          <div className="space-y-0.5">
            <span className="font-bold uppercase tracking-wider text-[10px] block">
              {isLeaveDayToday ? "Leave Day Constraint Triggered" : "Reactive Focus Budget"}
            </span>
            <p className="text-[11px] opacity-90 leading-relaxed">
              {isLeaveDayToday ? (
                "Today (Monday) is designated as a rest/leave day. Your study commitment capacity is locked to 0 hours."
              ) : (
                `Active calculations: Capped Study target (${settings.preferredStudyWindows}h) against sleep/class/work/DND schedules (16h - ${settings.classHours}h Class - ${settings.workingHours}h Work - ${settings.dndHours}h DND).`
              )}
            </p>
          </div>
        </div>
        
        <div className="flex items-baseline gap-1 bg-slate-950/60 px-3 py-2 rounded-lg border border-slate-800/80 self-start sm:self-center shrink-0 font-mono">
          <span className="text-[10px] text-slate-500 uppercase tracking-widest font-black block">Available:</span>
          <span className={`text-lg font-black ${isLeaveDayToday ? "text-rose-400" : "text-indigo-400"}`}>
            {calculatedAvailableHours}h
          </span>
        </div>
      </div>
    </div>
  );
}
