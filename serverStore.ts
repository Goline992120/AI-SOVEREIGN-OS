import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export type AppMode = 'demo' | 'production';
export type PlanId = 'starter' | 'pro' | 'enterprise';

export interface PlanDefinition {
  id: PlanId;
  name: string;
  badge: string;
  priceLabel: string;
  dailyRequestLimit: number;
  maxProjects: number;
  description: string;
  features: string[];
}

export interface UsageSnapshot {
  date: string;
  requestsUsed: number;
  projectsCreated: number;
  exportsCount: number;
}

export interface SubscriptionState {
  planId: PlanId;
  activatedAt: string;
  expiresAt: string | null;
  licenseKey: string | null;
  usage: UsageSnapshot;
}

export interface ProjectFileEntry {
  path: string;
  content: string;
  language: string;
  sizeBytes: number;
}

export interface SavedProjectRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  sourceTab: string;
  files: ProjectFileEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface FeatureFlags {
  screenVision: boolean;
  powershell: boolean;
  playground: boolean;
  orchestrator: boolean;
  chatbot: boolean;
  imageGen: boolean;
}

export interface RequestStats {
  totalRequests: number;
  visionRequests: number;
  chatRequests: number;
  playgroundRequests: number;
  imageRequests: number;
  startTime: string;
}

export interface PaymentRecord {
  id: string;
  username: string;
  userEmail: string;
  planId: PlanId;
  planName: string;
  amount: string;
  transactionCode: string;
  note: string;
  timestamp: string;
  status: 'pending' | 'approved' | 'rejected';
  generatedLicenseKey?: string;
}

export interface SubscriberRecord {
  id: string;
  username: string;
  userEmail: string;
  planId: PlanId;
  planName: string;
  licenseKey: string;
  activatedAt: string;
  expiresAt: string;
  status: 'active' | 'expired' | 'revoked';
}

export interface PersistentStoreState {
  version: number;
  sessionSecret?: string;
  adminPasswordHash: string | null;
  appMode: AppMode | null;
  featureFlags: FeatureFlags;
  stats: RequestStats;
  subscription: SubscriptionState;
  projects: SavedProjectRecord[];
  pendingPayments: PaymentRecord[];
  subscribers: SubscriberRecord[];
}

