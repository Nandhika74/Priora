import React, { useState } from "react";
import { Task, TaskPriority } from "../types";
import { Clock, Calendar, Check, Zap, Sparkles, Plus } from "lucide-react";

interface FocusTimelineProps {
  tasks: Task[];
  onAssignTimeBlock: (taskId: string, timeBlock: string) => void;
  selectedTaskId: string | null;
  onSelectTask: (id: string) => void;
  selectedFocusSlots?: number[];
}

interface HourSlot {
  id: string;
  label: string;
  rangeText: string;
  isAISuggested: boolean;
}

export default function FocusTimeline({
  tasks,
  onAssignTimeBlock,
  selectedTaskId,
  onSelectTask,
  selectedFocusSlots,
}: FocusTimelineProps) {
  const [dragOverSlot, setDragOverSlot] = useState<string | null>(null);

  // 12 Slots from 8:00 AM to 8:00 PM
  const slots: HourSlot[] = [
    { id: "08:00", label: "08:00 AM", rangeText: "08:00 - 09:00", isAISuggested: false },
    { id: "09:00", label: "09:00 AM", rangeText: "09:00 - 10:00", isAISuggested: true }, // Deep work
    { id: "10:00", label: "10:00 AM", rangeText: "10:00 - 11:00", isAISuggested: true }, // Deep work
    { id: "11:00", label: "11:00 AM", rangeText: "11:00 - 12:00", isAISuggested: false },
    { id: "12:00", label: "12:00 PM", rangeText: "12:00 - 13:00", isAISuggested: false },
    { id: "13:00", label: "01:00 PM", rangeText: "13:00 - 14:00", isAISuggested: false },
    { id: "14:00", label: "02:00 PM", rangeText: "14:00 - 15:00", isAISuggested: true }, // Deep work
    { id: "15:00", label: "03:00 PM", rangeText: "15:00 - 16:00", isAISuggested: true }, // Deep work
    { id: "16:00", label: "04:00 PM", rangeText: "16:00 - 17:00", isAISuggested: false },
    { id: "17:00", label: "05:00 PM", rangeText: "17:00 - 18:00", isAISuggested: false },
    { id: "18:00", label: "06:00 PM", rangeText: "18:00 - 19:00", isAISuggested: false },
    { id: "19:00", label: "07:00 PM", rangeText: "19:00 - 20:00", isAISuggested: false },
  ];

  // Helper to find which tasks are assigned to a slot
  const getTasksForSlot = (slot: HourSlot) => {
    return tasks.filter((t) => {
      if (t.status === "completed") return false;
      const block = (t.user_override_time_block || t.recommended_time_block || "").toLowerCase();
      // Match hour label (e.g. "09:00" or "9:00" or "10:00" or simple text check)
      const slotHour = slot.id; // "09:00"
      const simpleHour = slot.id.startsWith("0") ? slot.id.substring(1) : slot.id; // "9:00"
      return block.includes(slotHour) || block.includes(simpleHour) || block.includes(slot.label.toLowerCase());
    });
  };

  // Drag & Drop Handlers
  const handleDragOver = (e: React.DragEvent, slotId: string) => {
    e.preventDefault();
    setDragOverSlot(slotId);
  };

  const handleDragLeave = () => {
    setDragOverSlot(null);
  };

  const handleDrop = (e: React.DragEvent, slot: HourSlot) => {
    e.preventDefault();
    setDragOverSlot(null);
    const taskId = e.dataTransfer.getData("text/plain");
    if (taskId) {
      onAssignTimeBlock(taskId, slot.rangeText);
    }
  };

  const handleSlotClick = (slot: HourSlot) => {
    if (selectedTaskId) {
      onAssignTimeBlock(selectedTaskId, slot.rangeText);
    }
  };

  const getPriorityBorder = (priority: TaskPriority) => {
    if (priority === "Critical") return "border-l-red-500 bg-red-950/20";
    if (priority === "High") return "border-l-amber-500 bg-amber-950/10";
    if (priority === "Medium") return "border-l-indigo-500 bg-indigo-950/15";
    return "border-l-slate-500 bg-slate-900/40";
  };

  const getPriorityDot = (priority: TaskPriority) => {
    if (priority === "Critical") return "bg-red-500";
    if (priority === "High") return "bg-amber-500";
    if (priority === "Medium") return "bg-indigo-400";
    return "bg-slate-400";
  };

  return (
    <div className="bg-[#111625] border border-slate-800/80 rounded-2xl p-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center space-x-2">
            <Clock className="h-4 w-4 text-indigo-400" />
            <span>Focus Timeline (8 AM - 8 PM)</span>
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Plan your available free hours. Select a task below and click a slot, or drag tasks to schedule.
          </p>
        </div>
        <div className="flex items-center space-x-4 text-[10px] font-mono text-slate-400 shrink-0">
          <div className="flex items-center space-x-1.5">
            <span className="h-2 w-2 rounded-full bg-[#7C3AED]/20 border border-[#7C3AED]/60" />
            <span>AI Suggested Focus</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="h-2 w-2 rounded bg-slate-800" />
            <span>Free Slot</span>
          </div>
        </div>
      </div>

      {/* Horizontal timeline slots scroll container */}
      <div className="overflow-x-auto pb-4 pt-1 flex gap-3 snap-x scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
        {slots.map((slot) => {
          const slotTasks = getTasksForSlot(slot);
          const isAISuggested = slot.isAISuggested;
          const isOverLimit = slotTasks.length > 1; // Overloaded slot flagged in red
          const isTargeted = dragOverSlot === slot.id;

          const hourNum = parseInt(slot.id.split(":")[0]);
          const isSlotCalibratedAvailable = selectedFocusSlots 
            ? selectedFocusSlots.includes(hourNum) 
            : true;

          return (
            <div
              key={slot.id}
              onDragOver={(e) => isSlotCalibratedAvailable && handleDragOver(e, slot.id)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => isSlotCalibratedAvailable && handleDrop(e, slot)}
              onClick={() => isSlotCalibratedAvailable && handleSlotClick(slot)}
              className={`min-w-[160px] sm:min-w-[180px] flex-1 snap-start rounded-xl p-3 border transition-all duration-200 flex flex-col justify-between min-h-32 max-h-44 select-none relative ${
                !isSlotCalibratedAvailable
                  ? "bg-slate-950/20 border-slate-900/40 opacity-40 cursor-not-allowed"
                  : isTargeted
                  ? "bg-indigo-950/40 border-indigo-400 scale-[0.98] cursor-pointer"
                  : isOverLimit
                  ? "bg-red-950/10 border-red-500/40 hover:border-red-500/60 cursor-pointer"
                  : isAISuggested
                  ? "bg-indigo-950/10 border-indigo-500/30 hover:border-indigo-400/40 cursor-pointer"
                  : "bg-[#0d111d] border-slate-800 hover:border-slate-700 cursor-pointer"
              }`}
            >
              {/* Header: Hour and Overload state */}
              <div className="flex justify-between items-center">
                <span className="text-xs font-black text-slate-200 font-mono">
                  {slot.label}
                </span>
                {!isSlotCalibratedAvailable ? (
                  <span className="text-[9px] font-bold text-slate-500 bg-slate-950/40 px-1.5 py-0.5 rounded border border-slate-900">
                    Class/Busy
                  </span>
                ) : isOverLimit ? (
                  <span className="text-[9px] font-bold text-red-400 bg-red-950/30 px-1.5 py-0.5 rounded border border-red-500/20">
                    Overloaded
                  </span>
                ) : isAISuggested && slotTasks.length === 0 ? (
                  <span className="text-[9px] font-black text-indigo-400 flex items-center space-x-0.5 uppercase tracking-wider font-mono">
                    <Sparkles className="h-2.5 w-2.5" />
                    <span>Focus Slot</span>
                  </span>
                ) : null}
              </div>

              {/* Body: Task display */}
              <div className="flex-1 my-2 flex flex-col justify-center overflow-y-auto min-h-0">
                {!isSlotCalibratedAvailable ? (
                  <div className="text-center py-2 text-[10px] text-slate-500 font-medium italic">
                    Unavailable Time
                  </div>
                ) : slotTasks.length > 0 ? (
                  <div className="space-y-1.5">
                    {slotTasks.map((task) => {
                      const prio = task.user_override_priority || task.suggested_priority;
                      return (
                        <div
                          key={task.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectTask(task.id);
                          }}
                          className={`p-2 rounded-lg border-l-3 border border-slate-800 text-left transition hover:bg-slate-900 overflow-hidden text-ellipsis ${getPriorityBorder(prio)}`}
                        >
                          <div className="flex items-center space-x-1.5">
                            <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${getPriorityDot(prio)}`} />
                            <h4 className="text-[10px] font-black text-white truncate leading-none">
                              {task.title}
                            </h4>
                          </div>
                          <span className="text-[8px] text-slate-500 font-mono mt-1 block">
                            {task.category}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-2 flex flex-col items-center justify-center space-y-1">
                    {selectedTaskId ? (
                      <span className="text-[9px] text-indigo-400 font-bold group-hover:underline flex items-center space-x-1">
                        <Plus className="h-3 w-3" />
                        <span>Schedule task</span>
                      </span>
                    ) : (
                      <span className="text-[9px] text-slate-600 font-mono uppercase tracking-widest font-bold">
                        {isAISuggested ? "Deep Work slot" : "Free slot"}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Footer text */}
              <div className="text-[8px] text-slate-600 font-mono">
                {slot.rangeText}
              </div>
            </div>
          );
        })}
      </div>

      {/* Unscheduled Tasks Section */}
      {(() => {
        const unscheduled = tasks.filter((t) => {
          if (t.status === "completed") return false;
          const block = t.user_override_time_block || t.recommended_time_block || "";
          return block === "" || block.toLowerCase() === "unscheduled" || block.toLowerCase() === "not scheduled";
        });

        return (
          <div className="border-t border-slate-800/60 pt-4 mt-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-black text-slate-300 font-mono uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                Unscheduled Queue ({unscheduled.length})
              </span>
              {selectedTaskId && unscheduled.some(t => t.id === selectedTaskId) && (
                <span className="text-[10px] font-bold text-indigo-400 animate-pulse bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-lg">
                  👈 Tap an Hour Slot above to schedule selected task
                </span>
              )}
            </div>
            
            {unscheduled.length === 0 ? (
              <p className="text-[11px] text-slate-500 italic">
                All daily active tasks have been allocated into focus time blocks! Outstanding tactical alignment.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {unscheduled.map((task) => {
                  const prio = task.user_override_priority || task.suggested_priority;
                  const isSelected = selectedTaskId === task.id;
                  
                  return (
                    <button
                      key={task.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", task.id);
                      }}
                      onClick={() => onSelectTask(task.id)}
                      className={`px-3 py-2 rounded-xl border text-left transition-all text-xs flex items-center gap-2 relative ${
                        isSelected
                          ? "bg-indigo-600/15 border-indigo-400 text-white ring-2 ring-indigo-400/30 shadow-lg scale-[1.02]"
                          : "bg-slate-950 border-slate-800/80 text-slate-300 hover:border-slate-700 hover:text-white"
                      }`}
                    >
                      <span className={`h-2 w-2 rounded-full ${getPriorityDot(prio)} shrink-0`} />
                      <div className="flex flex-col">
                        <span className="font-bold leading-none">{task.title}</span>
                        <span className="text-[8px] text-slate-500 font-mono mt-0.5 uppercase tracking-wider">
                          {task.effort_score} pts • {task.category}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}

