import React, { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  History,
  MessageCircleHeart,
  Trash2,
  X,
  FileBarChart2,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  startSession,
  sendMessage,
  endSession,
  getUserSessions,
  deleteSession,
  type ScreeningReportData,
  type UserSessionItem,
} from '../api/chat';
import { ConsentNotice } from '../components/chat/ConsentNotice';
import { CrisisBanner } from '../components/chat/CrisisBanner';
import { ChatWindow, type ScreeningChatTurn } from '../components/chat/ChatWindow';
import { ScreeningReport } from '../components/chat/ScreeningReport';

type Stage = 'consent' | 'chat' | 'report';

export const ChatScreeningPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const uid = currentUser?.uid || 'guest';

  const [stage, setStage] = useState<Stage>('consent');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ScreeningChatTurn[]>([]);
  const [crisisTriggered, setCrisisTriggered] = useState(false);

  const [starting, setStarting] = useState(false);
  const [sending, setSending] = useState(false);
  const [ending, setEnding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [report, setReport] = useState<ScreeningReportData | null>(null);

  // Past Sessions modal state
  const [showSessionsModal, setShowSessionsModal] = useState(false);
  const [pastSessions, setPastSessions] = useState<UserSessionItem[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);

  const loadPastSessions = useCallback(async () => {
    setLoadingSessions(true);
    try {
      const res = await getUserSessions(uid);
      setPastSessions(res.sessions || []);
    } catch {
      setPastSessions([]);
    } finally {
      setLoadingSessions(false);
    }
  }, [uid]);

  useEffect(() => {
    void loadPastSessions();
  }, [loadPastSessions]);

  // Opened from the dashboard's history ("View report"): show that session's report.
  const location = useLocation();
  const openSessionId = (location.state as { openSessionId?: string } | null)?.openSessionId;
  useEffect(() => {
    if (!openSessionId || loadingSessions) return;
    const target = pastSessions.find((s) => s.session_id === openSessionId);
    if (target?.report_json) {
      setReport(target.report_json);
      setStage('report');
    }
    navigate(location.pathname, { replace: true, state: null });
  }, [openSessionId, loadingSessions, pastSessions, navigate, location.pathname]);

  const formatTime = () =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const handleStartSession = async () => {
    setStarting(true);
    setError(null);
    try {
      const data = await startSession(uid);
      setSessionId(data.session_id);
      setMessages([
        {
          id: 'greeting-0',
          role: 'bot',
          text: data.greeting,
          timestamp: formatTime(),
        },
      ]);
      setCrisisTriggered(false);
      setReport(null);
      setStage('chat');
    } catch (err: any) {
      setError(err.message || 'Unable to start screening session.');
    } finally {
      setStarting(false);
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!sessionId) return;
    setError(null);

    const userTurn: ScreeningChatTurn = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
      timestamp: formatTime(),
    };
    setMessages((prev) => [...prev, userTurn]);
    setSending(true);

    try {
      const res = await sendMessage(sessionId, text);
      if (res.crisis) {
        setCrisisTriggered(true);
      }
      const botTurn: ScreeningChatTurn = {
        id: `bot-${Date.now()}-${res.message_index}`,
        role: 'bot',
        text: res.reply,
        timestamp: formatTime(),
        crisis: res.crisis,
      };
      setMessages((prev) => [...prev, botTurn]);
    } catch (err: any) {
      setError(err.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleEndAndAnalyze = async () => {
    if (!sessionId) return;
    setEnding(true);
    setError(null);
    try {
      const rep = await endSession(sessionId);
      setReport(rep);
      setStage('report');
      void loadPastSessions();
    } catch (err: any) {
      setError(err.message || 'Failed to generate screening report.');
    } finally {
      setEnding(false);
    }
  };

  const handleResetToConsent = () => {
    setSessionId(null);
    setMessages([]);
    setReport(null);
    setCrisisTriggered(false);
    setError(null);
    setStage('consent');
  };

  const handleDeletePastSession = async (targetSessionId: string) => {
    try {
      await deleteSession(targetSessionId, uid);
      setPastSessions((prev) => prev.filter((s) => s.session_id !== targetSessionId));
      if (report?.session_id === targetSessionId) {
        handleResetToConsent();
      }
    } catch (err: any) {
      alert(err.message || 'Could not delete session');
    }
  };

  const userMessageCount = messages.filter((m) => m.role === 'user').length;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      {/* Top Bar */}
      <header className="h-14 bg-card border-b border-border px-3 sm:px-4 flex items-center justify-between gap-2 sticky top-0 z-30 backdrop-blur-md">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            onClick={() => navigate('/dashboard')}
            className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
            title="Back to Dashboard"
            aria-label="Back to Dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="h-4 w-px bg-border hidden sm:block" />
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 flex-shrink-0 rounded-lg bg-brand/15 text-brand flex items-center justify-center">
              <MessageCircleHeart className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="font-bold text-sm sm:text-base text-foreground block leading-tight truncate">
                <span className="sm:hidden">Wellbeing Check-In</span>
                <span className="hidden sm:inline">MindPulse Wellbeing Counseling</span>
              </span>
              <span className="text-[11px] text-muted-foreground hidden sm:block">
                Supportive listening · English &amp; Roman Urdu · Silent screening
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={() => {
            void loadPastSessions();
            setShowSessionsModal(true);
          }}
          className="flex-shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl bg-secondary hover:bg-secondary/80 border border-border text-xs font-semibold text-foreground flex items-center gap-1.5 transition-colors"
          aria-label="Past sessions"
        >
          <History className="w-3.5 h-3.5 text-brand" />
          <span className="sm:hidden">History ({pastSessions.length})</span>
          <span className="hidden sm:inline">Past Sessions ({pastSessions.length})</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-3 sm:p-6 space-y-4 sm:space-y-5">
        {error && stage !== 'consent' && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-300 text-red-700 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {stage === 'consent' && (
          <ConsentNotice onAccept={handleStartSession} loading={starting} error={error} />
        )}

        {stage === 'chat' && (
          <div className="space-y-4">
            {crisisTriggered && <CrisisBanner />}
            <ChatWindow
              messages={messages}
              sending={sending}
              ending={ending}
              userMessageCount={userMessageCount}
              onSendMessage={handleSendMessage}
              onEndAndAnalyze={handleEndAndAnalyze}
            />
          </div>
        )}

        {stage === 'report' && report && (
          <ScreeningReport
            report={report}
            onStartNew={handleResetToConsent}
            onBackToDashboard={() => navigate('/dashboard')}
          />
        )}
      </main>

      {/* Past Sessions Modal */}
      <AnimatePresence>
        {showSessionsModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-card border border-border rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileBarChart2 className="w-5 h-5 text-brand" />
                  <h3 className="font-bold text-base text-foreground">Past Screening Sessions</h3>
                </div>
                <button
                  onClick={() => setShowSessionsModal(false)}
                  className="p-1 rounded-lg hover:bg-secondary text-muted-foreground"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-3">
                {loadingSessions ? (
                  <p className="text-xs text-muted-foreground text-center py-8 font-mono">
                    Loading sessions...
                  </p>
                ) : pastSessions.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-8 font-mono">
                    No screening sessions recorded yet.
                  </p>
                ) : (
                  pastSessions.map((s) => {
                    const rep = s.report_json;
                    return (
                      <div
                        key={s.session_id}
                        className="p-4 rounded-xl bg-background border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-brand/50 transition-colors"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-brand">{s.session_id}</span>
                            {rep ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-secondary border border-border">
                                {rep.overall_state} • {rep.summary_label}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/10 text-amber-700 border border-amber-200">
                                In progress
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-muted-foreground font-mono">
                            Started: {new Date(s.started_at).toLocaleString()}
                          </p>
                        </div>

                        <div className="flex items-center justify-end gap-2 shrink-0">
                          {rep && (
                            <button
                              onClick={() => {
                                setReport(rep);
                                setStage('report');
                                setShowSessionsModal(false);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-brand/10 hover:bg-brand/20 text-brand text-xs font-semibold transition-colors"
                            >
                              View Report
                            </button>
                          )}
                          <button
                            onClick={() => void handleDeletePastSession(s.session_id)}
                            className="p-2 rounded-lg bg-red-500/10 text-red-600 hover:bg-red-500/20 transition-colors"
                            title="Delete Session"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

