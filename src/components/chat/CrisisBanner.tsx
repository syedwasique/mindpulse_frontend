import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, PhoneCall } from 'lucide-react';

export const CrisisBanner: React.FC = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      role="alert"
      className="bg-destructive/10 border border-destructive/35 rounded-2xl p-4 shadow-sm space-y-2.5"
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-destructive text-destructive-foreground flex items-center justify-center shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-bold text-foreground">Immediate Support Resources Available</h3>
          <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">
            What you&apos;re feeling matters, and you don&apos;t have to carry this alone. Please consider reaching out to a trained crisis counselor or someone you trust right now.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
        <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 py-2 text-xs">
          <PhoneCall className="w-3.5 h-3.5 text-destructive shrink-0" />
          <div>
            <div className="font-bold text-foreground">Pakistan (Umang)</div>
            <div className="font-mono text-muted-foreground">0311-7786264</div>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 py-2 text-xs">
          <PhoneCall className="w-3.5 h-3.5 text-destructive shrink-0" />
          <div>
            <div className="font-bold text-foreground">USA Crisis Lifeline</div>
            <div className="font-mono text-muted-foreground">Call or Text 988</div>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 py-2 text-xs">
          <PhoneCall className="w-3.5 h-3.5 text-destructive shrink-0" />
          <div>
            <div className="font-bold text-foreground">UK (Samaritans)</div>
            <div className="font-mono text-muted-foreground">116 123</div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

