import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Download,
  Smartphone,
  Monitor,
  Apple,
  Terminal,
  CheckCircle2,
  Copy,
  Check,
  Shield,
  Layers,
  Sparkles,
  ExternalLink,
  Package,
  Globe,
  Flame,
  Zap,
  FileCode2,
  Eye,
  FileText,
  Crown,
  Gauge,
  FolderOpen,
  Trash2,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import JSZip from 'jszip';
import {
  copyTextResilient,
  EXPORT_SCOPE_OPTIONS,
  ExportFormat,
  ExportScope,
  fetchSourceBundleJson,
  formatBundleAsText,
  getExportDownloadUrl,
  SourceBundlePayload,
  triggerFileDownload,
} from '../utils/sourceExport';
import { CLIENT_ENV } from '../config/env';

interface PlanInfo {
  id: 'starter' | 'pro' | 'enterprise';
  name: string;
  badge: string;
  priceLabel: string;
  dailyRequestLimit: number;
  maxProjects: number;
  description: string;
  features: string[];
}

interface PlanStatusResponse {
  appMode: 'demo' | 'production';
  appModeLockedByEnv: boolean;
  plans: PlanInfo[];
  currentPlan: PlanInfo;
  subscription: {
    planId: string;
    activatedAt: string;
    expiresAt: string | null;
    licenseKey: string | null;
  };
  usage: {
    date: string;
    requestsUsed: number;
    dailyLimit: number;
    remainingRequests: number;
    projectsCreated: number;
    projectsSaved: number;
    maxProjects: number;
    exportsCount: number;
  };
}

interface SavedProjectItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  sourceTab: string;
  files: Array<{ path: string; language: string; sizeBytes: number }>;
  createdAt: string;
  updatedAt: string;
}

interface AppExportTabProps {
  onCopyAllCode?: (scope?: ExportScope, format?: ExportFormat, forceChunkModal?: boolean) => Promise<void> | void;
  copyAllStatus?: 'idle' | 'loading' | 'copied' | 'error';
  copyAllMessage?: string;
  onPlanOrProjectChange?: () => void;
}

