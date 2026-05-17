export interface AiChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface AiChatRequest {
  message: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  provider?: string;
  model?: string;
}

export interface AiChatResponse {
  message: string;
  hasPdf: boolean;
  pdfUrl?: string;
  tokensUsed: number;
  responseTimeMs: number;
  provider: string;
  model: string;
}

export interface AiAuditLog {
  id: string;
  userId: string;
  question: string;
  responseSnippet: string;
  tokensUsed: number;
  responseTimeMs: number;
  createdAt: string;
  provider: string;
  model: string;
}

export interface AiProviderInfo {
  name: string;
  label: string;
  configured: boolean;
  defaultModel: string;
  models: { id: string; label: string; description?: string; maxTokens?: number }[];
}
