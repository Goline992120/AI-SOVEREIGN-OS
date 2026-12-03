/**
 * Root AI Gateway entry re-exporting server-side router from src/gateway.js
 */
export {
  MODEL_PRICING,
  estimateCost,
  runSafetyGuardrail,
  resolveTargetModel,
  aiRouter,
  default,
} from './src/gateway.js';
