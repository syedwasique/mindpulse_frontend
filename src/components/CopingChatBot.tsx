import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Sparkles,
  RotateCcw,
  X,
  Bot,
  User,
  ShieldAlert,
  Activity,
  Maximize2,
  Minimize2,
  FileText,
  UploadCloud,
  ClipboardPaste,
  Check,
  AlertCircle,
  Trash2,
  FileUp,
} from 'lucide-react';
import {
  sendChatMessage,
  parsePdfReport,
  type ChatMessage,
  type AnalysisResponse,
  type ParsedReport,
} from '../api/analyze';

interface CopingChatBotProps {
  currentAnalysis?: AnalysisResponse | null;
  isFloating?: boolean;
  onClose?: () => void;
  defaultExpanded?: boolean;
  className?: string;
  id?: string;
}

const INITIAL_GREETING: ChatMessage = {
  id: 'msg-welcome',
  sender: 'assistant',
  text: `Hello! I am **MindPulse Clinical AI**, your emotional coping companion. 

I am here to offer empathetic support, mindfulness exercises, and practical coping strategies for whatever you are experiencing.

How are you feeling right now? You can share whatever is on your mind, ask for a grounding technique, or click **"Paste Report"** above to consult me about an existing MindPulse assessment report.`,
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
};

const SAMPLE_MINDPULSE_REPORT = `MINDPULSE AI
Generated: November 07, 2026 - 20:30:00 UTC
Report Ref: MP-C47901
Comprehensive Sentiment & Psychological Assessment Report

1. Analyzed User Input
"My chest has been tight all afternoon. I feel a wave of dread and panic, and I can't catch my breath or stop worrying about failing."

2. Executive Summary & Core Classification
Overall Sentiment: Negative
Risk Level: HIGH RISK
Primary Model Class: Anxious/Stress
Flagged Status: FLAGGED FOR REVIEW
Confidence Score: 89.2%
Sarcasm Detected: NO (Literal Interpretation)

3. Psychological Dimension Analysis & Explanations
• Anxiety & Panic Indicators: HIGH
• Stress & Burnout Level: HIGH
• Depression & Mood Deficit: MEDIUM
• Anger & Hostility Signal: LOW
• Positivity & Emotional Wellness: LOW

4. Clinical Guidance
Recommendation: High distress detected. Somatic grounding and parasympathetic vagal activation recommended.`;

