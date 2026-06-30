import { useState, FormEvent } from "react";
import { Sliders, Plus, Trash2, Check, RefreshCw, HelpCircle } from "lucide-react";
import { UserRule } from "../types";

interface RulesManagerProps {
  rules: UserRule[];
  onToggleRule: (id: string) => void;
  onAddRule: (text: string) => void;
  onDeleteRule: (id: string) => void;
  onResetRules: () => void;
}

export default function RulesManager({
  rules,
  onToggleRule,
  onAddRule,
  onDeleteRule,
  onResetRules,
}: RulesManagerProps) {
  const [newRuleText, setNewRuleText] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (newRuleText.trim()) {
      onAddRule(newRuleText.trim());
      setNewRuleText("");
      setIsAdding(false);
    }
  };

  return (
    <div id="rules-manager-card" className="bg-slate-900/60 border border-slate-800/80 rounded-2xl overflow-hidden shadow-xl">
      <div className="p-5 bg-slate-950/40 border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Sliders className="h-4 w-4 text-indigo-400" />
          <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">My Priority Rules</h3>
        </div>
        <button
          id="btn-reset-rules"
          onClick={onResetRules}
          title="Reset to default rules"
          className="text-slate-500 hover:text-white p-1 rounded-md hover:bg-slate-800/60 transition-colors cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="p-5">
        {/* Core priority rule override note */}
        <div className="mb-4 p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl flex items-center space-x-2 animate-fadeIn">
          <div className="h-2 w-2 rounded-full bg-[#7F5AF0] animate-pulse shrink-0" />
          <span className="text-xs font-semibold text-indigo-300">
            User rules always take priority over AI suggestions
          </span>
        </div>

        <p className="text-xs text-slate-400 mb-4 leading-relaxed">
          Priora doesn&apos;t enforce one universal priority scale. Specify your individual constraints, life values, and habits. The AI builds plans that accommodate your rules.
        </p>

        <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-800">
          {rules.length === 0 ? (
            <div className="text-center py-4 bg-slate-950/30 rounded-lg border border-dashed border-slate-800">
              <p className="text-xs text-slate-500">No preference rules active. Defaulting to standard prioritisation.</p>
            </div>
          ) : (
            rules.map((rule) => (
              <div
                key={rule.id}
                className={`flex items-start justify-between p-3 rounded-xl border transition-all text-xs ${
                  rule.enabled
                    ? "bg-[#1E2235]/60 border-slate-800 text-slate-200"
                    : "bg-slate-950/20 border-slate-900/60 text-slate-600 line-through"
                }`}
              >
                <div className="flex items-start space-x-2.5 flex-1 pr-2">
                  <button
                    id={`toggle-rule-${rule.id}`}
                    onClick={() => onToggleRule(rule.id)}
                    className={`h-4.5 w-4.5 rounded border shrink-0 mt-0.5 flex items-center justify-center transition-all cursor-pointer ${
                      rule.enabled
                        ? "bg-[#7F5AF0] border-[#7F5AF0] text-white"
                        : "bg-slate-950 border-slate-800"
                    }`}
                  >
                    {rule.enabled && <Check className="h-3 w-3 stroke-[3]" />}
                  </button>
                  <span className="leading-normal">{rule.text}</span>
                </div>
                {!rule.isDefault && (
                  <button
                    id={`delete-rule-${rule.id}`}
                    onClick={() => onDeleteRule(rule.id)}
                    className="text-slate-500 hover:text-red-400 p-0.5 rounded transition-colors shrink-0 cursor-pointer"
                    title="Delete custom rule"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        {isAdding ? (
          <form onSubmit={handleSubmit} className="mt-3 flex items-center space-x-1.5">
            <input
              id="input-new-rule"
              type="text"
              required
              value={newRuleText}
              onChange={(e) => setNewRuleText(e.target.value)}
              placeholder="e.g. Health first, work done by 6 PM"
              className="flex-1 text-xs px-3 py-2 rounded-xl border border-slate-800 focus:outline-hidden focus:border-[#7F5AF0] bg-slate-950 text-slate-200 placeholder:text-slate-600"
            />
            <button
              id="btn-save-rule"
              type="submit"
              className="px-3.5 py-2 bg-[#7F5AF0] hover:bg-[#6c47df] text-white rounded-xl text-xs font-semibold shrink-0 transition-colors cursor-pointer"
            >
              Add
            </button>
            <button
              id="btn-cancel-rule"
              type="button"
              onClick={() => {
                setIsAdding(false);
                setNewRuleText("");
              }}
              className="px-3 py-2 border border-slate-800 text-slate-400 rounded-xl text-xs font-semibold hover:bg-slate-900 shrink-0 transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </form>
        ) : (
          <button
            id="btn-add-rule-toggle"
            onClick={() => setIsAdding(true)}
            className="mt-3 flex items-center justify-center space-x-1 w-full py-2.5 border border-dashed border-slate-800 hover:border-[#7F5AF0]/50 rounded-xl text-xs font-bold text-slate-400 hover:text-white transition-all bg-slate-950/40 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Custom Rule / Habit</span>
          </button>
        )}
        
        <div className="mt-4 p-3 bg-slate-950/30 rounded-xl flex items-start space-x-1.5 border border-slate-800/60">
          <HelpCircle className="h-3.5 w-3.5 text-indigo-400 shrink-0 mt-0.5" />
          <p className="text-[10px] text-slate-400 leading-normal">
            Rules directly impact the AI&apos;s scheduling engine during task breakdown, helping it balance critical academic deadlines against mental wellness and personal space.
          </p>
        </div>
      </div>
    </div>
  );
}
