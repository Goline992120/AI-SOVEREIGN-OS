import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TabType, PlaygroundConfig } from './types';
import { Header } from './components/Header';
import { PlaygroundTab } from './components/PlaygroundTab';
import { GeminiChatbotTab } from './components/GeminiChatbotTab';
import { WindowsScreenTab } from './components/WindowsScreenTab';
import { CodeStudioTab } from './components/CodeStudioTab';
import { QuickstartTab } from './components/QuickstartTab';
import { MigrationGuideTab } from './components/MigrationGuideTab';
import { PowerShellCmdTab } from './components/PowerShellCmdTab';
import { AiCapabilitiesTab } from './components/AiCapabilitiesTab';
import { AiAgentOrchestrator } from './components/AiAgentOrchestrator';
import { AiMasterOrchestratorTab } from './components/AiMasterOrchestratorTab';
import { AiHermesAgentTab } from './components/AiHermesAgentTab';
import { AiSuperIntelligenceTab } from './components/AiSuperIntelligenceTab';
import { AppExportTab } from './components/AppExportTab';
import { RunwayAgentTab } from './components/RunwayAgentTab';
import { VoiceInteractionTab } from './components/VoiceInteractionTab';
import { MetaAIFeatures } from './components/MetaAIFeatures';
import { UltimateDashboard } from './components/UltimateDashboard';
import { SovereignHudDashboard } from './components/SovereignHudDashboard';
import { MultimodalPipAssistantTab } from './components/MultimodalPipAssistantTab';
import { GoogleStudioTab } from './components/GoogleStudioTab';
import { IphoneAssistantWidget } from './components/IphoneAssistantWidget';
import { VerticalFeatureNavigation } from './components/VerticalFeatureNavigation';
import { AiGatewayStudio } from './components/AiGatewayStudio';
import { CommandPalette } from './components/CommandPalette';
import { SourceCopyFallbackModal } from './components/SourceCopyFallbackModal';
import {
  copyTextResilient,
  ExportFormat,
  ExportScope,
  fetchSourceBundleJson,
  formatBundleAsText,
  SourceBundlePayload,
} from './utils/sourceExport';
import { LayoutGrid, Flame } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('hud_dashboard');
  const [isVerticalNavOpen, setIsVerticalNavOpen] = useState<boolean>(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState<boolean>(false);
  const [apiStatus, setApiStatus] = useState<{
    ok: boolean;
    checking: boolean;
    hasKey: boolean;
    appMode?: 'demo' | 'production';
    planBadge?: string;
    planName?: string;
    requestsUsed?: number;
    dailyLimit?: number;
    projectsCount?: number;
  }>({ ok: false, checking: true, hasKey: false });
  const [copyAllStatus, setCopyAllStatus] = useState<'idle' | 'loading' | 'copied' | 'error'>('idle');
  const [copyAllMessage, setCopyAllMessage] = useState<string>('');
  const [fallbackModal, setFallbackModal] = useState<{
    isOpen: boolean;
    payload: SourceBundlePayload | null;
    format: ExportFormat;
    scope: ExportScope;
    reason?: string;
  }>({
    isOpen: false,
    payload: null,
    format: 'txt',
    scope: 'all',
  });

  const [playgroundConfig, setPlaygroundConfig] = useState<PlaygroundConfig>({
    task: 'text',
    model: 'gemini-3.7-flash',
    prompt: 'Viết một hàm Python ngắn gọn minh họa cách gọi SDK google-genai mới với mô hình Gemini 3.7 Flash.',
    systemInstruction: 'Bạn là chuyên gia lập trình kinh nghiệm, viết code Python ngắn gọn và tối ưu.',
    temperature: 0.7,
    topP: 0.95,
    responseMimeType: 'text/plain',
  });

  const checkHealth = async () => {
    setApiStatus((prev) => ({ ...prev, checking: true }));
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      setApiStatus({
        ok: data?.status === 'ok',
        hasKey: Boolean(data?.hasApiKey ?? data?.apiKeyConfigured),
        checking: false,
        appMode: data?.appMode === 'production' ? 'production' : 'demo',
        planBadge: data?.plan?.badge || 'STARTER',
        planName: data?.plan?.name || 'Free / Starter',
        requestsUsed: data?.usage?.requestsUsed ?? 0,
        dailyLimit: data?.usage?.dailyLimit ?? 25,
        projectsCount: data?.projectsCount ?? data?.usage?.projectsSaved ?? 0,
      });
    } catch (err) {
      setApiStatus({ ok: false, hasKey: false, checking: false });
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  // Global Keyboard Listener for Cmd+K / Ctrl+K
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const handleCopyAllCode = async (
    scope: ExportScope = 'all',
    format: ExportFormat = 'txt',
    forceChunkModal = false
  ) => {
    if (copyAllStatus === 'loading') return;
    setCopyAllStatus('loading');
    setCopyAllMessage('Đang gom mã nguồn...');
    try {
      const payload = await fetchSourceBundleJson(scope);
      if (forceChunkModal) {
        setFallbackModal({
          isOpen: true,
          payload,
          format,
          scope,
          reason: 'Chế độ sao chép từng phần: bạn có thể sao chép theo ranh giới tệp hoặc tải trọn file.',
        });
        setCopyAllStatus('idle');
        setCopyAllMessage('');
        return;
      }

      const fullText = formatBundleAsText(payload, format);
      const result = await copyTextResilient(fullText);
      if (result.ok) {
        setCopyAllStatus('copied');
        setCopyAllMessage(`Đã chép ${payload.totalSourceFiles} files`);
        setTimeout(() => {
          setCopyAllStatus('idle');
          setCopyAllMessage('');
        }, 3500);
      } else {
        setFallbackModal({
          isOpen: true,
          payload,
          format,
          scope,
          reason: result.reason,
        });
        setCopyAllStatus('idle');
        setCopyAllMessage('');
      }
    } catch (err: any) {
      setCopyAllStatus('error');
      setCopyAllMessage(err?.message || 'Lỗi sao chép mã nguồn');
      setTimeout(() => {
        setCopyAllStatus('idle');
        setCopyAllMessage('');
      }, 3500);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#e0e0e0] font-sans antialiased flex flex-col selection:bg-emerald-500/30 selection:text-emerald-300">
      {/* Top Bar Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        apiStatus={apiStatus}
        onRefreshHealth={checkHealth}
        onOpenVerticalMenu={() => setIsVerticalNavOpen(true)}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        onCopyAllCode={() => handleCopyAllCode('all', 'txt', false)}
        copyAllStatus={copyAllStatus}
        copyAllMessage={copyAllMessage}
      />

      {/* Global Command Palette (Cmd+K / Ctrl+K) */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onRefreshHealth={checkHealth}
        apiStatus={apiStatus}
        onCopyAllCode={() => handleCopyAllCode('all', 'txt', false)}
      />

      {/* Vertical Feature Navigation Drawer (Optimized for Mobile & Desktop) */}
      <VerticalFeatureNavigation
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isOpen={isVerticalNavOpen}
        onClose={() => setIsVerticalNavOpen(false)}
      />

      {/* Main Container */}
      {activeTab === 'hud_dashboard' ? (
        <main className="flex-1 w-full">
          <SovereignHudDashboard
            onOpenFullSuite={() => setActiveTab('ultimate_mode')}
            onOpenExporter={() => setActiveTab('app_exporter')}
            apiStatus={apiStatus}
            onRefreshHealth={checkHealth}
          />
        </main>
      ) : (
        <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.99 }}
              transition={{ duration: 0.22, ease: [0.25, 0.1, 0.25, 1] }}
            >
              {activeTab === 'ai_gateway' && (
                <AiGatewayStudio />
              )}

              {activeTab === 'ultimate_mode' && (
                <UltimateDashboard />
              )}

            {activeTab === 'google_studio' && (
              <GoogleStudioTab />
            )}

            {activeTab === 'meta_ai' && (
              <MetaAIFeatures />
            )}

            {activeTab === 'super_intelligence' && (
              <AiSuperIntelligenceTab
                onOpenCodeStudio={(code) => {
                  setPlaygroundConfig((prev) => ({ ...prev, prompt: code }));
                  setActiveTab('codestudio');
                }}
                onOpenAppExporter={() => setActiveTab('app_exporter')}
              />
            )}

            {activeTab === 'app_exporter' && (
              <AppExportTab
                onCopyAllCode={handleCopyAllCode}
                copyAllStatus={copyAllStatus}
                copyAllMessage={copyAllMessage}
                onPlanOrProjectChange={checkHealth}
              />
            )}

            {activeTab === 'voice_interaction' && (
              <VoiceInteractionTab onNavigateTab={(tab) => setActiveTab(tab as TabType)} />
            )}

            {activeTab === 'runway' && (
              <RunwayAgentTab />
            )}

            {activeTab === 'hermes' && (
              <AiHermesAgentTab />
            )}

            {activeTab === 'playground' && (
              <PlaygroundTab config={playgroundConfig} setConfig={setPlaygroundConfig} />
            )}

            {activeTab === 'pip_stream' && (
              <MultimodalPipAssistantTab />
            )}

            {activeTab === 'screen' && (
              <WindowsScreenTab />
            )}

            {activeTab === 'chatbot' && (
              <GeminiChatbotTab />
            )}

            {activeTab === 'codestudio' && (
              <CodeStudioTab config={playgroundConfig} />
            )}

            {activeTab === 'powershell' && (
              <PowerShellCmdTab />
            )}

            {activeTab === 'aifeatures' && (
              <AiCapabilitiesTab />
            )}

            {activeTab === 'orchestrator' && (
              <AiMasterOrchestratorTab />
            )}

            {activeTab === 'quickstart' && (
              <QuickstartTab />
            )}

            {activeTab === 'migration' && (
              <MigrationGuideTab />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
      )}

      {/* Chunked Copy & Fallback Modal */}
      <SourceCopyFallbackModal
        isOpen={fallbackModal.isOpen}
        onClose={() => setFallbackModal((prev) => ({ ...prev, isOpen: false }))}
        payload={fallbackModal.payload}
        format={fallbackModal.format}
        scope={fallbackModal.scope}
        fallbackReason={fallbackModal.reason}
      />

      {/* Floating iPhone Assistant Widget */}
      <IphoneAssistantWidget
        onSelectTab={setActiveTab}
        setActiveTab={setActiveTab}
        activeTab={activeTab}
        apiStatus={apiStatus}
        onRefreshHealth={checkHealth}
      />

      {/* Footer */}
      <footer className="border-t border-white/5 bg-[#0f0f0f] py-4 mt-8">
        <div className="max-w-7xl mx-auto px-4 text-center text-xs text-white/40 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-[#27c93f]"></span>
            <span>
              Google AI Studio • Unified <code className="font-mono text-emerald-400">google-genai</code> (Python) & <code className="font-mono text-cyan-400">@google/genai</code> (TS) Developer Studio
            </span>
          </div>
          <span className="text-[11px] text-white/30 font-mono">
            Model default: gemini-3.7-flash • Hermes Sovereign Core
          </span>
        </div>
      </footer>
    </div>
  );
}
