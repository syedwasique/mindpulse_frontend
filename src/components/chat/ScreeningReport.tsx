import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import {
  Activity,
  AlertOctagon,
  ArrowLeft,
  Download,
  Flag,
  RefreshCw,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  Minus,
  Loader2,
  Layers,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { downloadScreeningPdf, type ScreeningReportData } from '../../api/chat';
import { CrisisBanner } from './CrisisBanner';

const SUB_BAR_COLORS: Record<string, string> = {
  'Happy/Positive': 'bg-emerald-500',
  'Depressed/Sad': 'bg-blue-500',
  'Anxious/Stress': 'bg-amber-500',
  'Anger/Hostility': 'bg-red-500',
  'Neutral': 'bg-slate-400',
};

interface ScreeningReportProps {
  report: ScreeningReportData;
  onStartNew: () => void;
  onBackToDashboard: () => void;
}

const STATE_STYLES: Record<string, { badge: string; ring: string; desc: string }> = {
  Critical: {
    badge: 'bg-red-600 text-white border-red-700',
    ring: 'border-red-400 bg-red-50/70',
    desc: 'Crisis or acute distress indicators were detected during this conversation. Immediate human support is strongly encouraged.',
  },
  'Elevated concern': {
    badge: 'bg-orange-500/15 text-orange-800 border-orange-300',
    ring: 'border-orange-300 bg-orange-50/50',
    desc: 'Sustained negative emotional load or elevated psychological markers appeared across your messages.',
  },
  'Needs monitoring': {
    badge: 'bg-amber-500/15 text-amber-800 border-amber-300',
    ring: 'border-amber-300 bg-amber-50/50',
    desc: 'Moderate negative signals or a worsening emotional shift emerged during the session.',
  },
  Stable: {
    badge: 'bg-emerald-500/15 text-emerald-800 border-emerald-300',
    ring: 'border-emerald-300 bg-emerald-50/40',
    desc: 'Overall emotional signals remained balanced or positive across the session.',
  },
};

const LEVEL_COLOR: Record<string, string> = {
  High: 'bg-red-500/10 text-red-700 border-red-200',
  Medium: 'bg-amber-500/10 text-amber-700 border-amber-200',
  Low: 'bg-emerald-500/10 text-emerald-700 border-emerald-200',
};

const EMOTION_COLORS: Record<string, string> = {
  'Happy/Positive': '#10b981',
  Neutral: '#64748b',
  'Anxious/Stress': '#f59e0b',
  'Depressed/Sad': '#3b82f6',
  'Anger/Hostility': '#ef4444',
};

export const ScreeningReport: React.FC<ScreeningReportProps> = ({
  report,
  onStartNew,
  onBackToDashboard,
}) => {
  const [chartView, setChartView] = useState<'radar' | 'bar'>('radar');
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const stateStyle = STATE_STYLES[report.overall_state] || STATE_STYLES.Stable;

  const emotionChartData = Object.entries(report.emotion_distribution || {}).map(([name, value]) => ({
    emotion: name.replace('/', ' / '),
    shortName: name.split('/')[0],
    value: Number(value.toFixed(1)),
    color: EMOTION_COLORS[name] || '#0ea5e9',
  }));

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      await downloadScreeningPdf(report.session_id);
    } catch (err: any) {
      alert(err.message || 'Could not download screening PDF');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const renderTrendIcon = () => {
    if (report.trend === 'improving') return <TrendingDown className="w-4 h-4 text-emerald-600" />;
    if (report.trend === 'worsening') return <TrendingUp className="w-4 h-4 text-red-600" />;
    return <Minus className="w-4 h-4 text-slate-500" />;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      {report.crisis_detected && <CrisisBanner />}

      {/* Top Verdict Card */}
      <div className={`bg-card border-2 rounded-2xl p-6 shadow-sm ${stateStyle.ring}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className={`px-3 py-1 rounded-full text-xs font-bold border ${stateStyle.badge}`}>
                Overall State: {report.overall_state}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-mono font-semibold bg-card border border-border text-foreground">
                {report.summary_label}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-card border border-border text-foreground">
                {renderTrendIcon()}
                <span className="capitalize">Trend: {report.trend}</span>
              </span>
            </div>
            <h2 className="text-xl font-bold text-foreground">Session Screening Summary</h2>
            <p className="text-sm text-muted-foreground max-w-2xl">{stateStyle.desc}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              variant="outline"
              className="h-9 px-3.5 text-xs font-semibold gap-1.5 bg-card"
            >
              {downloadingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>Export PDF</span>
            </Button>
            <Button onClick={onStartNew} variant="glow" className="h-9 px-4 text-xs font-semibold gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" />
              <span>New Screening</span>
            </Button>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-border/60 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <span className="text-muted-foreground block">Session ID</span>
            <span className="font-mono font-semibold text-foreground">{report.session_id}</span>
          </div>
          <div>
            <span className="text-muted-foreground block">Messages Analyzed</span>
            <span className="font-mono font-semibold text-foreground">{report.message_count} user turns</span>
          </div>
          <div>
            <span className="text-muted-foreground block">Negative Signal Share</span>
            <span className="font-mono font-semibold text-foreground">{report.negative_share}%</span>
          </div>
          <div>
            <span className="text-muted-foreground block">Trend Shift</span>
            <span className="font-mono font-semibold text-foreground">
              {report.trend_delta > 0 ? `+${report.trend_delta}%` : `${report.trend_delta}%`}
            </span>
          </div>
        </div>
      </div>

      {/* Clinical Dimension Scores */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            title: 'Depression & Low Mood',
            score: report.clinical_scores.depression,
            level: report.clinical_scores.depression_level,
          },
          {
            title: 'Anxiety & Panic',
            score: report.clinical_scores.anxiety,
            level: report.clinical_scores.anxiety_level,
          },
          {
            title: 'Stress & Burnout',
            score: report.clinical_scores.burnout,
            level: report.clinical_scores.burnout_level,
          },
        ].map((item) => (
          <div key={item.title} className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-foreground">{item.title}</span>
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border ${LEVEL_COLOR[item.level]}`}>
                {item.level}
              </span>
            </div>
            <div className="text-2xl font-extrabold font-mono text-foreground">{item.score}%</div>
            <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-brand rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, item.score))}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Emotion Breakdown */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Activity className="w-4 h-4 text-brand" />
                <span>Emotion Distribution (Weighted)</span>
              </h3>
              <p className="text-xs text-muted-foreground">Confidence and length-weighted across your messages</p>
            </div>
            <div className="flex items-center rounded-lg bg-secondary p-0.5 text-xs">
              <button
                onClick={() => setChartView('radar')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  chartView === 'radar' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
                }`}
              >
                Radar
              </button>
              <button
                onClick={() => setChartView('bar')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  chartView === 'bar' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
                }`}
              >
                Bar
              </button>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartView === 'radar' ? (
                <RadarChart data={emotionChartData}>
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey="shortName" tick={{ fontSize: 11, fill: '#475569' }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                  <Radar name="Share %" dataKey="value" stroke="#0284c7" fill="#0ea5e9" fillOpacity={0.35} />
                  <Tooltip formatter={(v: any) => `${v}%`} />
                </RadarChart>
              ) : (
                <BarChart data={emotionChartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="shortName" width={80} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: any) => `${v}%`} />
                  <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                    {emotionChartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Per-Message Emotional Trend */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-foreground">Per-Message Emotional Trajectory</h3>
            <p className="text-xs text-muted-foreground">Negative vs. positive emotional share per turn (%)</p>
          </div>

          <div className="h-64 w-full">
            {report.timeline && report.timeline.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={report.timeline} margin={{ top: 5, right: 16, left: -12, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="turn" tickFormatter={(t) => `T${t}`} tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: any) => `${v}%`} labelFormatter={(l) => `Turn ${l}`} />
                  <Line
                    type="monotone"
                    dataKey="negative_share"
                    name="Negative Share"
                    stroke="#ef4444"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="positive_share"
                    name="Positive Share"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground font-mono">
                Not enough turns to plot a trajectory.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Granular Sub-Emotion Profile (Tier-2) */}
      {report.sub_emotion_profile && report.sub_emotion_profile.profile.length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Layers className="w-4 h-4 text-brand" />
              <span>Granular Sub-Emotion Profile</span>
            </h3>
            <span className="text-[10px] font-mono text-muted-foreground">
              across {report.sub_emotion_profile.message_count} message
              {report.sub_emotion_profile.message_count === 1 ? '' : 's'}
            </span>
          </div>

          {report.sub_emotion_profile.dominant && (
            <p className="text-xs text-foreground">
              Most present sub-emotion: <strong className="text-brand">{report.sub_emotion_profile.dominant}</strong>
            </p>
          )}

          <div className="space-y-3">
            {report.sub_emotion_profile.profile.map((item, i) => (
              <div key={item.name}>
                <div className="flex items-center justify-between text-xs mb-1 gap-2">
                  <span className={i === 0 ? 'font-semibold text-foreground' : 'text-muted-foreground'}>
                    {item.name}{' '}
                    <span className="text-[10px] font-mono text-muted-foreground">· {item.category}</span>
                  </span>
                  <span className="font-mono font-bold text-foreground shrink-0">{item.share.toFixed(1)}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(0, Math.min(100, item.share))}%` }}
                    transition={{ duration: 0.9, delay: i * 0.06, ease: 'easeOut' }}
                    className={`h-full rounded-full ${SUB_BAR_COLORS[item.category] ?? 'bg-brand'} ${i === 0 ? '' : 'opacity-70'}`}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-muted-foreground leading-snug">
            Weighted share of each specific sub-emotion across the conversation (top 8 shown). Screening support only — not a diagnosis.
          </p>
        </div>
      )}

      {/* Flagged Messages */}
      <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Flag className="w-4 h-4 text-brand" />
            <span>Flagged Moments ({report.flagged_messages?.length || 0})</span>
          </h3>
        </div>

        {!report.flagged_messages || report.flagged_messages.length === 0 ? (
          <p className="text-xs text-muted-foreground py-2">
            No high-risk or strongly negative moments were flagged during this session.
          </p>
        ) : (
          <div className="space-y-2.5">
            {report.flagged_messages.map((fm, idx) => (
              <div
                key={idx}
                className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                  fm.crisis_flag ? 'bg-red-50 border-red-300' : 'bg-secondary/40 border-border'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {fm.crisis_flag && <AlertOctagon className="w-4 h-4 text-red-600" />}
                    <span className="font-mono font-bold text-foreground">Turn #{fm.msg_index}</span>
                    <span className="px-2 py-0.5 rounded bg-card border border-border font-mono text-[11px]">
                      {fm.top_emotion} ({fm.confidence}%)
                    </span>
                  </div>
                  <span className={fm.crisis_flag ? 'text-red-700 font-semibold' : 'text-muted-foreground'}>
                    {fm.reason}
                  </span>
                </div>
                <p className="text-foreground italic">&ldquo;{fm.text}&rdquo;</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Safety Disclaimer & Retention */}
      <div className="bg-secondary/40 border border-border rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-muted-foreground">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-brand shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="text-foreground font-medium">{report.disclaimer}</p>
            <p>{report.data_retention}</p>
          </div>
        </div>
        <Button onClick={onBackToDashboard} variant="outline" className="h-8 px-3 text-xs shrink-0 gap-1.5 bg-card">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Dashboard</span>
        </Button>
      </div>
    </motion.div>
  );
};

