export interface ModelPricingInfo {
  inputPer1M: number;
  outputPer1M: number;
  provider: string;
  codename: string;
  releaseDate: string;
  description: string;
  freeTier: boolean;
}

export const MODEL_PRICING: Record<string, ModelPricingInfo> = {
  'gemini-4-argon': {
    inputPer1M: 0.125,
    outputPer1M: 0.50,
    provider: 'Google DeepMind',
    codename: 'argon',
    releaseDate: '18/10/2026',
    description: 'Quantum Frontier Flagship, multi-step chain-of-thought reasoning & mega context',
    freeTier: true,
  },
  'gemini-3.8-flash': {
    inputPer1M: 0.075,
    outputPer1M: 0.30,
    provider: 'Google DeepMind',
    codename: 'skimaki',
    releaseDate: '02/09/2026',
    description: 'Fastest latency, ultra-lightweight reasoning & vision',
    freeTier: true,
  },
  'deepseek-305b': {
    inputPer1M: 0.00,
    outputPer1M: 0.00,
    provider: 'DeepSeek / Together AI',
    codename: 'deepseek-v4-305b',
    releaseDate: '02/09/2026',
    description: 'Multimodal (Image + Text) 305B MIT Open Source',
    freeTier: true,
  },
  'claude-fable-5-1': {
    inputPer1M: 3.00,
    outputPer1M: 15.00,
    provider: 'Anthropic',
    codename: 'claude-fable-5-1',
    releaseDate: '02/09/2026',
    description: '#1 Creative writing, long-form narrative & nuance',
    freeTier: false,
  },
  'claude-mythos-5-1': {
    inputPer1M: 5.00,
    outputPer1M: 25.00,
    provider: 'Anthropic',
    codename: 'claude-mythos-5-1',
    releaseDate: '02/09/2026',
    description: '#1 Complex reasoning, code generation & math benchmark',
    freeTier: false,
  },
  'openai-astra': {
    inputPer1M: 8.00,
    outputPer1M: 32.00,
    provider: 'OpenAI',
    codename: 'astra-next-gen',
    releaseDate: 'Upcoming',
    description: 'Next-gen frontier superintelligence with strict guardrails',
    freeTier: false,
  },
};

export function estimateCost({
  model,
  inputTokens = 0,
  outputTokens = 0,
}: {
  model: string;
  inputTokens?: number;
  outputTokens?: number;
}) {
  const pricing = MODEL_PRICING[model] || MODEL_PRICING['gemini-3.8-flash'];
  const inputCost = (inputTokens / 1_000_000) * pricing.inputPer1M;
  const outputCost = (outputTokens / 1_000_000) * pricing.outputPer1M;
  const totalCost = inputCost + outputCost;

  return {
    model,
    provider: pricing.provider,
    inputTokens,
    outputTokens,
    totalTokens: inputTokens + outputTokens,
    inputCostUSD: Number(inputCost.toFixed(6)),
    outputCostUSD: Number(outputCost.toFixed(6)),
    totalCostUSD: Number(totalCost.toFixed(6)),
    isFree: pricing.freeTier,
  };
}

export function resolveTargetModel({
  prompt = '',
  image = null,
  taskType = 'auto',
}: {
  prompt?: string;
  image?: any;
  taskType?: string;
}) {
  const lowerPrompt = prompt.toLowerCase();

  if (taskType === 'fast') {
    return 'gemini-3.8-flash';
  }

  if (taskType === 'argon') {
    return 'gemini-4-argon';
  }

  if (taskType === 'multimodal_free' || (image && taskType !== 'creative' && taskType !== 'reasoning')) {
    return 'deepseek-305b';
  }

  if (taskType === 'creative') {
    return 'claude-fable-5-1';
  }

  if (taskType === 'reasoning') {
    return 'claude-mythos-5-1';
  }

  if (taskType === 'astra') {
    return 'openai-astra';
  }

  if (taskType === 'auto') {
    if (image) {
      return 'deepseek-305b';
    }

    const codeReasoningKeywords = [
      'code', 'reason', 'math', 'algorithm', 'function', 'class', 'bug', 'debug',
      'typescript', 'python', 'sql', 'regex', 'logic', 'optimize', 'benchmark', 'proof',
    ];
    const creativeWritingKeywords = [
      'story', 'write', 'poem', 'essay', 'novel', 'creative', 'character', 'plot',
      'dialogue', 'compose', 'screenplay', 'narrative', 'lyric',
    ];

    const hasReasoning = codeReasoningKeywords.some((kw) => lowerPrompt.includes(kw));
    const hasCreative = creativeWritingKeywords.some((kw) => lowerPrompt.includes(kw));

    if (hasReasoning) return 'claude-mythos-5-1';
    if (hasCreative) return 'claude-fable-5-1';
    return 'gemini-3.8-flash';
  }

  return 'gemini-3.8-flash';
}
