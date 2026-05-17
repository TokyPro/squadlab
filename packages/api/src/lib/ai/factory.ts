import type { AiProvider, AiProviderInfo } from './types.js';
import { createAnthropicProvider } from './anthropicProvider.js';
import { createGeminiProvider } from './geminiProvider.js';

export interface ProviderRegistry {
  getProvider(name: string): AiProvider | undefined;
  getAvailableProviders(): AiProvider[];
  getProviderInfos(): AiProviderInfo[];
}

export function createProviderRegistry(anthropicApiKey?: string, geminiApiKey?: string): ProviderRegistry {
  const providers = new Map<string, AiProvider>();

  if (anthropicApiKey) {
    providers.set('anthropic', createAnthropicProvider(anthropicApiKey));
  }
  if (geminiApiKey) {
    providers.set('gemini', createGeminiProvider(geminiApiKey));
  }

  // Always register anthropic if neither is set (for backward compat / default)
  if (providers.size === 0 && !anthropicApiKey) {
    // This shouldn't happen since env validates anthropic, but just in case
    providers.set('anthropic', createAnthropicProvider(''));
  }

  return {
    getProvider(name: string): AiProvider | undefined {
      return providers.get(name);
    },

    getAvailableProviders(): AiProvider[] {
      return Array.from(providers.values());
    },

    getProviderInfos(): AiProviderInfo[] {
      return Array.from(providers.values()).map((p) => ({
        name: p.config.name,
        label: p.config.label,
        configured: true,
        defaultModel: p.config.defaultModel,
        models: p.config.models.map((m) => ({
          id: m.id,
          label: m.label,
          description: m.description,
          maxTokens: m.maxTokens,
        })),
      }));
    },
  };
}
