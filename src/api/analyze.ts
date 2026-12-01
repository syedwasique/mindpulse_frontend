export interface PsychologicalStates {
  depression: 'Low' | 'Medium' | 'High';
  anxiety: 'Low' | 'Medium' | 'High';
  stress: 'Low' | 'Medium' | 'High';
  anger: 'Low' | 'Medium' | 'High';
  happiness: 'Low' | 'Medium' | 'High';
}

export interface ClassScores {
  'Anxious/Stress': number;
  'Depressed/Sad': number;
  'Happy/Positive': number;
  'Neutral': number;
  [key: string]: number;
}

export interface KeywordFlags {
  has_burnout_term?: boolean;
  has_anger_term?: boolean;
  has_distress_term?: boolean;
  has_negation_of_positive?: boolean;
  has_ru_dep?: boolean;
  has_ru_anx?: boolean;
  has_explicit_anxiety?: boolean;
  [key: string]: boolean | undefined;
}

/** Tier-2 hierarchical sub-emotion breakdown (5 sub-emotions under the primary class, sums to 100). */
export interface SubEmotions {
  primary: string;
  breakdown: Record<string, number>;
  dominant: string | null;
  dominant_score: number;
  method?: string;
}

export interface AnalysisResponse {
  sub_emotions?: SubEmotions;
  dominant_sub_emotion?: string | null;
  text: string;
  sentiment: 'Positive' | 'Neutral' | 'Negative';
  sentiment_score: number;
  predicted_label: string;
  all_scores: ClassScores;
  psychological_states: PsychologicalStates;
  flagged: boolean;
  risk_level: 'None' | 'Low' | 'Medium' | 'High';
  is_sarcastic: boolean;
  keyword_flags?: KeywordFlags;
  error?: string;
  latency_ms?: number;
}

// In dev, proxy handles /analyze. Can override with VITE_API_BASE_URL env if provided.
import { API_BASE_URL as BASE_URL, apiUrls } from './config';

