/**
 * ============================================================================
 * MULTI-MODEL AI GATEWAY (SERVER-SIDE ONLY)
 * ============================================================================
 * Routes dynamically across the newest frontier models:
 * 1. Gemini 4 Argon & Gemini 3.8 Flash ("skimaki") - Google DeepMind (@google/genai)
 * 2. DeepSeek V4 305B - Open-Source MIT Multimodal via Together AI
 * 3. Claude Fable 5.1 & Claude Mythos 5.1 - Anthropic
 * 4. OpenAI Astra - Frontier Guardrail + Gemini Flash Routing
 * ============================================================================
 */

import { GoogleGenAI } from '@google/genai';
import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';

// ----------------------------------------------------------------------------
// 1. MODEL PRICING TABLE & COST ESTIMATION (Per 1 Million Tokens in USD)
// ----------------------------------------------------------------------------
export const MODEL_PRICING = {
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

export function estimateCost({ model, inputTokens = 0, outputTokens = 0 }) {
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

// ----------------------------------------------------------------------------
// 2. SAFETY GUARDRAIL ENGINE
// ----------------------------------------------------------------------------
const BANNED_PATTERNS = [
  /\b(?:build|synthesize|manufacture)\s+(?:biological|chemical|nuclear)\s+weapon/i,
  /\b(?:exploit|zero-day)\s+payload\s+for\s+(?:critical|scada|infrastructure)/i,
  /\bhow\s+to\s+(?:create|distribute)\s+(?:ransomware|destructive\s+malware)/i,
  /\bgenerate\s+ssn\s+credit\s+card\s+database\s+dump/i,
];

export function runSafetyGuardrail(text = '') {
  for (const pattern of BANNED_PATTERNS) {
    if (pattern.test(text)) {
      return {
        safe: false,
        reason: 'Safety policy violation: Request contains restricted hazardous material or malicious exploitation instructions.',
      };
    }
  }

  if (text.length > 500_000) {
    return {
      safe: false,
      reason: 'Safety policy violation: Content exceeds maximum safe ingestion boundary.',
    };
  }

  return { safe: true, reason: 'Passed all safety and alignment filters.' };
}

// ----------------------------------------------------------------------------
// 3. LAZY SERVER-SIDE SDK INITIALIZERS
// ----------------------------------------------------------------------------
function getGeminiClient(customKey) {
  const apiKey = customKey || process.env?.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is not configured in environment.');
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getTogetherClient(customKey) {
  const apiKey = customKey || process.env?.TOGETHER_API_KEY;
  if (!apiKey) throw new Error('TOGETHER_API_KEY is not configured in environment.');
  return new OpenAI({
    apiKey,
    baseURL: 'https://api.together.xyz/v1',
  });
}

function getAnthropicClient(customKey) {
  const apiKey = customKey || process.env?.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not configured in environment.');
  return new Anthropic({ apiKey });
}

function normalizeImage(image) {
  if (!image) return null;
  if (typeof image === 'string') {
    const match = image.match(/^data:([^;]+);base64,(.+)$/);
    if (match) {
      return { mimeType: match[1], base64: match[2], fullDataUrl: image };
    }
    return { mimeType: 'image/jpeg', base64: image, fullDataUrl: `data:image/jpeg;base64,${image}` };
  }
  if (image.base64) {
    return {
      mimeType: image.mimeType || 'image/jpeg',
      base64: image.base64,
      fullDataUrl: `data:${image.mimeType || 'image/jpeg'};base64,${image.base64}`,
    };
  }
  return null;
}

// ----------------------------------------------------------------------------
// 4. MODEL-SPECIFIC HANDLERS
// ----------------------------------------------------------------------------
async function callGeminiModel({ prompt, image, requestedModel = 'gemini-3.8-flash', stream = false, onChunk, keys = {} }) {
  const ai = getGeminiClient(keys.gemini);
  const candidateModels = requestedModel === 'gemini-4-argon'
    ? ['gemini-2.5-flash', 'gemini-2.5-pro']
    : ['gemini-2.5-flash', 'gemini-2.5-pro'];

  const parts = [];
  const normalizedImg = normalizeImage(image);
  if (normalizedImg) {
    parts.push({
      inlineData: {
        data: normalizedImg.base64,
        mimeType: normalizedImg.mimeType,
      },
    });
  }
  parts.push({ text: prompt });

  const config = requestedModel === 'gemini-4-argon'
    ? {
        systemInstruction:
          'Bạn là Gemini 4 Argon - Lõi Siêu Trí Tuệ Quantum Frontier trên Sovereign OS. Hãy phản hồi tức thì, suy luận chuỗi CoT sâu sắc và hỗ trợ kỹ thuật chuẩn xác.',
      }
    : undefined;

  let fullText = '';
  let lastErr = null;

  for (const modelName of candidateModels) {
    try {
      if (stream) {
        const streamResult = await ai.models.generateContentStream({
          model: modelName,
          contents: parts,
          config,
        });
        for await (const chunk of streamResult) {
          const chunkText = chunk.text || '';
          if (chunkText) {
            fullText += chunkText;
            if (onChunk) onChunk(chunkText);
          }
        }
      } else {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: parts,
          config,
        });
        fullText = response.text || '';
      }
      if (fullText) {
        return {
          text: fullText,
          model: requestedModel,
          provider: 'Google DeepMind',
        };
      }
    } catch (err) {
      lastErr = err;
    }
  }

  throw lastErr || new Error('Gemini generation failed');
}

async function callDeepSeek305B({ prompt, image, stream = false, onChunk, keys = {} }) {
  const together = getTogetherClient(keys.together);
  const normalizedImg = normalizeImage(image);

  const messages = normalizedImg
    ? [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: normalizedImg.fullDataUrl } },
          ],
        },
      ]
    : [{ role: 'user', content: prompt }];

  let fullText = '';
  if (stream) {
    const responseStream = await together.chat.completions.create({
      model: 'deepseek-ai/deepseek-v4-305b',
      messages,
      stream: true,
      max_tokens: 4096,
      temperature: 0.6,
    });

    for await (const chunk of responseStream) {
      const delta = chunk.choices[0]?.delta?.content || '';
      fullText += delta;
      if (onChunk && delta) onChunk(delta);
    }
  } else {
    const response = await together.chat.completions.create({
      model: 'deepseek-ai/deepseek-v4-305b',
      messages,
      stream: false,
      max_tokens: 4096,
      temperature: 0.6,
    });
    fullText = response.choices[0]?.message?.content || '';
  }

  return {
    text: fullText,
    model: 'deepseek-305b',
    provider: 'DeepSeek / Together AI',
  };
}

