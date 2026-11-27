import React from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, MessageCircleHeart, BrainCircuit, Clock, ArrowRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ConsentNoticeProps {
  onAccept: () => void;
  loading?: boolean;
  error?: string | null;
}

export const ConsentNotice: React.FC<ConsentNoticeProps> = ({ onAccept, loading = false, error = null }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="max-w-2xl mx-auto my-8 bg-card border border-border rounded-2xl shadow-sm overflow-hidden"
    >
      <div className="relative border-b border-border px-6 py-5 overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 90% 140% at 0% 50%, color-mix(in oklab, hsl(var(--brand)) 16%, transparent), transparent 55%)',
          }}
        />
        <div className="relative flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-brand/15 text-brand border border-brand/20 flex items-center justify-center shrink-0">
            <MessageCircleHeart className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">Wellbeing Counseling Check-In</h2>
            <p className="text-xs text-muted-foreground">
              A quiet space to talk in English or Roman Urdu — then receive a screening summary
            </p>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-4">
        <div className="grid gap-3">
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-background/80 border border-border">
            <BrainCircuit className="w-5 h-5 text-brand shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-foreground">AI Counselor Style, Not a Clinician</h3>
              <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">
                You&apos;ll talk with an AI that listens like a supportive counselor. It cannot diagnose, provide therapy, or give medication advice.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-background/80 border border-border">
            <ShieldCheck className="w-5 h-5 text-brand shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-foreground">Quiet Emotional Screening</h3>
              <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">
                Each message is gently analyzed in the background so MindPulse can build your screening summary when you choose &ldquo;End &amp; Analyze&rdquo;.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-background/80 border border-border">
            <Clock className="w-5 h-5 text-brand shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-foreground">Privacy &amp; 90-Day Retention</h3>
              <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">
                Sessions stay available for up to 90 days so you can revisit past check-ins, and you can delete any session anytime.
              </p>
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
          <strong>Important:</strong> MindPulse provides emotional screening support only and is not a substitute for professional mental health care. If you are in immediate danger, please contact local emergency services.
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-700 font-medium">
            {error}
          </div>
        )}

        <div className="pt-2 flex justify-end">
          <Button
            onClick={onAccept}
            disabled={loading}
            variant="glow"
            className="h-10 px-6 text-sm font-semibold gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Starting Session...</span>
              </>
            ) : (
              <>
                <span>I Understand — Begin Session</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </Button>
        </div>
      </div>
    </motion.div>
  );
};

