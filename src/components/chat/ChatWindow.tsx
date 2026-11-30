import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Bot, User, BarChart2, Loader2, HeartHandshake } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface ScreeningChatTurn {
  id: string;
  role: 'user' | 'bot';
  text: string;
  timestamp: string;
  crisis?: boolean;
}

interface ChatWindowProps {
  messages: ScreeningChatTurn[];
  sending: boolean;
  ending: boolean;
  userMessageCount: number;
  onSendMessage: (text: string) => Promise<void>;
  onEndAndAnalyze: () => Promise<void>;
}

const STARTER_PROMPTS = [
  { label: 'Feeling stressed', text: "I've been really stressed lately and can't switch off." },
  { label: 'Low energy', text: "I haven't been feeling like myself — energy is low." },
  { label: 'Roman Urdu', text: 'Mujhe bohot tension ho rahi hai, dil heavy feel hota hai.' },
  { label: 'Sleep issues', text: "My sleep has been messy and my mind won't quiet down." },
];

export const ChatWindow: React.FC<ChatWindowProps> = ({
  messages,
  sending,
  ending,
  userMessageCount,
  onSendMessage,
  onEndAndAnalyze,
}) => {
  const [draft, setDraft] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const sendingLock = useRef(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending || ending || sendingLock.current) return;
    sendingLock.current = true;
    setDraft('');
    try {
      await onSendMessage(trimmed);
    } finally {
      sendingLock.current = false;
    }
  };

  const handleStarter = async (text: string) => {
    if (sending || ending || sendingLock.current || userMessageCount > 0) return;
    sendingLock.current = true;
    setDraft('');
    try {
      await onSendMessage(text);
    } finally {
      sendingLock.current = false;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  const showStarters = userMessageCount === 0 && !sending;

  return (
    <div className="bg-card border border-border rounded-2xl shadow-sm flex flex-col h-[calc(100dvh-5.25rem)] min-h-[420px] sm:h-[70vh] sm:min-h-[520px] overflow-hidden">
      {/* Session header */}
      <div className="relative px-3 sm:px-5 py-3 sm:py-4 border-b border-border overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-90"
          style={{
            background:
              'radial-gradient(ellipse 80% 120% at 0% 50%, color-mix(in oklab, hsl(var(--brand)) 14%, transparent), transparent 55%), radial-gradient(ellipse 60% 100% at 100% 0%, color-mix(in oklab, hsl(var(--brand)) 8%, transparent), transparent 50%)',
          }}
        />
        <div className="relative flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-brand/15 text-brand border border-brand/20 flex items-center justify-center shrink-0">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-bold text-foreground whitespace-nowrap"><span className="sm:hidden">Your Session</span><span className="hidden sm:inline">Wellbeing Counseling Session</span></span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 border border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Listening
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                {userMessageCount === 0
                  ? 'English یا Roman Urdu — share what feels heaviest'
                  : `Holding space for you · ${userMessageCount} ${userMessageCount === 1 ? 'share' : 'shares'} so far`}
              </p>
            </div>
          </div>

          <Button
            onClick={() => void onEndAndAnalyze()}
            disabled={ending || sending || userMessageCount === 0}
            variant="glow"
            className="h-9 px-3 sm:px-4 text-xs font-semibold gap-1.5 shrink-0 whitespace-nowrap"
          >
            {ending ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span className="sm:hidden">Analyzing…</span><span className="hidden sm:inline">Generating Report...</span>
              </>
            ) : (
              <>
                <BarChart2 className="w-3.5 h-3.5" />
                <span>End &amp; Analyze</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Messages */}
      <div
        className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4 relative"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 50% 0%, color-mix(in oklab, hsl(var(--brand)) 6%, transparent), transparent 60%), hsl(var(--background))',
        }}
      >
        <AnimatePresence initial={false}>
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
                className={`flex items-end gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="w-8 h-8 rounded-xl bg-brand/10 border border-brand/25 text-brand flex items-center justify-center shrink-0 shadow-sm">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-brand text-primary-foreground rounded-br-md shadow-sm'
                      : msg.crisis
                        ? 'bg-destructive/10 border border-destructive/30 text-foreground rounded-bl-md'
                        : 'bg-card/90 border border-border text-foreground rounded-bl-md shadow-sm backdrop-blur-sm'
                  }`}
                >
                  <div>{msg.text}</div>
                  <div
                    className={`text-[10px] mt-1.5 font-mono ${
                      isUser ? 'text-primary-foreground/75 text-right' : 'text-muted-foreground'
                    }`}
                  >
                    {msg.timestamp}
                  </div>
                </div>

                {isUser && (
                  <div className="w-8 h-8 rounded-xl bg-secondary border border-border text-foreground flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>

        {showStarters && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.3 }}
            className="pt-1"
          >
            <p className="text-[11px] font-medium text-muted-foreground mb-2">
              Not sure where to start? Try one:
            </p>
            <div className="flex flex-wrap gap-2">
              {STARTER_PROMPTS.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => void handleStarter(s.text)}
                  disabled={sending || ending}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium border border-border bg-card/80 text-foreground hover:border-brand/40 hover:bg-brand/5 transition-colors"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {sending && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-end gap-2.5 justify-start"
          >
            <div className="w-8 h-8 rounded-xl bg-brand/10 border border-brand/25 text-brand flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-card border border-border rounded-2xl rounded-bl-md px-4 py-3 flex items-center gap-3 shadow-sm">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-brand/60 animate-bounce [animation-delay:0ms]" />
                <span className="w-2 h-2 rounded-full bg-brand/60 animate-bounce [animation-delay:150ms]" />
                <span className="w-2 h-2 rounded-full bg-brand/60 animate-bounce [animation-delay:300ms]" />
              </div>
              <span className="text-[11px] text-muted-foreground font-medium">Listening…</span>
            </div>
          </motion.div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="p-3 sm:p-4 border-t border-border bg-card/95 backdrop-blur-sm flex items-end gap-2 sm:gap-3"
      >
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={sending || ending}
          placeholder="Type freely in English or Roman Urdu… (Enter to send)"
          rows={2}
          className="flex-1 bg-background border border-border rounded-xl px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand resize-none"
        />
        <Button
          type="submit"
          disabled={!draft.trim() || sending || ending}
          variant="glow"
          className="h-11 px-4 rounded-xl shrink-0"
          aria-label="Send message"
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </Button>
      </form>
    </div>
  );
};
