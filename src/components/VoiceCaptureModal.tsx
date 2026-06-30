import React, { useState, useEffect, useRef } from "react";
import { Mic, Square, Sparkles, Check, AlertCircle, X, Loader2, Edit3, CheckSquare, Calendar, ShieldAlert, Clock, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface VoiceCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGeneratePlan: (transcript: string) => Promise<void>;
  isAnalyzing: boolean;
}

interface ExtractedData {
  tasks: string[];
  schedule: string[];
  deadlines: string[];
  availability: string[];
  priorities: string[];
}

export default function VoiceCaptureModal({
  isOpen,
  onClose,
  onGeneratePlan,
  isAnalyzing
}: VoiceCaptureModalProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [isEditingTranscript, setIsEditingTranscript] = useState(false);
  const [editedText, setEditedText] = useState("");

  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);

  const recognitionRef = useRef<any>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const previousTranscriptRef = useRef("");
  const isExplicitStopRef = useRef(false);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopTimer();
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  const formatTime = (seconds: number) => {
    const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
    const ss = String(seconds % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  };

  const startTimer = () => {
    stopTimer();
    setElapsedSeconds(0);
    timerRef.current = setInterval(() => {
      setElapsedSeconds((prev) => {
        if (prev >= 120) {
          // Auto stop at 2 minutes
          handleStopRecording();
          return 120;
        }
        return prev + 1;
      });
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleStartRecording = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setExtractError("Web Speech API is not supported in this browser. Please try Chrome or Safari, or enter text manually.");
      return;
    }

    setTranscript("");
    setEditedText("");
    setExtractedData(null);
    setExtractError(null);
    previousTranscriptRef.current = "";
    isExplicitStopRef.current = false;

    try {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "en-US";

      rec.onstart = () => {
        setIsRecording(true);
        startTimer();
      };

      rec.onresult = (event: any) => {
        let finalSessionText = "";
        let interimSessionText = "";

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalSessionText += event.results[i][0].transcript + " ";
          } else {
            interimSessionText += event.results[i][0].transcript;
          }
        }

        const currentText = (finalSessionText + interimSessionText).trim();
        const fullTranscript = previousTranscriptRef.current 
          ? (previousTranscriptRef.current + " " + currentText).trim() 
          : currentText;

        setTranscript(fullTranscript);
        setEditedText(fullTranscript);
      };

      rec.onerror = (event: any) => {
        console.error("Speech Recognition Error:", event);
        if (event.error !== "no-speech") {
          setExtractError(`Voice capture error: ${event.error}`);
        }
      };

      rec.onend = () => {
        // If the recording stopped because of browser silence threshold but the user did NOT click stop,
        // and we haven't hit the 2-minute limit, resume recording!
        if (!isExplicitStopRef.current && elapsedSeconds < 120 && isOpen) {
          console.log("Speech recognition stopped prematurely, restarting session to keep active...");
          previousTranscriptRef.current = transcript;
          try {
            recognitionRef.current.start();
          } catch (err) {
            console.error("Failed to restart recognition:", err);
            setIsRecording(false);
            stopTimer();
          }
        } else {
          setIsRecording(false);
          stopTimer();
        }
      };

      recognitionRef.current = rec;
      rec.start();

    } catch (err: any) {
      console.error("Speech Recognition Start Failed:", err);
      setExtractError("Failed to initialize microphone connection.");
      setIsRecording(false);
      stopTimer();
    }
  };

  const handleStopRecording = () => {
    isExplicitStopRef.current = true;
    setIsRecording(false);
    stopTimer();
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  const handleToggleRecord = () => {
    if (isRecording) {
      handleStopRecording();
    } else {
      handleStartRecording();
    }
  };

  const handleExtractInfo = async () => {
    const textToAnalyze = editedText.trim() || transcript.trim();
    if (!textToAnalyze) {
      setExtractError("Please dictate or type some details first.");
      return;
    }

    setIsExtracting(true);
    setExtractError(null);
    setExtractedData(null);

    try {
      const response = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: textToAnalyze, currentTime: new Date().toISOString() })
      });

      if (!response.ok) {
        throw new Error("Failed to connect with Priora extraction services.");
      }

      const data = await response.json();
      setExtractedData({
        tasks: Array.isArray(data.tasks) ? data.tasks : [],
        schedule: Array.isArray(data.schedule) ? data.schedule : [],
        deadlines: Array.isArray(data.deadlines) ? data.deadlines : [],
        availability: Array.isArray(data.availability) ? data.availability : [],
        priorities: Array.isArray(data.priorities) ? data.priorities : []
      });

    } catch (err: any) {
      console.error(err);
      setExtractError(err.message || "An issue occurred while analyzing speech components.");
    } finally {
      setIsExtracting(false);
    }
  };

  const handleApproveAndGenerate = async () => {
    const textToAnalyze = editedText.trim() || transcript.trim();
    if (!textToAnalyze) return;

    try {
      await onGeneratePlan(textToAnalyze);
      onClose();
    } catch (err) {
      console.error(err);
      setExtractError("Failed to integrate priorities and compile schedule.");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-[#0d1220] border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="p-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-lg text-indigo-400">
              <Mic className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-100 uppercase tracking-widest font-mono">Continuous Voice Dictation</h3>
              <p className="text-[10px] text-slate-500 font-mono">Real-time transcription & schedule engine extraction</p>
            </div>
          </div>
          <button
            id="btn-voice-close"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-300 hover:bg-slate-800/40 rounded-xl transition cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* Main Voice Capture Console */}
          <div className="p-6 bg-[#161B2E] border border-slate-800 rounded-2xl flex flex-col items-center justify-center text-center space-y-4">
            
            {/* Pulsing Capture Circle */}
            <button
              id="btn-voice-toggle-record"
              onClick={handleToggleRecord}
              className={`relative flex items-center justify-center w-16 h-16 rounded-full transition-all duration-300 shadow-lg cursor-pointer ${
                isRecording 
                  ? "bg-rose-500/20 border-2 border-rose-500 text-rose-500 shadow-rose-950/20" 
                  : "bg-indigo-600/10 border border-indigo-500/30 text-indigo-400 hover:bg-indigo-600/20 shadow-indigo-950/20"
              }`}
            >
              {isRecording ? (
                <div className="relative flex items-center justify-center">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-25 animate-ping" />
                  <Square className="h-6 w-6 fill-rose-500" />
                </div>
              ) : (
                <Mic className="h-7 w-7" />
              )}
            </button>

            {/* Status Display */}
            <div className="space-y-1">
              <span className="text-xs font-bold font-mono tracking-wider text-slate-400 block uppercase">
                {isRecording ? "Listening..." : "Microphone Ready"}
              </span>
              <span className="text-[11px] font-mono text-slate-500 block">
                {isRecording ? `${formatTime(elapsedSeconds)} elapsed` : "Press mic to speak. Dictate continuously up to 2 minutes."}
              </span>
            </div>
          </div>

          {/* Transcript Preview Area */}
          {(transcript || isEditingTranscript) && (
            <div className="space-y-2 text-left">
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest font-mono">Real-time Transcript</span>
                
                <button
                  id="btn-voice-edit"
                  onClick={() => setIsEditingTranscript(!isEditingTranscript)}
                  className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 cursor-pointer transition"
                >
                  <Edit3 className="h-3 w-3" />
                  <span>{isEditingTranscript ? "View Mode" : "Edit Text"}</span>
                </button>
              </div>

              {isEditingTranscript ? (
                <textarea
                  id="voice-transcript-editor"
                  value={editedText}
                  onChange={(e) => setEditedText(e.target.value)}
                  placeholder="Review or edit transcript text here..."
                  className="w-full h-24 p-3 bg-slate-950 border border-slate-800 text-slate-200 rounded-xl text-xs focus:outline-hidden focus:border-indigo-500 focus:ring-0 leading-relaxed resize-none font-sans"
                />
              ) : (
                <div className="p-4 bg-slate-950 border border-slate-900 rounded-xl text-xs text-slate-200 leading-relaxed font-sans min-h-[4rem]">
                  {transcript ? (
                    <span>{transcript}</span>
                  ) : (
                    <span className="text-slate-650 italic">Your spoken transcript will appear here in real-time...</span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Errors, if any */}
          {extractError && (
            <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-start gap-3 text-left">
              <AlertCircle className="h-4.5 w-4.5 text-rose-500 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-[10px] font-black text-rose-400 uppercase tracking-wider font-mono">Processing Impediment</h4>
                <p className="text-[11px] text-slate-300 leading-relaxed">{extractError}</p>
              </div>
            </div>
          )}

          {/* Extraction Stage */}
          {transcript && !isRecording && (
            <div className="flex justify-center shrink-0 pt-2">
              <button
                id="btn-voice-extract"
                onClick={handleExtractInfo}
                disabled={isExtracting || isAnalyzing}
                className="w-full py-3 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 text-slate-200 disabled:opacity-50 font-bold text-xs tracking-wider uppercase font-mono rounded-xl transition cursor-pointer flex items-center justify-center gap-2 shadow-md"
              >
                {isExtracting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
                    <span>Extracting intelligence metrics...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 text-indigo-400" />
                    <span>Extract Tasks & Schedule Constraints</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Display Extracted Metadata Block */}
          <AnimatePresence>
            {extractedData && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="space-y-4 text-left"
              >
                <div className="border-t border-slate-800/80 pt-4">
                  <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest font-mono block mb-3">
                    Extracted Intelligence Preview
                  </span>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    
                    {/* Detected Tasks */}
                    <div className="p-4 bg-slate-950/40 border border-slate-900 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 text-[#7C3AED] font-bold text-xs font-mono uppercase tracking-wider">
                        <CheckSquare className="h-3.5 w-3.5" />
                        <span>Detected Tasks</span>
                      </div>
                      {extractedData.tasks.length === 0 ? (
                        <p className="text-[11px] text-slate-500 italic">No tasks detected.</p>
                      ) : (
                        <ul className="space-y-1.5">
                          {extractedData.tasks.map((task, idx) => (
                            <li key={idx} className="text-xs text-slate-300 flex items-start gap-1.5 leading-relaxed">
                              <span className="text-indigo-400 mt-0.5">•</span>
                              <span>{task}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Detected Schedule */}
                    <div className="p-4 bg-slate-950/40 border border-slate-900 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 text-indigo-400 font-bold text-xs font-mono uppercase tracking-wider">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>Detected Schedule</span>
                      </div>
                      {extractedData.schedule.length === 0 ? (
                        <p className="text-[11px] text-slate-500 italic">No scheduled events detected.</p>
                      ) : (
                        <ul className="space-y-1.5">
                          {extractedData.schedule.map((item, idx) => (
                            <li key={idx} className="text-xs text-slate-300 flex items-start gap-1.5 leading-relaxed">
                              <span className="text-indigo-400 mt-0.5">•</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Stated Deadlines */}
                    <div className="p-4 bg-slate-950/40 border border-slate-900 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 text-rose-400 font-bold text-xs font-mono uppercase tracking-wider">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        <span>Stated Deadlines</span>
                      </div>
                      {extractedData.deadlines.length === 0 ? (
                        <p className="text-[11px] text-slate-500 italic">No deadlines specified.</p>
                      ) : (
                        <ul className="space-y-1.5">
                          {extractedData.deadlines.map((item, idx) => (
                            <li key={idx} className="text-xs text-slate-300 flex items-start gap-1.5 leading-relaxed">
                              <span className="text-rose-400 mt-0.5">•</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Stated Availability */}
                    <div className="p-4 bg-slate-950/40 border border-slate-900 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs font-mono uppercase tracking-wider">
                        <Clock className="h-3.5 w-3.5" />
                        <span>Availability & Windows</span>
                      </div>
                      {extractedData.availability.length === 0 ? (
                        <p className="text-[11px] text-slate-500 italic">No explicit available window specified.</p>
                      ) : (
                        <ul className="space-y-1.5">
                          {extractedData.availability.map((item, idx) => (
                            <li key={idx} className="text-xs text-slate-300 flex items-start gap-1.5 leading-relaxed">
                              <span className="text-emerald-400 mt-0.5">•</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                  </div>

                  {/* Explicit Priorities */}
                  {extractedData.priorities.length > 0 && (
                    <div className="mt-4 p-4 bg-slate-950/40 border border-slate-900 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 text-amber-400 font-bold text-xs font-mono uppercase tracking-wider">
                        <Check className="h-3.5 w-3.5" />
                        <span>Stated Priorities</span>
                      </div>
                      <ul className="space-y-1.5">
                        {extractedData.priorities.map((item, idx) => (
                          <li key={idx} className="text-xs text-slate-300 flex items-start gap-1.5 leading-relaxed">
                            <span className="text-amber-400 mt-0.5">•</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>

        {/* Action Bar */}
        <div className="px-6 py-4 border-t border-slate-800 bg-[#0d1220] flex items-center justify-end gap-3 shrink-0">
          <button
            id="btn-voice-cancel"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold tracking-wider text-slate-400 hover:text-slate-200 font-mono uppercase rounded-xl transition cursor-pointer"
          >
            Cancel
          </button>
          
          <button
            id="btn-voice-approve"
            onClick={handleApproveAndGenerate}
            disabled={!transcript || isRecording || isAnalyzing}
            className="px-5 py-2.5 bg-[#7C3AED] hover:bg-[#6D28D9] disabled:bg-slate-800 disabled:text-slate-600 text-white disabled:opacity-50 text-xs font-bold tracking-wider uppercase font-mono rounded-xl transition cursor-pointer flex items-center gap-1.5 shadow-md shadow-[#7C3AED]/20"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Integrating...</span>
              </>
            ) : (
              <>
                <span>Approve & Generate Plan</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