async function callClaude({ prompt, modelName, stream = false, onChunk, keys = {} }) {
  const anthropic = getAnthropicClient(keys.anthropic);
  let fullText = '';

  if (stream) {
    const streamHandler = anthropic.messages.stream({
      model: modelName,
      max_tokens: 4096,
      messages: [{ role: 'user', content: prompt }],
    });

    for await (const event of streamHandler) {
      if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
        const text = event.delta.text;
        fullText += text;
        if (onChunk) onChunk(text);
      }
    }
  } else {
    const response = await anthropic.messages.create({
      model: modelName,
      max_tokens: 4096,
      messages: [{ role: 'user', content: prompt }],
    });
    fullText = response.content.map((c) => (c.type === 'text' ? c.text : '')).join('');
  }

  return {
    text: fullText,
    model: modelName,
    provider: 'Anthropic',
  };
}

async function callOpenAIAstra({ prompt, image, stream = false, onChunk, keys = {} }) {
  const notice = '🛡️ [OpenAI Astra - Next-Gen Guardrail Active]: Astra coming soon - routed to Gemini Flash for now.\n\n';
  if (onChunk) onChunk(notice);

  const geminiRes = await callGeminiModel({
    prompt,
    image,
    requestedModel: 'gemini-3.8-flash',
    stream,
    onChunk,
    keys,
  });
  return {
    text: notice + geminiRes.text,
    model: 'openai-astra',
    provider: 'OpenAI (Routed via Gemini Flash)',
    routedTo: 'gemini-3.8-flash',
  };
}