export const CopingChatBot: React.FC<CopingChatBotProps> = ({
  currentAnalysis,
  isFloating = false,
  onClose,
  defaultExpanded = true,
  className,
  id,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_GREETING]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  // Attached PDF Report State
  const [attachedReport, setAttachedReport] = useState<ParsedReport | null>(null);
  const [showAttachModal, setShowAttachModal] = useState<boolean>(false);
  const [attachTab, setAttachTab] = useState<'paste' | 'upload' | 'current'>('paste');
  const [pastedReportText, setPastedReportText] = useState<string>('');
  const [isParsingReport, setIsParsingReport] = useState<boolean>(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isExpanded) {
      scrollToBottom();
    }
  }, [messages, isExpanded, isLoading]);

  // Suggested Prompts based on psychological states
  const getPromptSuggestions = () => {
    if (attachedReport) {
      return [
        `📋 Explain my ${attachedReport.report_ref} assessment results`,
        `🛑 Provide a de-escalation plan for my ${attachedReport.risk_level} Risk score`,
        `🧠 Why is my ${attachedReport.predicted_label} marked at this level?`,
        `🫁 Give me a 3-minute nervous system reset for this report`,
      ];
    }
    if (currentAnalysis?.predicted_label === 'Anxious/Stress' || currentAnalysis?.psychological_states?.anxiety === 'High') {
      return [
        '🫁 Guide me through 4-7-8 box breathing',
        '🛑 My chest feels tight, how do I stop panic?',
        '🧠 Help me challenge catastrophic thoughts',
        '📊 Explain my Anxiety score clinically',
      ];
    }
    if (currentAnalysis?.predicted_label === 'Depressed/Sad' || currentAnalysis?.psychological_states?.depression === 'High') {
      return [
        '🌱 What is a micro-step for Behavioral Activation?',
        '🌧️ I feel overwhelmed and empty today',
        '📝 Help me write a 3-point gratitude anchor',
        '📊 Explain my Depression risk assessment',
      ];
    }
    if (currentAnalysis?.keyword_flags?.has_burnout_term || currentAnalysis?.psychological_states?.stress === 'High') {
      return [
        '⚡ Give me a 3-minute somatic burnout reset',
        '🛡️ How to set cognitive boundaries with work',
        '🛌 Evidence-based recovery protocol for exhaustion',
        '📊 Breakdown my Stress indicators',
      ];
    }
    return [
      '📑 Paste a MindPulse PDF Report',
      '🫁 3-minute nervous system down-regulation exercise',
      '🧠 How does MindPulse calculate risk signals?',
      '💡 Simple CBT strategy for rumination',
    ];
  };

  // Handle parsing and attaching a report
  const handleApplyReport = (report: ParsedReport, autoConsult: boolean = true) => {
    setAttachedReport(report);
    setShowAttachModal(false);
    setPastedReportText('');
    setParseError(null);

    const confirmationMsg: ChatMessage = {
      id: `rep-${Date.now()}`,
      sender: 'assistant',
      text: `📑 **MindPulse PDF Report Attached: ${report.report_ref}**

• **Analyzed User Input**: *"${report.text}"*
• **Primary Classification**: **${report.predicted_label}** (${Math.round(report.sentiment_score * 100)}% Confidence)
• **Risk Evaluation**: **${report.risk_level.toUpperCase()} RISK** ${report.flagged ? '• ⚠️ Flagged for Clinical Review' : ''}
• **Psychological Dimensions**: 
  - 😰 Anxiety: **${report.psychological_states.anxiety}**
  - 😓 Stress: **${report.psychological_states.stress}**
  - 😔 Depression: **${report.psychological_states.depression}**
  - 😤 Anger: **${report.psychological_states.anger}**
  - 😊 Happiness: **${report.psychological_states.happiness}**

The AI companion is now calibrated to this diagnostic report. Ask me any questions, or click below for an immediate consultation.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, confirmationMsg]);

    if (autoConsult) {
      setTimeout(() => {
        handleSendMessage(
          `Review my attached MindPulse report (${report.report_ref}). Explain my ${report.predicted_label} classification, outline what the ${report.risk_level} Risk level means, and provide 2-3 evidence-based CBT exercises.`
        );
      }, 400);
    }
  };

  const handleParsePastedText = async () => {
    if (!pastedReportText.trim()) {
      setParseError('Please paste report text or JSON to proceed.');
      return;
    }
    setIsParsingReport(true);
    setParseError(null);
    try {
      const parsed = await parsePdfReport(pastedReportText);
      handleApplyReport(parsed, true);
    } catch (err: any) {
      setParseError(err.message || 'Failed to parse report text. Please verify the content format.');
    } finally {
      setIsParsingReport(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!file) return;
    setIsParsingReport(true);
    setParseError(null);
    try {
      const parsed = await parsePdfReport(file);
      handleApplyReport(parsed, true);
    } catch (err: any) {
      setParseError(err.message || 'Failed to extract text from PDF file. Please ensure it is a valid PDF report.');
    } finally {
      setIsParsingReport(false);
    }
  };

  const handleImportCurrentDashboard = () => {
    if (!currentAnalysis) return;
    const rep: ParsedReport = {
      report_ref: 'MP-CURRENT',
      text: currentAnalysis.text,
      sentiment: currentAnalysis.sentiment,
      sentiment_score: currentAnalysis.sentiment_score,
      predicted_label: currentAnalysis.predicted_label,
      risk_level: currentAnalysis.risk_level,
      flagged: currentAnalysis.flagged,
      is_sarcastic: currentAnalysis.is_sarcastic,
      psychological_states: currentAnalysis.psychological_states,
    };
    handleApplyReport(rep, true);
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || isLoading) return;

    // Special trigger for prompt chip: open paste modal
    if (text === '📑 Paste a MindPulse PDF Report') {
      setShowAttachModal(true);
      return;
    }

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setIsLoading(true);

    try {
      const history = messages.slice(-6).map((m) => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        content: m.text,
      }));

      const activeCtx = attachedReport || currentAnalysis;
      const reportContext = activeCtx
        ? {
          text: activeCtx.text,
          sentiment: activeCtx.sentiment,
          predicted_label: activeCtx.predicted_label,
          confidence: Math.round(activeCtx.sentiment_score * 100),
          risk_level: activeCtx.risk_level,
          flagged: activeCtx.flagged,
          psychological_states: activeCtx.psychological_states,
          report_ref: (activeCtx as any).report_ref || undefined,
        }
        : undefined;

      const res = await sendChatMessage(text, reportContext, history);

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: 'assistant',
        text: res.response,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        safetyAlert: res.safety_alert,
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        sender: 'assistant',
        text: `⚠️ I had trouble connecting to the companion service. 

**Quick Somatic Reset**: While I reconnect, gently take a slow 4-second breath in through your nose, hold for 4 seconds, and release for 6 seconds through your mouth. Your nervous system is safe.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const clearChat = () => {
    setMessages([INITIAL_GREETING]);
  };

  // Helper to format simple markdown-like syntax
  const renderFormattedText = (raw: string) => {
    const lines = raw.split('\n');
    return lines.map((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) {
        return <div key={idx} className="h-2" />;
      }

      // Headers ###
      if (trimmed.startsWith('### ')) {
        return (
          <h4 key={idx} className="text-sm font-bold text-cyan-300 mt-2.5 mb-1 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            {trimmed.replace('### ', '')}
          </h4>
        );
      }
      if (trimmed.startsWith('## ')) {
        return (
          <h3 key={idx} className="text-sm font-bold text-indigo-300 mt-3 mb-1.5 border-b border-indigo-500/20 pb-1">
            {trimmed.replace('## ', '')}
          </h3>
        );
      }

      // Bullet points
      if (trimmed.startsWith('- ') || trimmed.startsWith('• ') || trimmed.startsWith('* ')) {
        const content = trimmed.substring(2);
        return (
          <div key={idx} className="flex items-start gap-2 my-1 pl-1 text-slate-200 text-xs sm:text-sm">
            <span className="text-cyan-400 mt-1 text-xs">•</span>
            <span>{parseInlineFormatting(content)}</span>
          </div>
        );
      }

      // Numbered lists 1. 2.
      const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
      if (numMatch) {
        return (
          <div key={idx} className="flex items-start gap-2 my-1 pl-1 text-slate-200 text-xs sm:text-sm">
            <span className="font-semibold text-cyan-400 text-xs mt-0.5">{numMatch[1]}.</span>
            <span>{parseInlineFormatting(numMatch[2])}</span>
          </div>
        );
      }

      // Normal paragraph
      return (
        <p key={idx} className="text-slate-200 text-xs sm:text-sm my-1 leading-relaxed">
          {parseInlineFormatting(trimmed)}
        </p>
      );
    });
  };

  const parseInlineFormatting = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={i} className="font-semibold text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });
  };

  return (
    <div
      id={id}
      className={`flex flex-col bg-slate-900 border border-cyan-500/30 shadow-2xl backdrop-blur-xl transition-all duration-300 overflow-hidden ${isFloating
          ? `fixed z-50 w-full sm:w-[460px] sm:right-6 sm:bottom-6 sm:rounded-2xl ring-1 ring-cyan-500/30 ${isExpanded
            ? 'inset-0 h-[100dvh] rounded-none sm:inset-auto sm:h-[580px] sm:max-h-[85vh]'
            : 'inset-x-0 bottom-0 h-auto rounded-t-2xl sm:inset-x-auto'
          }`
          : 'w-full shadow-lg rounded-2xl'
        } ${className || ''}`}
    >
      {/* ── Top Header Bar ────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 bg-gradient-to-r from-slate-900 via-indigo-950/70 to-slate-900 border-b border-slate-800 shrink-0">
        <div className="flex items-center space-x-2.5 min-w-0">
          <div className="relative shrink-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-600 to-indigo-600 flex items-center justify-center shadow-md shadow-cyan-500/20">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-slate-900 rounded-full animate-pulse" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-sm text-white tracking-tight truncate">MindPulse Coping AI</span>
              {currentAnalysis && (
                <span className="px-1.5 py-0.5 text-[9px] font-mono uppercase font-semibold rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shrink-0">
                  Synced
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 truncate">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
              <span className="truncate">Clinical Emotional Companion</span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-1.5 shrink-0">
          {/* Attach / Paste PDF Report Button */}
          <button
            onClick={() => setShowAttachModal(true)}
            title="Paste or Attach MindPulse PDF Report"
            aria-label="Paste or attach MindPulse PDF report"
            className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 sm:py-1 text-xs font-semibold rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/40 transition-all shadow-sm active:scale-95"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{attachedReport ? 'Report Attached' : 'Paste Report'}</span>
          </button>
          <button
            onClick={clearChat}
            title="Reset conversation"
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            title={isExpanded ? 'Minimize Chat' : 'Expand Chat'}
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
          >
            {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          {isFloating && onClose && (
            <button
              onClick={onClose}
              title="Close Chat"
              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* ── Collapsible Body ─────────────────────────────────────────── */}
      {isExpanded && (
        <>
          {/* Active Attached Report Context Bar */}
          {attachedReport ? (
            <div className="px-4 py-2 bg-cyan-950/40 border-b border-cyan-500/30 flex items-center justify-between text-xs text-cyan-200 shrink-0">
              <div className="flex items-center space-x-2 truncate">
                <FileText className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="truncate">
                  PDF Attached: <strong>{attachedReport.report_ref}</strong> ({attachedReport.predicted_label} •{' '}
                  <span className={attachedReport.risk_level === 'High' ? 'text-rose-400 font-bold' : 'text-cyan-300 font-semibold'}>
                    {attachedReport.risk_level} Risk
                  </span>
                  )
                </span>
              </div>
              <div className="flex items-center space-x-1.5 shrink-0">
                <button
                  onClick={() => setShowAttachModal(true)}
                  className="px-2 py-0.5 text-[10px] uppercase font-mono rounded bg-cyan-900/50 hover:bg-cyan-900 text-cyan-300 border border-cyan-700/50 transition-colors"
                >
                  Change
                </button>
                <button
                  onClick={() => setAttachedReport(null)}
                  title="Detach PDF report context"
                  className="p-1 hover:text-rose-400 text-slate-400 transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ) : currentAnalysis ? (
            <div className="px-4 py-2 bg-indigo-950/30 border-b border-indigo-900/30 flex items-center justify-between text-xs text-indigo-300 shrink-0">
              <div className="flex items-center space-x-2 truncate">
                <Activity className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="truncate">
                  Live Dashboard: <strong>{currentAnalysis.predicted_label}</strong> (
                  <span className={currentAnalysis.risk_level === 'High' ? 'text-rose-400 font-semibold' : 'text-slate-300'}>
                    Risk: {currentAnalysis.risk_level}
                  </span>
                  )
                </span>
              </div>
              <button
                onClick={() => setShowAttachModal(true)}
                className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-indigo-900/40 hover:bg-indigo-900/70 text-indigo-200 border border-indigo-700/40 shrink-0 transition-colors"
              >
                + Paste External PDF
              </button>
            </div>
          ) : (
            <div className="px-4 py-1.5 bg-slate-950/40 border-b border-slate-800 flex items-center justify-between text-[11px] text-slate-400 shrink-0">
              <span>Have a downloaded MindPulse PDF report?</span>
              <button
                onClick={() => setShowAttachModal(true)}
                className="text-cyan-400 hover:text-cyan-300 hover:underline flex items-center gap-1 font-medium"
              >
                <ClipboardPaste className="w-3 h-3" /> Paste / Upload PDF
              </button>
            </div>
          )}

          {/* ── Messages Scroll Area ───────────────────────────────────── */}
          <div className="flex-1 min-h-0 p-4 overflow-y-auto space-y-4 text-sm font-sans scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1.5`}
                >
                  <div
                    className={`flex items-start gap-2.5 max-w-[90%] sm:max-w-[85%] ${isUser ? 'flex-row-reverse' : 'flex-row'
                      }`}
                  >
                    {/* Avatar */}
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${isUser
                          ? 'bg-gradient-to-tr from-cyan-600 to-cyan-500 text-white'
                          : 'bg-slate-800 border border-cyan-500/30 text-cyan-400'
                        }`}
                    >
                      {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                    </div>

                    {/* Bubble */}
                    <div
                      className={`p-3.5 rounded-2xl ${isUser
                          ? 'bg-cyan-600 text-white rounded-tr-none shadow-md shadow-cyan-600/10'
                          : 'bg-slate-800/90 border border-slate-700/60 text-slate-100 rounded-tl-none shadow-sm'
                        }`}
                    >
                      {/* Safety Crisis Alert Header inside bot message */}
                      {!isUser && msg.safetyAlert && (
                        <div className="mb-3 p-2.5 rounded-xl bg-rose-950/50 border border-rose-500/40 flex items-start gap-2.5 text-xs text-rose-200">
                          <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-semibold text-rose-300">Urgent Support Notice:</span>
                            <p className="mt-0.5 text-rose-200/90 leading-snug">
                              If you feel unable to cope or are experiencing thoughts of self-harm, confidential help is available 24/7:
                            </p>
                            <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] font-mono">
                              <span className="bg-rose-900/60 px-2 py-0.5 rounded border border-rose-700/50">US: 988</span>
                              <span className="bg-rose-900/60 px-2 py-0.5 rounded border border-rose-700/50">UK: 111</span>
                              <span className="bg-rose-900/60 px-2 py-0.5 rounded border border-rose-700/50">PK: 0311-7786264</span>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Message Content */}
                      <div className="space-y-1">
                        {isUser ? <p className="leading-relaxed">{msg.text}</p> : renderFormattedText(msg.text)}
                      </div>

                      {/* Timestamp */}
                      <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400/70">
                        <span>{msg.timestamp}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Typing Loader Indicator */}
            {isLoading && (
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-slate-800 border border-cyan-500/30 text-cyan-400 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 animate-spin text-cyan-400" />
                </div>
                <div className="p-3 bg-slate-800/80 border border-slate-700/60 rounded-2xl rounded-tl-none flex items-center space-x-2 text-xs text-slate-300">
                  <span className="text-cyan-400">Thinking and formulating guidance</span>
                  <div className="flex space-x-1">
                    <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce" />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* ── Suggested Prompt Chips ─────────────────────────────────── */}
          <div className="px-4 py-2 border-t border-slate-800/80 bg-slate-950/40">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {getPromptSuggestions().map((suggestion, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(suggestion)}
                  disabled={isLoading}
                  className="px-2.5 py-1 text-xs rounded-full bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/60 hover:border-cyan-500/40 text-slate-300 hover:text-white whitespace-nowrap transition-all flex items-center gap-1 shadow-sm disabled:opacity-50"
                >
                  <span>{suggestion}</span>
                </button>
              ))}
            </div>
          </div>

          {/* ── Input Box Form ─────────────────────────────────────────── */}
          <div className="p-3 bg-slate-900 border-t border-slate-800">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder={
                  attachedReport
                    ? `Ask about report ${attachedReport.report_ref} (${attachedReport.predicted_label})...`
                    : 'Ask for coping advice, exercises, or diagnostic insights...'
                }
                disabled={isLoading}
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700/80 focus:border-cyan-500 focus:outline-none text-white text-xs sm:text-sm placeholder:text-slate-500 shadow-inner"
              />
              <button
                type="submit"
                disabled={!inputMessage.trim() || isLoading}
                className="p-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white shadow-lg shadow-cyan-600/20 disabled:opacity-40 disabled:pointer-events-none transition-all flex items-center justify-center shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
            <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500">
              <span>Psychoeducational support grounded in clinical manuals • Not a medical diagnosis</span>
              <button
                onClick={() => setShowAttachModal(true)}
                className="text-cyan-400 hover:underline flex items-center gap-1"
              >
                <FileText className="w-3 h-3" />
                {attachedReport ? 'Attached' : 'Paste PDF'}
              </button>
            </div>
          </div>
        </>
      )}

      {/* ── PASTE / ATTACH PDF REPORT MODAL DIALOG (CENTERED FIXED MODAL) ──── */}
      {showAttachModal && (
        <div className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-cyan-500/30 rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shadow-sm">
                  <ClipboardPaste className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-white">Attach MindPulse PDF Report</h4>
                  <p className="text-xs text-slate-400">
                    Sync assessment results so the AI can calibrate tailored clinical coping protocols
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowAttachModal(false);
                  setParseError(null);
                }}
                className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 border-b border-slate-800 pb-2.5">
              <button
                onClick={() => setAttachTab('paste')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${attachTab === 'paste'
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'bg-slate-800/80 text-slate-400 hover:text-white'
                  }`}
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span>Paste Text / JSON</span>
              </button>
              <button
                onClick={() => setAttachTab('upload')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${attachTab === 'upload'
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'bg-slate-800/80 text-slate-400 hover:text-white'
                  }`}
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Upload PDF File</span>
              </button>
              {currentAnalysis && (
                <button
                  onClick={() => setAttachTab('current')}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${attachTab === 'current'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-800/80 text-slate-400 hover:text-white'
                    }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>Active Dashboard</span>
                </button>
              )}
            </div>

            {/* Tab 1: Paste Text */}
            {attachTab === 'paste' && (
              <div className="flex-1 flex flex-col space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Paste report text from MindPulse PDF:</span>
                  <button
                    type="button"
                    onClick={() => setPastedReportText(SAMPLE_MINDPULSE_REPORT)}
                    className="text-cyan-400 hover:text-cyan-300 hover:underline text-xs font-mono font-medium"
                  >
                    + Insert Sample Report
                  </button>
                </div>
                <textarea
                  value={pastedReportText}
                  onChange={(e) => setPastedReportText(e.target.value)}
                  rows={8}
                  placeholder="Paste text copied from your MindPulse PDF report here, or paste raw analysis JSON..."
                  className="w-full p-3.5 rounded-xl bg-slate-950/80 border border-slate-700 text-slate-200 text-xs font-mono resize-none focus:outline-none focus:border-cyan-500 placeholder:text-slate-600"
                />
                {parseError && (
                  <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-300 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                    <span>{parseError}</span>
                  </div>
                )}
                <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-800">
                  <button
                    onClick={() => setShowAttachModal(false)}
                    className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleParsePastedText}
                    disabled={!pastedReportText.trim() || isParsingReport}
                    className="px-5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white shadow-md disabled:opacity-50 transition-all flex items-center gap-2 active:scale-95"
                  >
                    {isParsingReport ? (
                      <>
                        <Bot className="w-4 h-4 animate-spin" />
                        <span>Parsing Report...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Parse & Calibrate Bot</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Tab 2: Upload PDF File */}
            {attachTab === 'upload' && (
              <div className="flex-1 flex flex-col justify-center items-center space-y-4 p-8 border-2 border-dashed rounded-2xl border-slate-700 hover:border-cyan-500/50 bg-slate-950/40 transition-colors">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileUpload(f);
                  }}
                />
                <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shadow-inner">
                  <FileUp className="w-7 h-7" />
                </div>
                <div className="text-center space-y-1">
                  <p className="text-sm font-semibold text-white">Select MindPulse PDF Report</p>
                  <p className="text-xs text-slate-400">
                    Upload the generated <code className="text-cyan-300 font-mono">MindPulse_Analysis_Report.pdf</code>
                  </p>
                </div>
                {parseError && (
                  <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-300 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                    <span>{parseError}</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isParsingReport}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-md transition-all flex items-center gap-2 disabled:opacity-50 active:scale-95"
                >
                  {isParsingReport ? (
                    <>
                      <Bot className="w-4 h-4 animate-spin" />
                      <span>Extracting PDF Data...</span>
                    </>
                  ) : (
                    <>
                      <UploadCloud className="w-4 h-4" />
                      <span>Browse PDF File</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Tab 3: Current Session */}
            {attachTab === 'current' && currentAnalysis && (
              <div className="flex-1 flex flex-col justify-between p-4 bg-slate-950/60 rounded-xl border border-slate-800 space-y-4">
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-indigo-300">Active Live Assessment:</span>
                  <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 font-mono space-y-1.5">
                    <p><strong>Analyzed Text:</strong> "{currentAnalysis.text}"</p>
                    <p><strong>Primary State:</strong> {currentAnalysis.predicted_label}</p>
                    <p><strong>Sentiment:</strong> {currentAnalysis.sentiment} ({Math.round(currentAnalysis.sentiment_score * 100)}%)</p>
                    <p><strong>Risk Level:</strong> {currentAnalysis.risk_level}</p>
                  </div>
                </div>
                <button
                  onClick={handleImportCurrentDashboard}
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-all flex items-center justify-center gap-2 shadow-md active:scale-95"
                >
                  <Check className="w-4 h-4" />
                  <span>Sync This Assessment Report</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
