export type AiProviderName = 'anthropic' | 'gemini';

export interface AiProviderInfo {
  name: string;
  label: string;
  configured: boolean;
  defaultModel: string;
  models: AiModel[];
}

export interface AiProviderConfig {
  name: AiProviderName;
  label: string;
  apiKey: string;
  defaultModel: string;
  models: AiModel[];
}

export interface AiModel {
  id: string;
  label: string;
  description?: string;
  maxTokens?: number;
}

export interface AiChatParams {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  systemPrompt: string;
  model?: string;
}

export interface AiChatResult {
  stream: AsyncGenerator<string>;
  finalize(): Promise<{ inputTokens: number; outputTokens: number }>;
}

export interface AiProvider {
  readonly name: AiProviderName;
  readonly config: AiProviderConfig;
  chat(params: AiChatParams): Promise<AiChatResult>;
}
