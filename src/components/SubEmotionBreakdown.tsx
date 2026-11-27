import { motion } from 'framer-motion';
import { Layers } from 'lucide-react';
import type { SubEmotions } from '../api/analyze';

/** Bar colour per primary category (matches the dashboard's emotion palette). */
const CATEGORY_BAR: Record<string, string> = {
  'Happy/Positive': 'bg-emerald-500',
  'Depressed/Sad': 'bg-blue-500',
  'Anxious/Stress': 'bg-amber-500',
  'Anger/Hostility': 'bg-red-500',
  'Neutral': 'bg-slate-400',
};

interface Props {
  subEmotions?: SubEmotions | null;
  title?: string;
}

/**
 * Tier-2 hierarchical sub-emotion breakdown: 5 granular sub-emotions under the
 * primary class, shown as animated progress bars. Renders nothing if the backend
 * did not send a breakdown (backward compatible).
 */
export default function SubEmotionBreakdown({ subEmotions, title = 'Granular Sub-Emotions' }: Props) {
  // Sort by value: JSON key order from the backend is not guaranteed (Flask sorts keys alphabetically).
  const entries = Object.entries(subEmotions?.breakdown ?? {}).sort((a, b) => b[1] - a[1]);
  if (!subEmotions || entries.length === 0) return null;

  const bar = CATEGORY_BAR[subEmotions.primary] ?? 'bg-brand';

  return (
    <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
          <Layers className="w-4 h-4 text-brand" />
          <span>{title}</span>
        </h4>
        <span className="text-[10px] font-mono text-muted-foreground">within {subEmotions.primary}</span>
      </div>

      {subEmotions.dominant && (
        <p className="text-xs text-foreground">
          Dominant: <strong className="text-brand">{subEmotions.dominant}</strong>{' '}
          <span className="font-mono text-muted-foreground">({subEmotions.dominant_score.toFixed(1)}%)</span>
        </p>
      )}

      <div className="space-y-3">
        {entries.map(([name, pct], i) => (
          <div key={name}>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className={i === 0 ? 'font-semibold text-foreground' : 'text-muted-foreground'}>{name}</span>
              <span className="font-mono font-bold text-foreground">{pct.toFixed(1)}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
                transition={{ duration: 0.9, delay: i * 0.08, ease: 'easeOut' }}
                className={`h-full rounded-full ${bar} ${i === 0 ? '' : 'opacity-60'}`}
              />
            </div>
          </div>
        ))}
      </div>

      <p className="text-[10px] text-muted-foreground leading-snug">
        Hierarchical Tier-2 analysis: how the primary emotion breaks down into 5 specific sub-emotions (sums to 100%).
      </p>
    </div>
  );
}