function parsePositiveInt(val: string | undefined, fallback: number): number {
  const parsed = val ? parseInt(val, 10) : NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function getPlanCatalog(): Record<PlanId, PlanDefinition> {
  const freeLimit = parsePositiveInt(process.env.PLAN_FREE_DAILY_LIMIT, 25);
  const freeProjects = parsePositiveInt(process.env.PLAN_FREE_MAX_PROJECTS, 5);
  const proLimit = parsePositiveInt(process.env.PLAN_PRO_DAILY_LIMIT, 250);
  const proProjects = parsePositiveInt(process.env.PLAN_PRO_MAX_PROJECTS, 50);
  const entLimit = parsePositiveInt(process.env.PLAN_ENTERPRISE_DAILY_LIMIT, 2500);
  const entProjects = parsePositiveInt(process.env.PLAN_ENTERPRISE_MAX_PROJECTS, 500);

  return {
    starter: {
      id: 'starter',
      name: 'Free / Starter',
      badge: 'STARTER',
      priceLabel: '0 VNĐ / Tháng',
      dailyRequestLimit: freeLimit,
      maxProjects: freeProjects,
      description: 'Phù hợp trải nghiệm tạo app AI, xem trước sandbox và xuất mã nguồn cơ bản.',
      features: [
        `${freeLimit} lượt gọi AI / ngày`,
        `Lưu tối đa ${freeProjects} dự án trên máy chủ`,
        'Xuất trọn file (.TXT/.MD/.JSON) & .ZIP',
      ],
    },
    pro: {
      id: 'pro',
      name: 'Pro / Creator',
      badge: 'PRO',
      priceLabel: '599.000 VNĐ / Tháng',
      dailyRequestLimit: proLimit,
      maxProjects: proProjects,
      description: 'Dành cho lập trình viên và nhà sáng tạo xây dựng ứng dụng đa tác nhân thực chiến.',
      features: [
        `${proLimit} lượt gọi AI / ngày`,
        `Lưu tối đa ${proProjects} dự án trên máy chủ`,
        'Ưu tiên Gemini Live, Runway & Gateway',
      ],
    },
    enterprise: {
      id: 'enterprise',
      name: 'Team / Enterprise',
      badge: 'ENTERPRISE',
      priceLabel: 'Triển khai riêng',
      dailyRequestLimit: entLimit,
      maxProjects: entProjects,
      description: 'Hạn mức cao cho đội nhóm, tự host trên Cloud Run / VPS với quản trị tập trung.',
      features: [
        `${entLimit} lượt gọi AI / ngày`,
        `Lưu tối đa ${entProjects} dự án trên máy chủ`,
        'Toàn quyền xuất Full Source & Docker',
      ],
    },
  };
}

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getDataFilePath(): string {
  const dataDir = process.env.SOVEREIGN_DATA_DIR
    ? path.resolve(process.cwd(), process.env.SOVEREIGN_DATA_DIR)
    : path.join(process.cwd(), '.sovereign-data');
  return path.join(dataDir, 'store.json');
}

function createDefaultState(): PersistentStoreState {
  const today = getTodayKey();
  return {
    version: 1,
    adminPasswordHash: null,
    appMode: null,
    featureFlags: {
      screenVision: true,
      powershell: true,
      playground: true,
      orchestrator: true,
      chatbot: true,
      imageGen: true,
    },
    stats: {
      totalRequests: 0,
      visionRequests: 0,
      chatRequests: 0,
      playgroundRequests: 0,
      imageRequests: 0,
      startTime: new Date().toISOString(),
    },
    subscription: {
      planId: 'starter',
      activatedAt: new Date().toISOString(),
      expiresAt: null,
      licenseKey: null,
      usage: {
        date: today,
        requestsUsed: 0,
        projectsCreated: 0,
        exportsCount: 0,
      },
    },
    projects: [],
    pendingPayments: [],
    subscribers: [],
  };
}

class SovereignStoreManager {
  private state: PersistentStoreState;
  private filePath: string;

  constructor() {
    this.filePath = getDataFilePath();
    this.state = this.loadFromDisk();
    this.ensureTodayUsage();
  }

  private loadFromDisk(): PersistentStoreState {
    const defaults = createDefaultState();
    try {
      if (!fs.existsSync(this.filePath)) {
        return defaults;
      }
      const raw = fs.readFileSync(this.filePath, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        ...defaults,
        ...parsed,
        featureFlags: { ...defaults.featureFlags, ...(parsed.featureFlags || {}) },
        stats: { ...defaults.stats, ...(parsed.stats || {}) },
        subscription: {
          ...defaults.subscription,
          ...(parsed.subscription || {}),
          usage: {
            ...defaults.subscription.usage,
            ...(parsed.subscription?.usage || {}),
          },
        },
        projects: Array.isArray(parsed.projects) ? parsed.projects : [],
        pendingPayments: Array.isArray(parsed.pendingPayments) ? parsed.pendingPayments : [],
        subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [],
      };
    } catch (err) {
      console.warn('[SovereignStore] Could not read store.json, starting fresh:', err);
      return defaults;
    }
  }

  public save(): void {
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const tmpPath = `${this.filePath}.${process.pid}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(this.state, null, 2), 'utf-8');
      fs.renameSync(tmpPath, this.filePath);
    } catch (err) {
      console.error('[SovereignStore] Failed to persist store.json:', err);
    }
  }

  private ensureTodayUsage(): boolean {
    const today = getTodayKey();
    if (this.state.subscription.usage.date !== today) {
      this.state.subscription.usage.date = today;
      this.state.subscription.usage.requestsUsed = 0;
      this.save();
      return true;
    }
    return false;
  }

  public getState(): PersistentStoreState {
    this.ensureTodayUsage();
    return this.state;
  }

  public getOrCreateSessionSecret(): string {
    if (!this.state.sessionSecret || this.state.sessionSecret.length < 32) {
      this.state.sessionSecret = crypto.randomBytes(32).toString('hex');
      this.save();
    }
    return this.state.sessionSecret;
  }

  public getEffectiveAppMode(hasGeminiKey: boolean): { mode: AppMode; lockedByEnv: boolean } {
    const envMode = (process.env.SOVEREIGN_APP_MODE || 'auto').trim().toLowerCase();
    if (envMode === 'demo' || envMode === 'simulation') {
      return { mode: 'demo', lockedByEnv: true };
    }
    if (envMode === 'production' || envMode === 'live') {
      return { mode: 'production', lockedByEnv: true };
    }
    if (this.state.appMode === 'demo' || this.state.appMode === 'production') {
      return { mode: this.state.appMode, lockedByEnv: false };
    }
    return { mode: hasGeminiKey ? 'production' : 'demo', lockedByEnv: false };
  }

  public setAppMode(mode: AppMode): { mode: AppMode; lockedByEnv: boolean } {
    this.state.appMode = mode;
    this.save();
    return { mode, lockedByEnv: false };
  }

  public getPlanStatus(hasGeminiKey: boolean) {
    this.ensureTodayUsage();
    const catalog = getPlanCatalog();
    const currentPlan = catalog[this.state.subscription.planId] || catalog.starter;
    const { mode, lockedByEnv } = this.getEffectiveAppMode(hasGeminiKey);
    const remainingRequests = Math.max(
      0,
      currentPlan.dailyRequestLimit - this.state.subscription.usage.requestsUsed
    );

    return {
      appMode: mode,
      appModeLockedByEnv: lockedByEnv,
      plans: Object.values(catalog),
      currentPlan,
      subscription: this.state.subscription,
      usage: {
        ...this.state.subscription.usage,
        dailyLimit: currentPlan.dailyRequestLimit,
        remainingRequests,
        projectsSaved: this.state.projects.length,
        maxProjects: currentPlan.maxProjects,
      },
    };
  }

  public consumeQuota(
    category: 'total' | 'vision' | 'chat' | 'playground' | 'image' = 'total',
    hasGeminiKey = false
  ): { allowed: boolean; statusCode?: number; error?: string; quotaExceeded?: boolean } {
    this.ensureTodayUsage();
    const catalog = getPlanCatalog();
    const currentPlan = catalog[this.state.subscription.planId] || catalog.starter;
    const { mode } = this.getEffectiveAppMode(hasGeminiKey);

    if (this.state.subscription.usage.requestsUsed >= currentPlan.dailyRequestLimit) {
      if (mode === 'production') {
        return {
          allowed: false,
          statusCode: 429,
          quotaExceeded: true,
          error: `Đã đạt hạn mức ${currentPlan.dailyRequestLimit} lượt/ngày của gói ${currentPlan.name}. Vui lòng nâng cấp gói trong Trung tâm Xuất & Gói dịch vụ.`,
        };
      }
    }

    this.state.subscription.usage.requestsUsed += 1;
    this.state.stats.totalRequests += 1;
    if (category === 'vision') this.state.stats.visionRequests += 1;
    else if (category === 'chat') this.state.stats.chatRequests += 1;
    else if (category === 'playground') this.state.stats.playgroundRequests += 1;
    else if (category === 'image') this.state.stats.imageRequests += 1;
    this.save();
    return { allowed: true };
  }

  public recordExport(): void {
    this.ensureTodayUsage();
    this.state.subscription.usage.exportsCount += 1;
    this.save();
  }

  public activatePlan(planId: PlanId, licenseKey?: string): { ok: boolean; error?: string; statusCode?: number } {
    const catalog = getPlanCatalog();
    const target = catalog[planId];
    if (!target) {
      return { ok: false, statusCode: 400, error: 'Gói sử dụng không hợp lệ.' };
    }

    const rawProCode = (process.env.PRO_ACTIVATION_CODE || 'auto').trim();
    const expectedProCode = ['auto', 'none', 'disabled', ''].includes(rawProCode.toLowerCase()) ? '' : rawProCode;
    const rawEntCode = (process.env.ENTERPRISE_ACTIVATION_CODE || 'auto').trim();
    const expectedEntCode = ['auto', 'none', 'disabled', ''].includes(rawEntCode.toLowerCase()) ? '' : rawEntCode;
    const trimmedKey = (licenseKey || '').trim();

    if (planId === 'pro' && expectedProCode && trimmedKey !== expectedProCode) {
      const matchedSub = this.state.subscribers.find(
        (s) => s.status === 'active' && s.planId === 'pro' && s.licenseKey === trimmedKey
      );
      if (!matchedSub) {
        return {
          ok: false,
          statusCode: 403,
          error: 'Mã kích hoạt Pro không hợp lệ. Vui lòng nhập License Key đã được duyệt.',
        };
      }
    }

    if (planId === 'enterprise' && expectedEntCode && trimmedKey !== expectedEntCode) {
      const matchedSub = this.state.subscribers.find(
        (s) => s.status === 'active' && s.planId === 'enterprise' && s.licenseKey === trimmedKey
      );
      if (!matchedSub) {
        return {
          ok: false,
          statusCode: 403,
          error: 'Mã kích hoạt Enterprise không hợp lệ. Vui lòng nhập License Key đã được duyệt.',
        };
      }
    }

    this.state.subscription.planId = planId;
    this.state.subscription.activatedAt = new Date().toISOString();
    this.state.subscription.expiresAt =
      planId === 'starter' ? null : new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
    this.state.subscription.licenseKey =
      planId === 'starter'
        ? null
        : trimmedKey || `SOV-${planId.toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    this.save();
    return { ok: true };
  }

  public sanitizeRelativeFilePath(rawPath: string): string | null {
    const cleaned = String(rawPath || '')
      .replace(/\\/g, '/')
      .replace(/^\/+/, '')
      .trim();
    if (!cleaned) return null;
    const segments = cleaned.split('/').filter(Boolean);
    if (segments.length === 0) return null;
    if (segments.some((seg) => seg === '..' || seg === '.' || seg.includes('\0'))) {
      return null;
    }
    return segments.join('/');
  }

  public saveProject(input: {
    id?: string;
    name: string;
    description?: string;
    sourceTab?: string;
    files: Array<{ path: string; content: string; language?: string }>;
  }): { ok: boolean; project?: SavedProjectRecord; error?: string; statusCode?: number } {
    this.ensureTodayUsage();
    const cleanName = String(input.name || '').trim();
    if (!cleanName) {
      return { ok: false, statusCode: 400, error: 'Tên dự án không được để trống.' };
    }

    const sanitizedFiles: ProjectFileEntry[] = [];
    for (const f of input.files || []) {
      const rel = this.sanitizeRelativeFilePath(f.path);
      if (!rel) {
        return { ok: false, statusCode: 400, error: `Đường dẫn tệp không hợp lệ: ${f.path}` };
      }
      const content = typeof f.content === 'string' ? f.content : '';
      if (content.trim().length === 0) {
        return { ok: false, statusCode: 400, error: `Tệp ${rel} đang rỗng, không thể lưu.` };
      }
      sanitizedFiles.push({
        path: rel,
        content,
        language: f.language || path.extname(rel).replace(/^\./, '') || 'text',
        sizeBytes: Buffer.byteLength(content, 'utf-8'),
      });
    }

    if (sanitizedFiles.length === 0) {
      return { ok: false, statusCode: 400, error: 'Dự án phải có ít nhất 1 tệp mã nguồn hợp lệ.' };
    }

    const slug =
      cleanName
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || `app-${Date.now().toString(36)}`;

    const now = new Date().toISOString();
    const existingIdx = input.id
      ? this.state.projects.findIndex((p) => p.id === input.id)
      : this.state.projects.findIndex((p) => p.slug === slug);

    if (existingIdx >= 0) {
      const updated: SavedProjectRecord = {
        ...this.state.projects[existingIdx],
        name: cleanName,
        slug,
        description: String(input.description || this.state.projects[existingIdx].description || ''),
        sourceTab: String(input.sourceTab || this.state.projects[existingIdx].sourceTab || 'builder'),
        files: sanitizedFiles,
        updatedAt: now,
      };
      this.state.projects[existingIdx] = updated;
      this.save();
      return { ok: true, project: updated };
    }

    const catalog = getPlanCatalog();
    const currentPlan = catalog[this.state.subscription.planId] || catalog.starter;
    if (this.state.projects.length >= currentPlan.maxProjects) {
      return {
        ok: false,
        statusCode: 429,
        error: `Đã đạt giới hạn ${currentPlan.maxProjects} dự án của gói ${currentPlan.name}. Vui lòng nâng cấp gói hoặc xóa bớt dự án cũ.`,
      };
    }

    const created: SavedProjectRecord = {
      id: `proj-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`,
      name: cleanName,
      slug,
      description: String(input.description || 'Ứng dụng được tạo và lưu từ Sovereign AI Studio.'),
      sourceTab: String(input.sourceTab || 'builder'),
      files: sanitizedFiles,
      createdAt: now,
      updatedAt: now,
    };

    this.state.projects.unshift(created);
    this.state.subscription.usage.projectsCreated += 1;
    this.save();
    return { ok: true, project: created };
  }

  public deleteProject(projectId: string): boolean {
    const before = this.state.projects.length;
    this.state.projects = this.state.projects.filter((p) => p.id !== projectId);
    if (this.state.projects.length !== before) {
      this.save();
      return true;
    }
    return false;
  }

  public getProject(projectId: string): SavedProjectRecord | undefined {
    return this.state.projects.find((p) => p.id === projectId);
  }
}

export const sovereignStore = new SovereignStoreManager();
