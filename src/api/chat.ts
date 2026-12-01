import { API_BASE_URL as BASE_URL } from './config';
const FALLBACK = import.meta.env.DEV ? 'http://127.0.0.1:5000' : '';

function resolveUrls(path: string, method: string): string[] {
  const verb = method.toUpperCase();
  const isMutating = verb === 'POST' || verb === 'PUT' || verb === 'PATCH' || verb === 'DELETE';

  // Prefer relative path (Vite proxy) when no explicit base URL is set
  const primary = BASE_URL ? `${BASE_URL}${path}` : path;

  // Mutating requests must NOT retry on a second host — a successful POST
  // that the client misreads as failure would duplicate user+bot turns.
  if (isMutating || !FALLBACK) {
    return [primary];
  }

  if (BASE_URL) {
    return [`${BASE_URL}${path}`, `${FALLBACK}${path}`];
  }
  return [path, `${FALLBACK}${path}`];
}

async function chatFetch(path: string, options?: RequestInit): Promise<Response> {
  const method = options?.method || 'GET';
  const urls = resolveUrls(path, method);
  let lastError: Error | null = null;

  for (const url of urls) {
    try {
      const res = await fetch(url, options);
      // Treat 4xx JSON error responses as valid server responses
      if (res.ok || res.status < 500) {
        return res;
      }
      // For GETs: if 502/503 proxy body has no JSON error, try next URL
      if (urls.length > 1) {
        const clone = res.clone();
        try {
          const j = await clone.json();
          if (j && j.error) {
            return res;
          }
        } catch {
          // Proxy couldn't reach backend, try fallback
        }
        continue;
      }
      return res;
    } catch (err: any) {
      lastError = err;
    }
  }
  throw lastError || new Error('Failed to reach MindPulse backend');
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as any)?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export interface StartSessionResponse {
  session_id: string;
  greeting: string;
  notice: string;
}

export interface SendMessageResponse {
  reply: string;
  crisis: boolean;
  message_index: number;
}

export interface ClinicalScores {
  depression: number;
  anxiety: number;
  burnout: number;
  depression_level: 'Low' | 'Medium' | 'High';
  anxiety_level: 'Low' | 'Medium' | 'High';
  burnout_level: 'Low' | 'Medium' | 'High';
}

export interface FlaggedMessage {
  msg_index: number;
  text: string;
  top_emotion: string;
  confidence: number;
  crisis_flag: boolean;
  is_sarcastic: boolean;
  reason: string;
}

export interface TimelinePoint {
  turn: number;
  msg_index: number;
  negative_share: number;
  positive_share: number;
  depression: number;
  anxiety: number;
  burnout: number;
  top_emotion: string;
}

export interface SubEmotionProfileItem {
  name: string;
  category: string;
  share: number;
  dominant_in_messages: number;
}

export interface SubEmotionProfile {
  profile: SubEmotionProfileItem[];
  dominant: string | null;
  message_count: number;
}

export interface ScreeningReportData {
  sub_emotion_profile?: SubEmotionProfile;
  dominant_sub_emotion?: string | null;
  session_id: string;
  generated_at: string;
  message_count: number;
  emotion_distribution: Record<string, number>;
  emotion_distribution_no_neutral: Record<string, number>;
  pattern_type: 'dominant' | 'mixed' | 'neutral';
  dominant_emotion: string;
  summary_label: string;
  trend: 'improving' | 'steady' | 'worsening';
  trend_delta: number;
  clinical_scores: ClinicalScores;
  negative_share: number;
  crisis_detected: boolean;
  overall_state: 'Critical' | 'Elevated concern' | 'Needs monitoring' | 'Stable';
  flagged_messages: FlaggedMessage[];
  timeline: TimelinePoint[];
  disclaimer: string;
  data_retention: string;
}

export interface UserSessionItem {
  session_id: string;
  started_at: string;
  ended_at: string | null;
  crisis_flagged: boolean;
  report_json: ScreeningReportData | null;
}

export interface UserStatsResponse {
  total_analyses: number;
  total_sessions: number;
  member_since: string | null;
}

export const startSession = async (userUid: string): Promise<StartSessionResponse> => {
  const res = await chatFetch('/chat/session/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_uid: userUid || 'guest' }),
  });
  return parseJsonOrThrow<StartSessionResponse>(res);
};

export const sendMessage = async (sessionId: string, text: string): Promise<SendMessageResponse> => {
  const res = await chatFetch('/chat/message', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ session_id: sessionId, text }),
  });
  return parseJsonOrThrow<SendMessageResponse>(res);
};

export const endSession = async (sessionId: string): Promise<ScreeningReportData> => {
  const res = await chatFetch('/chat/session/end', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ session_id: sessionId }),
  });
  return parseJsonOrThrow<ScreeningReportData>(res);
};

export const getReport = async (sessionId: string): Promise<ScreeningReportData> => {
  const res = await chatFetch(`/chat/session/${sessionId}/report`);
  return parseJsonOrThrow<ScreeningReportData>(res);
};

export const getUserSessions = async (uid: string): Promise<{ sessions: UserSessionItem[] }> => {
  const res = await chatFetch(`/chat/user/${encodeURIComponent(uid)}/sessions`);
  return parseJsonOrThrow<{ sessions: UserSessionItem[] }>(res);
};

export const getUserStats = async (uid: string): Promise<UserStatsResponse> => {
  const res = await chatFetch(`/chat/user/${encodeURIComponent(uid)}/stats`);
  return parseJsonOrThrow<UserStatsResponse>(res);
};

/** One saved dashboard analysis (a row of the analysis_history table). */
export interface AnalysisHistoryItem {
  id: string;
  user_uid: string;
  input_text: string;
  predicted_label: string;
  confidence: number;
  sentiment: string | null;
  risk_level: string | null;
  is_sarcastic: boolean;
  depression_level: string | null;
  anxiety_level: string | null;
  stress_level: string | null;
  all_scores: Record<string, number> | null;
  created_at: string;
}

export const getUserHistory = async (uid: string, limit = 50): Promise<{ history: AnalysisHistoryItem[] }> => {
  const res = await chatFetch(`/chat/user/${encodeURIComponent(uid)}/history?limit=${limit}`);
  return parseJsonOrThrow<{ history: AnalysisHistoryItem[] }>(res);
};

export const deleteHistoryEntry = async (uid: string, entryId: string): Promise<{ status: string }> => {
  const res = await chatFetch(
    `/chat/user/${encodeURIComponent(uid)}/history/${encodeURIComponent(entryId)}`,
    { method: 'DELETE' },
  );
  return parseJsonOrThrow<{ status: string }>(res);
};

export const deleteSession = async (sessionId: string, uid: string): Promise<{ status: string }> => {
  const res = await chatFetch(
    `/chat/session/${encodeURIComponent(sessionId)}?user_uid=${encodeURIComponent(uid)}`,
    { method: 'DELETE' },
  );
  return parseJsonOrThrow<{ status: string }>(res);
};

export const downloadScreeningPdf = async (sessionId: string): Promise<void> => {
  const res = await chatFetch(`/chat/session/${sessionId}/report/pdf`);
  if (!res.ok) {
    throw new Error('Failed to download screening PDF');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `MindPulse_Screening_${sessionId}.pdf`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    if (document.body.contains(a)) document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1500);
};
