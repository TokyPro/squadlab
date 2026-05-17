import Anthropic from '@anthropic-ai/sdk';
import type { AiProvider, AiProviderConfig, AiChatParams, AiChatResult } from './types.js';

export function createAnthropicProvider(apiKey: string): AiProvider {
  const client = new Anthropic({ apiKey });

  const config: AiProviderConfig = {
    name: 'anthropic',
    label: 'Anthropic Claude',
    apiKey,
    defaultModel: 'claude-sonnet-4-6',
    models: [
      { id: 'claude-sonnet-4-6', label: 'Claude Sonnet 4', description: 'Meilleur rapport qualité/prix (recommandé)', maxTokens: 8192 },
      { id: 'claude-opus-4-6', label: 'Claude Opus 4', description: 'Maximum de qualité et de précision', maxTokens: 8192 },
      { id: 'claude-haiku-3-5', label: 'Claude Haiku 3.5', description: 'Rapide et économique', maxTokens: 8192 },
    ],
  };

  return {
    name: 'anthropic',
    config,
    async chat(params: AiChatParams): Promise<AiChatResult> {
      const messages: Anthropic.MessageParam[] = [
        ...params.history.map((h) => ({
          role: h.role as 'user' | 'assistant',
          content: h.content,
        })),
        { role: 'user', content: params.message },
      ];

      let finalMessage: Anthropic.Message | null = null;

      const stream = client.messages.stream({
        model: params.model ?? config.defaultModel,
        max_tokens: 1500,
        system: params.systemPrompt,
        messages,
      });

      async function* generate(): AsyncGenerator<string> {
        for await (const chunk of stream) {
          if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
            yield chunk.delta.text;
          }
        }
        finalMessage = await stream.finalMessage();
      }

      return {
        stream: generate(),
        async finalize() {
          const msg = finalMessage ?? (await stream.finalMessage());
          return {
            inputTokens: msg.usage.input_tokens,
            outputTokens: msg.usage.output_tokens,
          };
        },
      };
    },
  };
}