export async function analyzeText(
  text: string,
  userUid?: string,
  options: { saveHistory?: boolean } = {},
): Promise<AnalysisResponse> {
  const startTime = performance.now();

  try {
    const response = await fetch(`${BASE_URL}/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text,
        user_uid: userUid || '',
        save_history: options.saveHistory !== false,
      }),
    });

    if (!response.ok) {
      let errMsg = `Server error: ${response.status}`;
      try {
        const errJson = await response.json();
        errMsg = errJson.error || errJson.message || errMsg;
      } catch {
        // use status text
      }
      throw new Error(errMsg);
    }

    const data: AnalysisResponse = await response.json();
    const duration = Math.round(performance.now() - startTime);
    data.latency_ms = duration;

    // Ensure smooth UI transitions for extremely fast (~45ms) low latency responses
    if (duration < 350) {
      await new Promise((resolve) => setTimeout(resolve, 350 - duration));
    }

    return data;
  } catch (err: any) {
    console.error('API analyzeText failed:', err);
    throw err;
  }
}

export async function fetchPdfReportBlob(analysisData: AnalysisResponse | Record<string, unknown>): Promise<Blob> {
  const urls = apiUrls('/analyze/pdf');
  let lastErr: Error | null = null;

  for (const url of urls) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(analysisData),
      });

      if (!response.ok) {
        let errMsg = `Server error: ${response.status}`;
        try {
          const j = await response.json();
          if (j.error) errMsg = j.error;
        } catch { /* ignore */ }
        throw new Error(errMsg);
      }

      const arrayBuffer = await response.arrayBuffer();
      if (arrayBuffer.byteLength > 0) {
        return new Blob([arrayBuffer], { type: 'application/pdf' });
      }
    } catch (err: any) {
      lastErr = err;
    }
  }

  throw lastErr || new Error('Generated PDF report is empty (0 bytes)');
}

export async function downloadPdfReport(analysisData: AnalysisResponse): Promise<void> {
  try {
    const blob = await fetchPdfReportBlob(analysisData);
    const pdfBlob = new Blob([blob], { type: 'application/pdf' });
    const pdfUrl = window.URL.createObjectURL(pdfBlob);

    const link = document.createElement('a');
    link.href = pdfUrl;
    link.download = `MindPulse_Analysis_Report.pdf`;
    document.body.appendChild(link);
    link.click();

    setTimeout(() => {
      if (document.body.contains(link)) {
        document.body.removeChild(link);
      }
      window.URL.revokeObjectURL(pdfUrl);
    }, 2000);
  } catch (err: any) {
    console.error('downloadPdfReport failed:', err);
    throw err;
  }
}

// ── RAG Clinical Chatbot Types & Client Functions ──────────────────────────

export interface RetrievedSource {
  id: string;
  source: string;
  page: number;
  score: number;
  text: string;
  category?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant' | 'system';
  text: string;
  timestamp: string;
  sources?: RetrievedSource[];
  safetyAlert?: boolean;
  modelUsed?: string;
}

export interface ChatResponse {
  success: boolean;
  response: string;
  retrieved_sources?: RetrievedSource[];
  safety_alert?: boolean;
  model_used?: string;
  error?: string;
}

export interface RagStatusResponse {
  status: string;
  details: {
    pinecone_connected: boolean;
    pinecone_index: string;
    vector_count: number;
    gemini_connected: boolean;
    embedding_model: string;
    openrouter_configured: boolean;
    openrouter_model: string;
    embedded_pdfs_count: number;
  };
}

export async function sendChatMessage(
  message: string,
  reportContext?: Partial<AnalysisResponse>,
  history?: { role: string; content: string }[]
): Promise<ChatResponse> {
  const urls = apiUrls('/analyze/chat');
  let lastErr: any = null;

  for (const url of urls) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message,
          report_context: reportContext,
          history,
        }),
      });

      if (!response.ok) {
        let errMsg = `Server error: ${response.status}`;
        try {
          const j = await response.json();
          if (j.error || j.response) errMsg = j.error || j.response;
        } catch {}
        throw new Error(errMsg);
      }

      return await response.json();
    } catch (err) {
      lastErr = err;
    }
  }

  throw lastErr || new Error('Failed to send chat message to RAG server');
}

export async function fetchRagStatus(): Promise<RagStatusResponse> {
  const urls = apiUrls('/analyze/rag/status');
  for (const url of urls) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        return await response.json();
      }
    } catch {}
  }
  throw new Error('Unable to connect to RAG service');
}

export interface ParsedReport {
  report_ref: string;
  text: string;
  sentiment: 'Positive' | 'Neutral' | 'Negative';
  sentiment_score: number;
  predicted_label: string;
  risk_level: 'None' | 'Low' | 'Medium' | 'High';
  flagged: boolean;
  is_sarcastic: boolean;
  psychological_states: PsychologicalStates;
  raw_text?: string;
}

export async function parsePdfReport(fileOrText: File | string): Promise<ParsedReport> {
  const urls = apiUrls('/analyze/parse-report');
  let lastErr: any = null;

  for (const url of urls) {
    try {
      let res: Response;
      if (typeof fileOrText === 'string') {
        res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ report_text: fileOrText }),
        });
      } else {
        const formData = new FormData();
        formData.append('file', fileOrText);
        res = await fetch(url, {
          method: 'POST',
          body: formData,
        });
      }

      if (!res.ok) {
        let errMsg = `Failed to parse report: ${res.status}`;
        try {
          const j = await res.json();
          if (j.error) errMsg = j.error;
        } catch {}
        throw new Error(errMsg);
      }

      const data = await res.json();
      return data.report;
    } catch (err) {
      lastErr = err;
    }
  }

  throw lastErr || new Error('Failed to parse MindPulse report');
}