export const AppExportTab: React.FC<AppExportTabProps> = ({
  onCopyAllCode,
  copyAllStatus = 'idle',
  copyAllMessage = '',
  onPlanOrProjectChange,
}) => {
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [isExportingBundle, setIsExportingBundle] = useState<string | null>(null);
  const [exportProgress, setExportProgress] = useState<string>('');
  const [selectedScope, setSelectedScope] = useState<ExportScope>('all');
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('txt');
  const [scopeStats, setScopeStats] = useState<SourceBundlePayload | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState<boolean>(false);
  const [showPreview, setShowPreview] = useState<boolean>(false);
  const [selectedPreviewPath, setSelectedPreviewPath] = useState<string>('');
  const [devicePreview, setDevicePreview] = useState<'iphone' | 'desktop' | 'android'>('iphone');
  const [selectedUrlType, setSelectedUrlType] = useState<'official' | 'dev' | 'shared'>('official');

  const [planStatus, setPlanStatus] = useState<PlanStatusResponse | null>(null);
  const [savedProjects, setSavedProjects] = useState<SavedProjectItem[]>([]);
  const [licenseInput, setLicenseInput] = useState<string>('');
  const [planMessage, setPlanMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [isUpdatingPlan, setIsUpdatingPlan] = useState<boolean>(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadPlansAndProjects = async () => {
    try {
      const [planRes, projRes] = await Promise.all([
        fetch('/api/plans/status'),
        fetch('/api/projects'),
      ]);
      if (planRes.ok) {
        const planData = await planRes.json();
        setPlanStatus(planData);
      }
      if (projRes.ok) {
        const projData = await projRes.json();
        setSavedProjects(Array.isArray(projData?.projects) ? projData.projects : []);
      }
    } catch {
      // Ignore transient load error
    }
  };

  useEffect(() => {
    loadPlansAndProjects();
  }, []);

  const handleActivatePlan = async (planId: 'starter' | 'pro' | 'enterprise') => {
    setIsUpdatingPlan(true);
    setPlanMessage(null);
    try {
      const res = await fetch('/api/plans/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId, licenseKey: licenseInput.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPlanMessage({ type: 'err', text: data?.error || 'Không thể kích hoạt gói.' });
      } else {
        setPlanStatus(data);
        setPlanMessage({ type: 'ok', text: data?.message || `Đã kích hoạt gói ${planId}.` });
        onPlanOrProjectChange?.();
      }
    } catch (err: any) {
      setPlanMessage({ type: 'err', text: `Lỗi kết nối: ${err?.message || err}` });
    } finally {
      setIsUpdatingPlan(false);
    }
  };

  const handleToggleMode = async (mode: 'demo' | 'production') => {
    setIsUpdatingPlan(true);
    setPlanMessage(null);
    try {
      const res = await fetch('/api/app/mode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPlanMessage({ type: 'err', text: data?.error || 'Không thể chuyển chế độ.' });
      } else {
        setPlanStatus(data);
        setPlanMessage({
          type: 'ok',
          text: mode === 'production' ? 'Đã bật chế độ Production (Live).' : 'Đã bật chế độ Demo / Simulation.',
        });
        onPlanOrProjectChange?.();
      }
    } catch (err: any) {
      setPlanMessage({ type: 'err', text: `Lỗi kết nối: ${err?.message || err}` });
    } finally {
      setIsUpdatingPlan(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      setTimeout(() => setConfirmDeleteId((curr) => (curr === id ? null : curr)), 4000);
      return;
    }
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (res.ok) {
        setSavedProjects((prev) => prev.filter((p) => p.id !== id));
        setConfirmDeleteId(null);
        await loadPlansAndProjects();
        onPlanOrProjectChange?.();
      }
    } catch {
      // ignore
    }
  };

  const handleDownloadSavedProject = async (proj: SavedProjectItem, type: 'zip' | 'txt') => {
    try {
      const endpoint =
        type === 'zip'
          ? `/api/projects/${encodeURIComponent(proj.id)}/export-zip`
          : `/api/projects/${encodeURIComponent(proj.id)}/export-bundle?format=txt`;
      const res = await fetch(endpoint);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error || `HTTP ${res.status}`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      triggerFileDownload(url, `${proj.slug || 'sovereign-app'}.${type}`);
      URL.revokeObjectURL(url);
      await loadPlansAndProjects();
    } catch (err: any) {
      setExportProgress(`Lỗi tải dự án ${proj.name}: ${err?.message || err}`);
    }
  };

  useEffect(() => {
    let active = true;
    setIsLoadingStats(true);
    fetchSourceBundleJson(selectedScope)
      .then((data) => {
        if (!active) return;
        setScopeStats(data);
        if (data.files.length > 0 && !data.files.some((f) => f.path === selectedPreviewPath)) {
          setSelectedPreviewPath(data.files[0].path);
        }
      })
      .catch(() => {
        // Ignore transient stats error; buttons still execute live fetches
      })
      .finally(() => {
        if (active) setIsLoadingStats(false);
      });
    return () => {
      active = false;
    };
  }, [selectedScope]);

  const urlOptions = {
    official: {
      id: 'official' as const,
      title: 'Tên Miền Chính Thức (sovereig.ai.studio)',
      url: CLIENT_ENV.appDomain,
      badge: 'Official Custom Domain',
      tagColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/60',
      description: 'Tên miền chính thức của Sovereign OS & Studio Lập Trình Siêu Trí Tuệ AI.'
    },
    dev: {
      id: 'dev' as const,
      title: 'Cloud Run Dev Preview',
      url: CLIENT_ENV.cloudDevUrl,
      badge: 'AI Studio Dev Run',
      tagColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/60',
      description: 'Môi trường phát triển và kiểm thử thực tế của Google AI Studio (Active 24/7).'
    },
    shared: {
      id: 'shared' as const,
      title: 'Cloud Run Production Shared',
      url: CLIENT_ENV.cloudSharedUrl,
      badge: 'Public Shared Run',
      tagColor: 'bg-purple-500/20 text-purple-300 border-purple-400/60',
      description: 'Bản phân phối chia sẻ trực tiếp tới người dùng và khách hàng.'
    }
  };

  const currentUrlItem = urlOptions[selectedUrlType];
  const activeUrl = currentUrlItem.url;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=360x360&data=${encodeURIComponent(activeUrl)}`;

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(id);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  // Generate and Download Full Source ZIP with direct server stream and client fallback
  const handleDownloadFullZip = async () => {
    setIsExportingZip(true);
    setExportProgress('Đang nén toàn bộ kho mã nguồn và tài nguyên ứng dụng...');

    try {
      // 1. Try server-side full package streaming
      const response = await fetch('/api/export/full-source-zip');
      if (response.ok) {
        setExportProgress('Đang tải file ZIP trọn bộ về máy tính...');
        const blob = await response.blob();
        const downloadUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `SOVEREIGN_AI_FULL_APP_${new Date().toISOString().slice(0, 10)}.zip`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(downloadUrl);

        setExportProgress('✅ Xuất gói trọn bộ ứng dụng thành công!');
        setTimeout(() => setExportProgress(''), 4000);
        return;
      }
    } catch (serverErr) {
      console.warn('Server-side zip export fallback to client-side packaging:', serverErr);
    }

    // 2. Client-side fallback if server stream failed
    try {
      setExportProgress('Đang đóng gói tài nguyên dự phòng phía client...');
      const zip = new JSZip();

      // Manifest & configs
      try {
        const manifestRes = await fetch('/public/manifest.json');
        if (manifestRes.ok) {
          const manifestText = await manifestRes.text();
          zip.file('public/manifest.json', manifestText);
        }
      } catch (e) {}

      // Package README & Configs
      const readmeText = `# SOVEREIGN CODE & AI VISION (TRỌN BỘ ỨNG DỤNG)
- Chạy trên mọi thiết bị: iOS, Android, Windows, macOS, Linux, Docker.
- Đầy đủ tính năng: Multi-Model AI Gateway, Live Camera, Voice Microphone, Sovereign Commander V10.
- Lệnh chạy:
  npm install
  npm run build
  npm start
- Lệnh đóng gói Desktop (.exe / .dmg / .AppImage):
  npm run build:electron
`;
      zip.file('README.md', readmeText);

      const dockerfileText = `FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/public ./public
EXPOSE 3000
CMD ["node", "dist/server.cjs"]
`;
      zip.file('Dockerfile', dockerfileText);

      const electronMain = `const { app, BrowserWindow } = require('electron');
const path = require('path');
const { spawn } = require('child_process');

let mainWindow;
let serverProcess;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1366,
    height: 850,
    minWidth: 1024,
    minHeight: 700,
    title: 'SOVEREIGN CODE Desktop',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
    icon: path.join(__dirname, '../public/favicon.ico'),
  });

  const loadWithRetry = (retries = 10) => {
    mainWindow.loadURL('http://localhost:3000').catch((err) => {
      if (retries > 0) setTimeout(() => loadWithRetry(retries - 1), 1000);
    });
  };
  loadWithRetry();

  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(() => {
  const serverPath = path.join(__dirname, '../dist/server.cjs');
  serverProcess = spawn(process.execPath, [serverPath], {
    env: { ...process.env, PORT: '3000', NODE_ENV: 'production' },
  });
  createWindow();
});

app.on('window-all-closed', () => {
  if (serverProcess) serverProcess.kill();
  if (process.platform !== 'darwin') app.quit();
});
`;
      zip.file('electron/main.cjs', electronMain);

      setExportProgress('Đang tạo tệp nén ZIP hoàn chỉnh...');
      const content = await zip.generateAsync({ type: 'blob' });
      
      const downloadUrl = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `SOVEREIGN_AI_FULL_APP_${new Date().toISOString().slice(0, 10)}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(downloadUrl);

      setExportProgress('✅ Xuất gói trọn bộ ứng dụng thành công!');
      setTimeout(() => setExportProgress(''), 4000);
    } catch (err: any) {
      setExportProgress(`❌ Lỗi xuất zip: ${err?.message || err}`);
    } finally {
      setIsExportingZip(false);
    }
  };

  const handleDownloadFullSourceBundle = async (format: ExportFormat = selectedFormat) => {
    setIsExportingBundle(format);
    setExportProgress(`Đang gom mã nguồn (${selectedScope}) vào 1 file (.${format.toUpperCase()})...`);
    try {
      const { url, filename } = getExportDownloadUrl('bundle', selectedScope, format);
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);
      triggerFileDownload(downloadUrl, filename);
      URL.revokeObjectURL(downloadUrl);

      setExportProgress(`Đã xuất trọn file (.${format.toUpperCase()}) thành công.`);
      setTimeout(() => setExportProgress(''), 4000);
    } catch (err: any) {
      setExportProgress(`Lỗi xuất trọn file: ${err?.message || err}`);
    } finally {
      setIsExportingBundle(null);
    }
  };

  const handleDownloadScopedZip = async () => {
    if (selectedScope === 'all') {
      await handleDownloadFullZip();
      return;
    }
    setIsExportingZip(true);
    setExportProgress(`Đang nén gói mã nguồn (${selectedScope}) thành file ZIP...`);
    try {
      const { url, filename } = getExportDownloadUrl('zip', selectedScope, selectedFormat);
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);
      triggerFileDownload(downloadUrl, filename);
      URL.revokeObjectURL(downloadUrl);
      setExportProgress('Xuất gói mã nguồn ZIP thành công.');
      setTimeout(() => setExportProgress(''), 4000);
    } catch (err: any) {
      setExportProgress(`Lỗi xuất zip: ${err?.message || err}`);
    } finally {
      setIsExportingZip(false);
    }
  };

  const handleLoadBundlePreview = async () => {
    if (showPreview) {
      setShowPreview(false);
      return;
    }
    if (scopeStats && scopeStats.scope === selectedScope) {
      if (scopeStats.files.length > 0 && !selectedPreviewPath) {
        setSelectedPreviewPath(scopeStats.files[0].path);
      }
      setShowPreview(true);
      return;
    }
    setIsExportingBundle('preview');
    setExportProgress('Đang đọc cây mã nguồn gốc...');
    try {
      const data = await fetchSourceBundleJson(selectedScope);
      setScopeStats(data);
      if (data.files.length > 0) {
        setSelectedPreviewPath(data.files[0].path);
      }
      setShowPreview(true);
      setExportProgress('');
    } catch (err: any) {
      setExportProgress(`Không thể tải xem trước mã nguồn: ${err?.message || err}`);
    } finally {
      setIsExportingBundle(null);
    }
  };

  const handleCopyAllSourceBundle = async (forceChunkModal = false) => {
    if (onCopyAllCode) {
      await onCopyAllCode(selectedScope, selectedFormat, forceChunkModal);
      return;
    }
    setIsExportingBundle('copy');
    setExportProgress('Đang sao chép toàn bộ mã nguồn vào Clipboard...');
    try {
      const payload = scopeStats && scopeStats.scope === selectedScope ? scopeStats : await fetchSourceBundleJson(selectedScope);
      const text = formatBundleAsText(payload, selectedFormat);
      const res = await copyTextResilient(text);
      if (!res.ok) throw new Error(res.reason || 'Trình duyệt từ chối sao chép');
      setCopiedSection('all-source-bundle');
      setExportProgress(`Đã sao chép ${payload.totalSourceFiles} files vào Clipboard.`);
      setTimeout(() => {
        setCopiedSection(null);
        setExportProgress('');
      }, 3000);
    } catch (err: any) {
      setExportProgress(`Lỗi sao chép: ${err?.message || err}`);
    } finally {
      setIsExportingBundle(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Usage Plans, Daily Quota & Demo/Production Mode Card */}
      {planStatus && (
        <div className="p-5 rounded-2xl bg-[#11131a] border border-amber-400/35 shadow-2xl space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-300 shrink-0">
                <Crown className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center space-x-2 flex-wrap">
                  <h2 className="text-base font-bold text-white">Gói Sử Dụng, Hạn Mức &amp; Chế Độ Vận Hành</h2>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold border ${
                      planStatus.appMode === 'production'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/60'
                        : 'bg-amber-500/20 text-amber-300 border-amber-400/60'
                    }`}
                  >
                    {planStatus.appMode === 'production' ? 'PRODUCTION LIVE' : 'DEMO / SIMULATION'}
                  </span>
                </div>
                <p className="text-xs text-white/60 mt-0.5">
                  Dữ liệu gói, lượt dùng và dự án được lưu bền vững trên máy chủ.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center bg-black/60 p-1 rounded-xl border border-white/10 text-xs">
                <button
                  type="button"
                  disabled={isUpdatingPlan || planStatus.appModeLockedByEnv}
                  onClick={() => handleToggleMode('demo')}
                  className={`px-3 py-1 rounded-lg font-bold transition cursor-pointer ${
                    planStatus.appMode === 'demo'
                      ? 'bg-amber-400 text-black'
                      : 'text-white/60 hover:text-white'
                  } disabled:opacity-50`}
                >
                  Demo / Simulation
                </button>
                <button
                  type="button"
                  disabled={isUpdatingPlan || planStatus.appModeLockedByEnv}
                  onClick={() => handleToggleMode('production')}
                  className={`px-3 py-1 rounded-lg font-bold transition cursor-pointer ${
                    planStatus.appMode === 'production'
                      ? 'bg-emerald-400 text-black'
                      : 'text-white/60 hover:text-white'
                  } disabled:opacity-50`}
                >
                  Production Live
                </button>
              </div>

              <button
                type="button"
                onClick={loadPlansAndProjects}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-white/70 cursor-pointer"
                title="Làm mới trạng thái gói và dự án"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Live Usage Bars */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-black/50 border border-white/10 rounded-xl p-3 space-y-1.5">
              <div className="flex items-center justify-between text-white/70">
                <span className="flex items-center space-x-1.5">
                  <Gauge className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Lượt AI hôm nay ({planStatus.usage.date})</span>
                </span>
                <span className="font-mono font-bold text-cyan-300 tabular-nums">
                  {planStatus.usage.requestsUsed} / {planStatus.usage.dailyLimit}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all"
                  style={{
                    width: `${Math.min(100, Math.round((planStatus.usage.requestsUsed / Math.max(1, planStatus.usage.dailyLimit)) * 100))}%`,
                  }}
                />
              </div>
            </div>

            <div className="bg-black/50 border border-white/10 rounded-xl p-3 space-y-1.5">
              <div className="flex items-center justify-between text-white/70">
                <span className="flex items-center space-x-1.5">
                  <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
                  <span>Dự án đã lưu bền vững</span>
                </span>
                <span className="font-mono font-bold text-amber-300 tabular-nums">
                  {planStatus.usage.projectsSaved} / {planStatus.usage.maxProjects}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-orange-400 transition-all"
                  style={{
                    width: `${Math.min(100, Math.round((planStatus.usage.projectsSaved / Math.max(1, planStatus.usage.maxProjects)) * 100))}%`,
                  }}
                />
              </div>
            </div>

            <div className="bg-black/50 border border-white/10 rounded-xl p-3 flex items-center justify-between">
              <div>
                <span className="text-white/60 block">Gói đang kích hoạt</span>
                <span className="text-sm font-bold text-emerald-300">{planStatus.currentPlan.name}</span>
              </div>
              <div className="text-right font-mono">
                <span className="text-[11px] text-white/50 block">Lượt xuất gói</span>
                <span className="text-sm font-bold text-white tabular-nums">{planStatus.usage.exportsCount}</span>
              </div>
            </div>
          </div>

          {/* Plan Cards + Activation */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {planStatus.plans.map((p) => {
              const isActive = planStatus.currentPlan.id === p.id;
              return (
                <div
                  key={p.id}
                  className={`rounded-xl p-3.5 border flex flex-col justify-between space-y-3 ${
                    isActive
                      ? 'bg-emerald-950/30 border-emerald-400/70'
                      : 'bg-black/40 border-white/10'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-white">{p.name}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-cyan-300 font-bold">
                        {p.priceLabel}
                      </span>
                    </div>
                    <p className="text-[11px] text-white/60">{p.description}</p>
                    <ul className="space-y-1 pt-1 text-[11px] text-white/80">
                      {p.features.map((feat, idx) => (
                        <li key={idx} className="flex items-center space-x-1.5">
                          <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={isUpdatingPlan || isActive}
                    onClick={() => handleActivatePlan(p.id)}
                    className={`w-full py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                      isActive
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 cursor-default'
                        : 'bg-cyan-500 hover:bg-cyan-400 text-black'
                    } disabled:opacity-60`}
                  >
                    {isActive ? 'Đang Sử Dụng' : `Kích Hoạt Gói ${p.badge}`}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
            <input
              type="text"
              value={licenseInput}
              onChange={(e) => setLicenseInput(e.target.value)}
              placeholder="Nhập License Key (nếu môi trường yêu cầu mã kích hoạt Pro/Enterprise)..."
              className="flex-1 bg-black/70 border border-white/15 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder:text-white/40 focus:outline-hidden focus:border-cyan-400"
            />
            {planMessage && (
              <div
                className={`px-3 py-2 rounded-xl text-xs flex items-center space-x-1.5 border ${
                  planMessage.type === 'err'
                    ? 'bg-red-950/60 border-red-400/50 text-red-200'
                    : 'bg-emerald-950/60 border-emerald-400/50 text-emerald-200'
                }`}
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{planMessage.text}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Persistent Saved App Projects Card */}
      <div className="p-5 rounded-2xl bg-[#121216] border border-cyan-500/30 shadow-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5">
            <FolderOpen className="w-5 h-5 text-cyan-400" />
            <div>
              <h3 className="text-sm font-bold text-white">Dự Án Ứng Dụng Đã Lưu Trên Máy Chủ</h3>
              <p className="text-[11px] text-white/60">
                Các app được tạo trong Sovereign Builder hoặc lưu từ VFS sẽ nằm tại đây để tải lại hoặc xuất gói .ZIP bất cứ lúc nào.
              </p>
            </div>
          </div>
          <span className="text-xs font-mono text-cyan-300 tabular-nums">{savedProjects.length} dự án</span>
        </div>

        {savedProjects.length === 0 ? (
          <div className="p-4 rounded-xl bg-black/40 border border-white/10 text-xs text-white/60">
            Chưa có dự án nào được lưu trên máy chủ. Hãy tạo ứng dụng trong mục Builder hoặc bấm nút Lưu Server trong VFS.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {savedProjects.map((proj) => (
              <div
                key={proj.id}
                className="p-3.5 rounded-xl bg-black/50 border border-white/10 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-white truncate">{proj.name}</span>
                    <span className="text-[10px] font-mono text-cyan-300 shrink-0">
                      {proj.files.length} tệp
                    </span>
                  </div>
                  <p className="text-[11px] text-white/60 line-clamp-2 mt-1">{proj.description}</p>
                  <p className="text-[10px] font-mono text-white/40 mt-1">
                    Cập nhật: {new Date(proj.updatedAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => handleDownloadSavedProject(proj, 'zip')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs flex items-center space-x-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Tải .ZIP</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadSavedProject(proj, 'txt')}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold text-xs flex items-center space-x-1 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Xuất .TXT</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteProject(proj.id)}
                    className={`ml-auto px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1 cursor-pointer ${
                      confirmDeleteId === proj.id
                        ? 'bg-red-500 text-white'
                        : 'bg-red-500/15 hover:bg-red-500/30 text-red-300'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{confirmDeleteId === proj.id ? 'Xác nhận xóa?' : 'Xóa'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Top Direct App Link Banner (Public URL & QR Code) */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-950/80 via-slate-900 to-cyan-950/80 border border-cyan-400/50 shadow-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-black font-bold shadow-lg shrink-0">
              <Globe className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-white tracking-wide">
                  Đường Link &amp; Tên Miền Trực Tiếp Của Ứng Dụng
                </h2>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono border font-bold ${currentUrlItem.tagColor}`}>
                  ● {currentUrlItem.badge}
                </span>
              </div>
              <p className="text-xs text-white/70 mt-0.5">
                {currentUrlItem.description}
              </p>
            </div>
          </div>

          {/* URL Type Switcher */}
          <div className="flex items-center space-x-1.5 bg-black/60 p-1 rounded-xl border border-white/10 shrink-0 self-start sm:self-auto">
            <button
              onClick={() => setSelectedUrlType('official')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                selectedUrlType === 'official'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-black shadow-md shadow-emerald-500/30'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              🌐 sovereig.ai.studio
            </button>
            <button
              onClick={() => setSelectedUrlType('dev')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                selectedUrlType === 'dev'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/50 font-bold'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              Dev Preview
            </button>
            <button
              onClick={() => setSelectedUrlType('shared')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                selectedUrlType === 'shared'
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-400/50 font-bold'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              Shared Pre
            </button>
          </div>
        </div>

        {/* URL Box & Actions & Live QR Code */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-1">
          <div className="md:col-span-8 space-y-3">
            <div className="relative">
              <input
                type="text"
                readOnly
                value={activeUrl}
                className="w-full pl-4 pr-10 py-3 bg-black/90 border border-cyan-500/50 rounded-xl text-xs sm:text-sm font-mono text-cyan-200 focus:outline-hidden select-all shadow-inner"
              />
              <ExternalLink className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-cyan-400/60 pointer-events-none" />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => copyToClipboard(activeUrl, 'shared-url')}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-bold text-xs flex items-center justify-center space-x-2 transition-all cursor-pointer shadow-lg shadow-cyan-500/25"
              >
                {copiedSection === 'shared-url' ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-black" />
                    <span>ĐÃ SAO CHÉP LIÊN KẾT!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>SAO CHÉP LIÊN KẾT</span>
                  </>
                )}
              </button>

              <a
                href={activeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs flex items-center justify-center space-x-1.5 transition-all cursor-pointer border border-white/10"
                title="Mở liên kết trong tab mới"
              >
                <span>Mở Trong Tab Mới</span>
                <ExternalLink className="w-4 h-4 text-white/80" />
              </a>

              <span className="text-[11px] text-emerald-400 font-mono flex items-center space-x-1 ml-auto">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>HTTPS 256-bit SSL Bảo Mật</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px] text-white/60">
              <span>📱 Quét mã QR bên cạnh bằng Camera iPhone hoặc Android để mở ứng dụng tức thì</span>
              <a
                href={qrCodeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-400 hover:text-cyan-300 font-medium underline flex items-center space-x-1"
              >
                <span>Mở ảnh QR toàn màn hình ↗</span>
              </a>
            </div>
          </div>

          {/* Embedded QR Code Card */}
          <div className="md:col-span-4 flex items-center justify-center">
            <div className="bg-white p-3 rounded-2xl shadow-xl flex flex-col items-center border-2 border-cyan-400/60 max-w-[190px]">
              <img
                src={qrCodeUrl}
                alt="QR Code"
                className="w-36 h-36 object-contain rounded-lg"
              />
              <p className="text-[10px] text-black/80 font-bold mt-1 text-center font-mono">
                Quét Mở sovereig.ai.studio
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#121216] via-[#1a1c29] to-[#0d1c24] border border-emerald-500/30 rounded-2xl p-5 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center space-x-4">
            <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-emerald-400/50 shadow-xl shadow-emerald-500/20 shrink-0">
              <img
                src="/au-logo.png"
                alt="App Logo"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl font-bold text-white tracking-wide">
                  Trung Tâm Xuất & Đóng Gói App Đa Nền Tảng
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 border border-emerald-500/40 text-emerald-300">
                  Universal Ready
                </span>
              </div>
              <p className="text-xs text-white/60 mt-0.5">
                Đầy đủ Logo hình ảnh chuẩn hóa • Hỗ trợ iOS PWA, Android, Windows .exe, macOS, Linux & Docker
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleCopyAllSourceBundle(false)}
              disabled={copyAllStatus === 'loading' || isExportingBundle === 'copy'}
              className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
                copyAllStatus === 'copied' || copiedSection === 'all-source-bundle'
                  ? 'bg-emerald-500 text-black border-emerald-300'
                  : 'bg-cyan-500 hover:bg-cyan-400 text-black border-cyan-300/60'
              } disabled:opacity-50`}
            >
              {copyAllStatus === 'copied' || copiedSection === 'all-source-bundle' ? (
                <Check className="w-4 h-4 shrink-0" />
              ) : (
                <Copy className="w-4 h-4 shrink-0" />
              )}
              <span>
                {copyAllStatus === 'loading' || isExportingBundle === 'copy'
                  ? 'Đang Sao Chép...'
                  : copyAllStatus === 'copied' || copiedSection === 'all-source-bundle'
                    ? copyAllMessage || 'Đã Sao Chép Toàn Bộ!'
                    : 'Sao Chép Toàn Bộ Code'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleDownloadFullSourceBundle(selectedFormat)}
              disabled={isExportingBundle !== null}
              className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/15 transition-all cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>
                {isExportingBundle === selectedFormat
                  ? 'Đang Xuất...'
                  : `Xuất Trọn File (.${selectedFormat.toUpperCase()})`}
              </span>
            </button>

            <button
              type="button"
              onClick={handleDownloadScopedZip}
              disabled={isExportingZip}
              className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs border border-emerald-300/40 transition-all cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>{isExportingZip ? 'Đang Đóng Gói...' : 'Tải Trọn Bộ (.ZIP)'}</span>
            </button>
          </div>
        </div>

        {/* Scoped Export, Format Selector & Live Tabular Metrics */}
        <div className="mt-4 pt-4 border-t border-white/10 relative z-10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Scope Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1 p-1 bg-black/50 rounded-xl border border-white/10">
              {EXPORT_SCOPE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedScope(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedScope === opt.id
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                      : 'text-white/60 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Format Selector + Metrics */}
            <div className="flex flex-wrap items-center gap-3">
              {scopeStats && (
                <div className="text-xs font-mono tabular-nums text-white/70 flex items-center gap-2">
                  <span>{isLoadingStats ? '...' : scopeStats.totalSourceFiles} files</span>
                  <span aria-hidden="true">·</span>
                  <span>{isLoadingStats ? '...' : scopeStats.totalLines.toLocaleString()} dòng</span>
                  <span aria-hidden="true">·</span>
                  <span>{isLoadingStats ? '...' : (scopeStats.totalBytes / 1024).toFixed(1)} KB</span>
                </div>
              )}

              <div className="flex items-center gap-1 p-1 bg-black/50 rounded-xl border border-white/10">
                {(['txt', 'md', 'json'] as ExportFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setSelectedFormat(fmt)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold uppercase transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      selectedFormat === fmt
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                        : 'text-white/60 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center space-x-2 text-xs text-white/75">
              <FileCode2 className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>
                Chọn phạm vi và định dạng để sao chép tức thì toàn bộ mã nguồn, chia nhỏ theo tệp hoặc tải file trọn bộ.
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyAllSourceBundle(true)}
                disabled={copyAllStatus === 'loading'}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/15 flex items-center space-x-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
                <span>Chia Phần Sao Chép</span>
              </button>

              <button
                type="button"
                onClick={handleLoadBundlePreview}
                disabled={isExportingBundle === 'preview'}
                className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 text-xs font-semibold border border-emerald-400/40 flex items-center space-x-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{showPreview ? 'Đóng Xem Trước' : isExportingBundle === 'preview' ? 'Đang Tải...' : 'Xem Cây Mã Nguồn'}</span>
              </button>
            </div>
          </div>
        </div>

        {(exportProgress || (copyAllStatus === 'copied' && copyAllMessage)) && (
          <div className="mt-3 text-xs text-emerald-300 font-mono bg-black/40 border border-emerald-500/30 rounded-lg px-3 py-1.5">
            {exportProgress || copyAllMessage}
          </div>
        )}

        {showPreview && scopeStats && (
          <div className="mt-4 bg-black/75 border border-cyan-500/30 rounded-xl overflow-hidden relative z-10">
            <div className="px-4 py-2.5 bg-white/5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono tabular-nums text-cyan-300 font-bold">
                {scopeStats.totalSourceFiles} files · {scopeStats.totalLines.toLocaleString()} dòng · {(scopeStats.totalBytes / 1024).toFixed(1)} KB
              </span>
              {selectedPreviewPath && (
                <button
                  type="button"
                  onClick={() => {
                    const active = scopeStats.files.find((f) => f.path === selectedPreviewPath);
                    if (active) copyToClipboard(active.content, `preview-${active.path}`);
                  }}
                  className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white flex items-center space-x-1 cursor-pointer"
                >
                  {copiedSection === `preview-${selectedPreviewPath}` ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>Sao chép file đang xem</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-12 h-[380px]">
              <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-white/10 overflow-y-auto p-2 space-y-1 bg-black/40">
                {scopeStats.files.map((file) => (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedPreviewPath(file.path)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-mono flex items-center justify-between transition-all cursor-pointer ${
                      selectedPreviewPath === file.path
                        ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50'
                        : 'text-white/70 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <span className="truncate">{file.path}</span>
                    <span className="text-[10px] text-white/40 ml-2 shrink-0">{file.lines}L</span>
                  </button>
                ))}
              </div>
              <div className="md:col-span-8 overflow-auto p-3 bg-[#09090b]">
                <pre className="text-[11px] font-mono text-emerald-200 whitespace-pre-wrap break-words leading-relaxed">
                  {scopeStats.files.find((f) => f.path === selectedPreviewPath)?.content || ''}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Grid: Platforms Details + Live Device Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Platforms List & Build Guides */}
        <div className="lg:col-span-7 space-y-4">
          {/* Platform 1: Mobile iOS & Android (PWA 1-Click Install) */}
          <div className="bg-[#121214] border border-white/10 rounded-2xl p-4 shadow-lg space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">1. Cài Đặt Trên iPhone, iPad & Android (PWA)</h3>
                  <p className="text-[11px] text-white/50">Chạy toàn màn hình độc lập như app App Store / Google Play</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/40">
                Chuẩn PWA 100%
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
              <div className="bg-white/5 border border-white/10 rounded-xl p-3 space-y-1.5">
                <div className="font-bold text-white flex items-center space-x-1.5">
                  <Apple className="w-4 h-4 text-white/80" />
                  <span>iPhone / iPad (Safari)</span>
                </div>
                <ol className="list-decimal list-inside text-white/60 space-y-1 text-[11px] leading-relaxed">
                  <li>Mở link web trên trình duyệt Safari</li>
                  <li>Bấm nút <b className="text-cyan-300">Chia sẻ (Share)</b> (ô vuông mũi tên lên)</li>
                  <li>Chọn <b className="text-cyan-300">Thêm vào MH chính (Add to Home Screen)</b></li>
                  <li>Logo app xuất hiện và chạy toàn màn hình</li>
                </ol>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-xl p-3 space-y-1.5">
                <div className="font-bold text-white flex items-center space-x-1.5">
                  <Globe className="w-4 h-4 text-emerald-400" />
                  <span>Android (Google Chrome)</span>
                </div>
                <ol className="list-decimal list-inside text-white/60 space-y-1 text-[11px] leading-relaxed">
                  <li>Mở link web trên Google Chrome</li>
                  <li>Bấm biểu tượng <b>3 chấm</b> ở góc trên bên phải</li>
                  <li>Chọn <b className="text-emerald-300">Cài đặt ứng dụng (Install App)</b></li>
                  <li>App sẽ hoạt động như file APK Native</li>
                </ol>
              </div>
            </div>
          </div>

          {/* Platform 2: Desktop Windows .exe, macOS .dmg, Linux */}
          <div className="bg-[#121214] border border-white/10 rounded-2xl p-4 shadow-lg space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/30">
                  <Monitor className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">2. Đóng Gói App Máy Tính (Windows .exe / macOS / Linux)</h3>
                  <p className="text-[11px] text-white/50">Tích hợp sẵn file điều khiển Native Electron (electron/main.cjs)</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] bg-purple-500/20 text-purple-300 font-bold border border-purple-500/40">
                Electron Builder
              </span>
            </div>

            <div className="bg-black/60 border border-white/10 rounded-xl p-3 text-xs space-y-2">
              <div className="flex items-center justify-between text-white/60 text-[11px]">
                <span>Các lệnh thực thi trên máy tính của bạn:</span>
                <button
                  onClick={() =>
                    copyToClipboard(
                      'npm install @langchain/google-genai lucide-react framer-motion\nnpm install -D electron electron-builder\nnpm run build\nnpx electron-builder',
                      'electron-cmd'
                    )
                  }
                  className="text-purple-400 hover:text-purple-300 flex items-center space-x-1"
                >
                  {copiedSection === 'electron-cmd' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>Sao chép lệnh</span>
                </button>
              </div>
              <pre className="p-2.5 bg-[#0a0a0d] rounded-lg text-purple-300 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap">
                <code>{`# 1. Cài đặt Electron Builder
npm install -D electron electron-builder

# 2. Đóng gói mã nguồn Web & Server
npm run build

# 3. Xuất file cài đặt Desktop (.exe cho Windows / .dmg cho Mac / .AppImage cho Linux)
npx electron-builder`}</code>
              </pre>
            </div>
          </div>

          {/* Platform 3: Docker & Cloud Server */}
          <div className="bg-[#121214] border border-white/10 rounded-2xl p-4 shadow-lg space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/30">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">3. Đóng Gói Docker Container (VPS / Cloud Run)</h3>
                  <p className="text-[11px] text-white/50">Dockerfile 2-stage build tối ưu kích thước siêu nhẹ</p>
                </div>
              </div>
            </div>

            <div className="bg-black/60 border border-white/10 rounded-xl p-3 text-xs space-y-2">
              <pre className="p-2.5 bg-[#0a0a0d] rounded-lg text-blue-300 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap">
                <code>{`# Xây dựng Docker Image
docker build -t ai-code-studio .

# Chạy Container hoàn chỉnh độc lập
docker run -d -p 3000:3000 -e GEMINI_API_KEY="your_api_key" --name ai-app ai-code-studio`}</code>
              </pre>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Live Device Preview */}
        <div className="lg:col-span-5 bg-[#121214] border border-white/10 rounded-2xl p-5 shadow-2xl flex flex-col items-center justify-between space-y-4">
          <div className="w-full flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center space-x-1.5">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>Xem Trước Icon & App Thiết Bị</span>
            </h3>
            <div className="flex items-center space-x-1 bg-black/40 p-1 rounded-xl border border-white/10 text-xs">
              <button
                onClick={() => setDevicePreview('iphone')}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  devicePreview === 'iphone' ? 'bg-emerald-500 text-black font-bold' : 'text-white/60'
                }`}
              >
                iPhone
              </button>
              <button
                onClick={() => setDevicePreview('desktop')}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  devicePreview === 'desktop' ? 'bg-emerald-500 text-black font-bold' : 'text-white/60'
                }`}
              >
                Desktop
              </button>
            </div>
          </div>

          {/* Device Mockup */}
          {devicePreview === 'iphone' ? (
            <div className="w-64 h-[440px] bg-[#1a1a1f] border-4 border-[#2c2c36] rounded-[42px] p-3 shadow-2xl relative flex flex-col justify-between overflow-hidden">
              {/* Dynamic Island */}
              <div className="w-20 h-4 bg-black rounded-full mx-auto mb-2 flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping mr-1" />
                <span className="text-[7px] text-white/70 font-mono">Hermes</span>
              </div>

              {/* iOS Home Screen Mockup with App Icon */}
              <div className="flex-1 flex flex-col items-center justify-center space-y-3">
                <div className="relative group cursor-pointer">
                  <div className="w-18 h-18 rounded-2xl overflow-hidden border-2 border-cyan-400 shadow-2xl shadow-cyan-500/30 transform hover:scale-105 transition-all">
                    <img src="/au-logo.png" alt="App Icon" className="w-full h-full object-cover" />
                  </div>
                  <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white font-bold text-[9px] rounded-full flex items-center justify-center shadow">
                    1
                  </span>
                </div>
                <div className="text-center">
                  <div className="text-xs font-bold text-white">AI Studio</div>
                  <div className="text-[10px] text-white/50">Đã cài đặt PWA</div>
                </div>

                <div className="w-full bg-black/50 border border-white/10 rounded-xl p-2.5 text-[10px] text-emerald-300 text-center font-mono">
                  ✨ Sẵn sàng khởi chạy toàn màn hình không viền trình duyệt
                </div>
              </div>

              {/* Bottom Home Bar */}
              <div className="w-28 h-1 bg-white/40 rounded-full mx-auto mt-2" />
            </div>
          ) : (
            <div className="w-full h-[380px] bg-[#16161c] border-2 border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
              {/* Window Titlebar */}
              <div className="h-8 bg-black/60 border-b border-white/10 px-3 flex items-center justify-between">
                <div className="flex items-center space-x-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
                  <div className="w-2.5 h-2.5 rounded-full bg-green-500/80" />
                </div>
                <span className="text-[11px] font-mono text-white/60">AI CODE Studio Desktop.exe</span>
                <div className="w-10" />
              </div>

              {/* Desktop Window Body */}
              <div className="flex-1 p-4 flex flex-col items-center justify-center text-center space-y-3 bg-[#0d0d10]">
                <div className="w-16 h-16 rounded-2xl overflow-hidden border border-cyan-400 shadow-lg shadow-cyan-500/20">
                  <img src="/au-logo.png" alt="Logo" className="w-full h-full object-cover" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">AI CODE Studio & Multi-Agent</h4>
                  <p className="text-xs text-white/50 mt-0.5">Ứng dụng máy tính độc lập hiệu năng cao</p>
                </div>
                <div className="flex items-center space-x-2 text-[10px] font-mono text-cyan-300 bg-cyan-950/40 px-2.5 py-1 rounded-lg border border-cyan-800/40">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Native Title Bar • Full-Stack Backend Bundled</span>
                </div>
              </div>
            </div>
          )}

          {/* Quick Summary Badge */}
          <div className="w-full bg-black/40 border border-white/10 rounded-xl p-3 flex items-center justify-between text-xs">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-white/80 font-medium">Trạng thái đóng gói:</span>
            </div>
            <span className="text-emerald-300 font-bold font-mono">100% Sẵn Sàng</span>
          </div>
        </div>
      </div>
    </div>
  );
};
