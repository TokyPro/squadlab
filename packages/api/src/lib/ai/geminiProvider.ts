import { GoogleGenAI } from '@google/genai';
import type { AiProvider, AiProviderConfig, AiChatParams, AiChatResult } from './types.js';

export function createGeminiProvider(apiKey: string): AiProvider {
  const client = new GoogleGenAI({ apiKey });

  const config: AiProviderConfig = {
    name: 'gemini',
    label: 'Google Gemini',
    apiKey,
    defaultModel: 'gemini-2.5-flash',
    models: [
      {
        id: 'gemini-2.5-flash',
        label: 'Gemini 2.5 Flash',
        description: 'Rapide et économique (recommandé)',
        maxTokens: 8192,
      },
      {
        id: 'gemini-2.5-pro',
        label: 'Gemini 2.5 Pro',
        description: 'Maximum de capacités et de contexte',
        maxTokens: 8192,
      },
      {
        id: 'gemini-2.0-flash',
        label: 'Gemini 2.0 Flash',
        description: 'Très rapide, bon pour les tâches simples',
        maxTokens: 8192,
      },
    ],
  };

  return {
    name: 'gemini',
    config,
    async chat(params: AiChatParams): Promise<AiChatResult> {
      const modelName = params.model ?? config.defaultModel;

      // Build conversation history for Gemini
      const contents: { role: string; parts: { text: string }[] }[] = [];

      for (const msg of params.history) {
        contents.push({
          role: msg.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: msg.content }],
        });
      }
      contents.push({
        role: 'user',
        parts: [{ text: params.message }],
      });

      // Usage tracking — store last chunk for token metadata
      let lastChunk: { usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number } } | null = null;

      const stream = await client.models.generateContentStream({
        model: modelName,
        contents,
        config: {
          maxOutputTokens: 1500,
          systemInstruction: params.systemPrompt,
        },
      });

      async function* generate(): AsyncGenerator<string> {
        for await (const chunk of stream) {
          lastChunk = chunk as any;
          const text = (chunk as any).text;
          if (text) {
            yield text;
          }
        }
      }

      return {
        stream: generate(),
        async finalize() {
          const usage = lastChunk?.usageMetadata;
          return {
            inputTokens: usage?.promptTokenCount ?? 0,
            outputTokens: usage?.candidatesTokenCount ?? 0,
          };
        },
      };
    },
  };
}