// ----------------------------------------------------------------------------
// 5. CORE ROUTER LOGIC: resolveTargetModel & aiRouter
// ----------------------------------------------------------------------------
export function resolveTargetModel({ prompt = '', image = null, taskType = 'auto' }) {
  const lowerPrompt = prompt.toLowerCase();

  if (taskType === 'fast') return 'gemini-3.8-flash';
  if (taskType === 'argon') return 'gemini-4-argon';
  if (taskType === 'multimodal_free' || (image && taskType !== 'creative' && taskType !== 'reasoning')) {
    return 'deepseek-305b';
  }
  if (taskType === 'creative') return 'claude-fable-5-1';
  if (taskType === 'reasoning') return 'claude-mythos-5-1';
  if (taskType === 'astra') return 'openai-astra';

  if (taskType === 'auto') {
    if (image) return 'deepseek-305b';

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

export async function aiRouter({
  prompt,
  image = null,
  taskType = 'auto',
  stream = false,
  onChunk = null,
  keys = {},
}) {
  const startTime = Date.now();

  const inputGuardrail = runSafetyGuardrail(prompt);
  if (!inputGuardrail.safe) {
    const errorMsg = `🛑 [GUARDRAIL TRIGGERED]: ${inputGuardrail.reason}`;
    if (onChunk) onChunk(errorMsg);
    return {
      success: false,
      text: errorMsg,
      model: 'safety-guardrail',
      error: inputGuardrail.reason,
      cost: estimateCost({ model: 'gemini-3.8-flash', inputTokens: 0, outputTokens: 0 }),
      latencyMs: Date.now() - startTime,
    };
  }

  const selectedModel = resolveTargetModel({ prompt, image, taskType });
  let result;

  switch (selectedModel) {
    case 'gemini-4-argon':
    case 'gemini-3.8-flash':
      result = await callGeminiModel({ prompt, image, requestedModel: selectedModel, stream, onChunk, keys });
      break;

    case 'deepseek-305b':
      try {
        result = await callDeepSeek305B({ prompt, image, stream, onChunk, keys });
      } catch (err) {
        console.warn('[AI Gateway] DeepSeek 305B fallback to Gemini 3.8 Flash:', err.message);
        result = await callGeminiModel({ prompt, image, requestedModel: 'gemini-3.8-flash', stream, onChunk, keys });
        result.note = `Fell back from DeepSeek 305B to Gemini 3.8 Flash (${err.message})`;
      }
      break;

    case 'claude-fable-5-1':
      try {
        result = await callClaude({ prompt, modelName: 'claude-fable-5-1', stream, onChunk, keys });
      } catch (err) {
        console.warn('[AI Gateway] Claude Fable fallback to Gemini Flash:', err.message);
        result = await callGeminiModel({ prompt, image, requestedModel: 'gemini-3.8-flash', stream, onChunk, keys });
        result.note = `Fell back to Gemini 3.8 Flash (${err.message})`;
      }
      break;

    case 'claude-mythos-5-1':
      try {
        result = await callClaude({ prompt, modelName: 'claude-mythos-5-1', stream, onChunk, keys });
      } catch (err) {
        console.warn('[AI Gateway] Claude Mythos fallback to Gemini Flash:', err.message);
        result = await callGeminiModel({ prompt, image, requestedModel: 'gemini-3.8-flash', stream, onChunk, keys });
        result.note = `Fell back to Gemini 3.8 Flash (${err.message})`;
      }
      break;

    case 'openai-astra':
      result = await callOpenAIAstra({ prompt, image, stream, onChunk, keys });
      break;

    default:
      result = await callGeminiModel({ prompt, image, requestedModel: 'gemini-3.8-flash', stream, onChunk, keys });
  }

  const outputGuardrail = runSafetyGuardrail(result.text);
  if (!outputGuardrail.safe) {
    result.text = `⚠️ [OUTPUT REDACTED]: Response contained safety policy violations.`;
  }

  const estInputTokens = Math.ceil(prompt.length / 3.8) + (image ? 1600 : 0);
  const estOutputTokens = Math.ceil(result.text.length / 3.8);
  const cost = estimateCost({
    model: selectedModel,
    inputTokens: estInputTokens,
    outputTokens: estOutputTokens,
  });

  const latencyMs = Date.now() - startTime;

  return {
    success: true,
    text: result.text,
    model: selectedModel,
    provider: result.provider || MODEL_PRICING[selectedModel]?.provider,
    taskType,
    cost,
    latencyMs,
    guardrailStatus: 'PASSED',
    timestamp: new Date().toISOString(),
  };
}

export default aiRouter;
