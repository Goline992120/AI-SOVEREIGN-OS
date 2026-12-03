import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TabType } from '../types';
import { 
  Search, 
  Command, 
  Sparkles, 
  Cpu, 
  Bot, 
  Terminal, 
  Code2, 
  Monitor, 
  Clapperboard, 
  Mic, 
  PictureInPicture, 
  ShieldCheck, 
  Flame, 
  Download, 
  RefreshCw, 
  Copy, 
  Check, 
  ExternalLink, 
  Zap, 
  Layers, 
  Play, 
  X, 
  ArrowRight,
  CornerDownLeft,
  Activity,
  Maximize2,
  Minimize2,
  HelpCircle,
  FileCode2,
  CheckCircle2,
  Send,
  Loader2
} from 'lucide-react';
import { ALL_FEATURES } from './VerticalFeatureNavigation';
import { FormattedAiText } from './FormattedAiText';
import { copyTextSafe, stripRawMarkdown } from '../utils/formatAiText';
import { FormattedAiText } from './FormattedAiText';
import { copyTextSafe, stripRawMarkdown } from '../utils/formatAiText';

export interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: TabType;
  onSelectTab: (tab: TabType) => void;
  onRefreshHealth?: () => void;
  apiStatus?: { ok: boolean; checking: boolean; hasKey: boolean };
  onCopyAllCode?: () => void;
}

type CommandCategory = 'all' | 'navigation' | 'ai_actions' | 'system';

interface CommandAction {
  id: string;
  title: string;
  description: string;
  category: 'navigation' | 'ai_actions' | 'system';
  badge?: string;
  badgeColor?: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  shortcut?: string;
  keywords: string[];
  run: () => void;
  isAiAction?: boolean;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  activeTab,
  onSelectTab,
  onRefreshHealth,
  apiStatus,
  onCopyAllCode,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [filterCategory, setFilterCategory] = useState<CommandCategory>('all');
  const [copiedLink, setCopiedLink] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Inline AI Query State (Ask Gemini 4 Argon inside palette)
  const [isInlineAiMode, setIsInlineAiMode] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiTps, setAiTps] = useState<number | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const selectedItemRef = useRef<HTMLButtonElement>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Build the complete Command Palette actions list
  const actions: CommandAction[] = useMemo(() => {
    const list: CommandAction[] = [];

    // --- 1. AI QUICK ACTIONS ---
    list.push({
      id: 'ai-quick-ask',
      title: 'Hỏi Nhanh Siêu Trí Tuệ Gemini 4 Argon',
      description: 'Mở khung hội thoại siêu tốc 0s độ trễ ngay trong Command Palette',
      category: 'ai_actions',
      badge: '0s LATENCY SSE',
      badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/80 shadow-[0_0_12px_#00ffff]',
      icon: Sparkles,
      iconColor: 'text-cyan-400 animate-pulse',
      shortcut: 'Tab / >',
      keywords: ['hỏi', 'chat', 'gemini', 'argon', 'ai', 'ask', 'prompt', 'quantum'],
      run: () => {
        setIsInlineAiMode(true);
        if (query.trim()) {
          setAiPrompt(query.trim());
          executeInlineAi(query.trim());
        }
      },
      isAiAction: true,
    });

    list.push({
      id: 'ai-security-audit',
      title: 'Quét & Rà Soát Lỗ Hổng Bảo Mật (AI Security Audit)',
      description: 'Chạy kiểm tra tự động mã nguồn, quyền hạn và kiến trúc hệ thống',
      category: 'ai_actions',
      badge: 'CYBER SHIELD',
      badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/80',
      icon: ShieldCheck,
      iconColor: 'text-emerald-400',
      shortcut: 'Audit',
      keywords: ['bảo mật', 'security', 'audit', 'lỗ hổng', 'quét', 'kiem tra', 'cyber'],
      run: () => {
        onSelectTab('orchestrator');
        showToast('🛡️ Đang mở AI Master Orchestrator để kiểm tra an ninh hệ thống...');
        onClose();
      },
      isAiAction: true,
    });

    list.push({
      id: 'ai-code-gen',
      title: 'Khởi Tạo & Biên Dịch Mã Nguồn (Code Studio IDE)',
      description: 'Mở trình soạn thảo mã nguồn IDE với công cụ tự động hoàn thiện Code AI',
      category: 'ai_actions',
      badge: 'TS / PYTHON SDK',
      badgeColor: 'bg-blue-500/20 text-blue-300 border-blue-400/80',
      icon: Code2,
      iconColor: 'text-blue-400',
      shortcut: 'IDE',
      keywords: ['code', 'mã nguồn', 'lập trình', 'typescript', 'python', 'ide', 'studio'],
      run: () => {
        onSelectTab('codestudio');
        onClose();
      },
      isAiAction: true,
    });

    list.push({
      id: 'ai-screen-vision',
      title: 'Chụp & Phân Tích Màn Hình Giao Diện (Vision to Code)',
      description: 'Biến ảnh chụp màn hình ứng dụng Windows thành mã nguồn HTML / TailwindCSS',
      category: 'ai_actions',
      badge: 'MULTIMODAL VISION',
      badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-400/80',
      icon: Monitor,
      iconColor: 'text-purple-400',
      shortcut: 'Vision',
      keywords: ['vision', 'màn hình', 'screen', 'ui', 'giao diện', 'ocr', 'multimodal'],
      run: () => {
        onSelectTab('screen');
        onClose();
      },
      isAiAction: true,
    });

    list.push({
      id: 'ai-runway-video',
      title: 'Tạo Video Nghệ Thuật với Runway Gen-3 Director Agent',
      description: 'Khởi chạy đạo diễn AI Runway Gen-3 tạo hoạt cảnh, hiệu ứng điện ảnh',
      category: 'ai_actions',
      badge: 'RUNWAY GEN-3',
      badgeColor: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-400/80',
      icon: Clapperboard,
      iconColor: 'text-fuchsia-400',
      shortcut: 'Video',
      keywords: ['runway', 'video', 'gen3', 'phim', 'director', 'clip', 'animation'],
      run: () => {
        onSelectTab('runway');
        onClose();
      },
      isAiAction: true,
    });

    list.push({
      id: 'ai-voice-realtime',
      title: 'Kích Hoạt Trợ Lý Đàm Thoại Giọng Nói (Real-time Voice)',
      description: 'Nhận diện giọng nói siêu nhạy STT và tổng hợp phản hồi giọng nói TTS tức thì',
      category: 'ai_actions',
      badge: 'VOICE STT/TTS',
      badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-400/80',
      icon: Mic,
      iconColor: 'text-amber-400',
      shortcut: 'Voice',
      keywords: ['voice', 'giọng nói', 'mic', 'audio', 'stt', 'tts', 'đàm thoại'],
      run: () => {
        onSelectTab('voice_interaction');
        onClose();
      },
      isAiAction: true,
    });

    list.push({
      id: 'ai-orchestrator-army',
      title: 'Khởi Động Đội Quân AI Đa Tác Nhân (5-Agent Workforce)',
      description: 'Điều phối Researcher, Architect, Engineer, QA và DevOps thực thi song song',
      category: 'ai_actions',
      badge: 'MULTI-AGENT',
      badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/80',
      icon: Layers,
      iconColor: 'text-indigo-400',
      shortcut: 'Army',
      keywords: ['army', 'đội ngũ', 'workforce', 'orchestrator', 'agents', 'đặc vụ'],
      run: () => {
        onSelectTab('orchestrator');
        onClose();
      },
      isAiAction: true,
    });

    // --- 2. SYSTEM & UTILITY ACTIONS ---
    if (onCopyAllCode) {
      list.push({
        id: 'sys-copy-all-code',
        title: 'Sao Chép Toàn Bộ Code Dự Án (1-Click Copy All)',
        description: 'Chép toàn bộ mã nguồn gốc vào clipboard (tự động chia phần nếu vượt giới hạn)',
        category: 'system',
        badge: 'COPY ALL',
        badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/80',
        icon: Copy,
        iconColor: 'text-emerald-400',
        shortcut: 'Copy',
        keywords: ['copy', 'sao chép', 'toàn bộ', 'code', 'mã nguồn', 'all', 'clipboard'],
        run: () => {
          onClose();
          onCopyAllCode();
        },
      });
    }

    list.push({
      id: 'sys-download-bundle',
      title: 'Xuất Mã Nguồn Gốc Trọn File (.TXT)',
      description: 'Gom toàn bộ mã nguồn gốc (Frontend, Server, Backend, Config) vào 1 file duy nhất',
      category: 'system',
      badge: 'SINGLE FILE',
      badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/80',
      icon: FileCode2,
      iconColor: 'text-cyan-400',
      shortcut: 'TXT',
      keywords: ['download', 'tải về', 'trọn file', 'mã nguồn gốc', 'export', 'source', 'bundle', 'txt'],
      run: () => {
        const a = document.createElement('a');
        a.href = '/api/export/full-source-bundle?format=txt&download=true';
        a.download = `SOVEREIGN_AI_FULL_SOURCE_${new Date().toISOString().slice(0, 10)}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showToast('📄 Đang tải mã nguồn gốc trọn file (.TXT)...');
        onClose();
      },
    });

    list.push({
      id: 'sys-download-zip',
      title: 'Tải Toàn Bộ Mã Nguồn Dự Án (Full Source ZIP)',
      description: 'Xuất toàn bộ mã nguồn Frontend, Backend FastAPI và Dockerfile thành file .zip',
      category: 'system',
      badge: 'EXPORT ZIP',
      badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/80',
      icon: Download,
      iconColor: 'text-emerald-400',
      shortcut: 'Zip',
      keywords: ['download', 'tải về', 'zip', 'mã nguồn', 'export', 'source', 'backup'],
      run: () => {
        const a = document.createElement('a');
        a.href = '/api/export/full-source-zip';
        a.download = `SOVEREIGN_AI_FULL_APP_${new Date().toISOString().slice(0, 10)}.zip`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showToast('📦 Đang tải file mã nguồn dự án SOVEREIGN_AI_FULL_APP.zip...');
        onClose();
      },
    });

    list.push({
      id: 'sys-copy-domain',
      title: 'Sao Chép Tên Miền Chính Thức (sovereig.ai.studio)',
      description: 'Lưu đường link tên miền chính thức vào bộ nhớ tạm (Clipboard)',
      category: 'system',
      badge: 'OFFICIAL DOMAIN',
      badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/80',
      icon: Copy,
      iconColor: 'text-cyan-400',
      shortcut: 'Copy',
      keywords: ['copy', 'sao chep', 'domain', 'ten mien', 'link', 'sovereig'],
      run: () => {
        navigator.clipboard.writeText('https://sovereig.ai.studio/');
        setCopiedLink(true);
        showToast('✅ Đã sao chép link https://sovereig.ai.studio/ vào clipboard!');
        setTimeout(() => setCopiedLink(false), 2000);
      },
    });

    list.push({
      id: 'sys-health-check',
      title: 'Kiểm Tra Trạng Thái & Độ Trễ API (Health Check)',
      description: 'Gửi gói tin ping kiểm tra kết nối tới Google GenAI API và máy chủ Cloud Run',
      category: 'system',
      badge: apiStatus?.ok ? 'ONLINE' : 'CONNECTING',
      badgeColor: apiStatus?.ok ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/80' : 'bg-amber-500/20 text-amber-300 border-amber-400/80',
      icon: RefreshCw,
      iconColor: 'text-emerald-400',
      shortcut: 'Ping',
      keywords: ['ping', 'health', 'kiểm tra', 'kết nối', 'trạng thái', 'api', 'server'],
      run: () => {
        onRefreshHealth?.();
        showToast('🔄 Đang kiểm tra sức khỏe hệ thống và API...');
      },
    });

    list.push({
      id: 'sys-fullscreen-toggle',
      title: 'Chuyển Đổi Chế Độ Toàn Màn Hình (Fullscreen Mode)',
      description: 'Phóng to không gian làm việc hoặc thu nhỏ về kích thước chuẩn',
      category: 'system',
      badge: 'DISPLAY',
      badgeColor: 'bg-white/10 text-white/80 border-white/20',
      icon: Maximize2,
      iconColor: 'text-white/80',
      shortcut: 'F11',
      keywords: ['fullscreen', 'toàn màn hình', 'mở rộng', 'phóng to', 'display'],
      run: () => {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
          showToast('🖥️ Đã bật chế độ Toàn Màn Hình (Fullscreen)');
        } else {
          document.exitFullscreen().catch(() => {});
          showToast('🖥️ Đã thoát chế độ Toàn Màn Hình');
        }
        onClose();
      },
    });

    // --- 3. ALL NAVIGATION TABS ---
    ALL_FEATURES.forEach((feat) => {
      list.push({
        id: `tab-${feat.id}`,
        title: feat.title,
        description: feat.description,
        category: 'navigation',
        badge: feat.shortName,
        badgeColor: feat.badgeColor,
        icon: feat.icon,
        iconColor: feat.iconColor,
        shortcut: activeTab === feat.id ? 'Đang Mở' : 'Chuyển Tab',
        keywords: [
          feat.id,
          feat.shortName.toLowerCase(),
          feat.title.toLowerCase(),
          feat.category.toLowerCase(),
          'tab',
          'chuyển',
          'mở',
        ],
        run: () => {
          onSelectTab(feat.id);
          onClose();
        },
      });
    });

    return list;
  }, [onSelectTab, onClose, onRefreshHealth, apiStatus, activeTab, query]);

  // Filter actions based on search query and selected category
  const filteredActions = useMemo(() => {
    let result = actions;

    if (filterCategory !== 'all') {
      result = result.filter((a) => a.category === filterCategory);
    }

    const q = query.trim().toLowerCase();
    if (!q) return result;

    return result.filter((a) => {
      const matchTitle = a.title.toLowerCase().includes(q);
      const matchDesc = a.description.toLowerCase().includes(q);
      const matchBadge = a.badge?.toLowerCase().includes(q);
      const matchKeywords = a.keywords.some((k) => k.includes(q));
      return matchTitle || matchDesc || matchBadge || matchKeywords;
    });
  }, [actions, query, filterCategory]);

  // Keep selected index within bounds
  useEffect(() => {
    setSelectedIndex(0);
  }, [query, filterCategory]);

  // Scroll active item into view
  useEffect(() => {
    if (selectedItemRef.current) {
      selectedItemRef.current.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth',
      });
    }
  }, [selectedIndex]);

  // Focus input on open & reset state
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setIsInlineAiMode(false);
      setAiPrompt('');
      setAiResponse('');
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Execute Inline AI with Gemini 4 Argon
  const executeInlineAi = async (promptText: string) => {
    if (!promptText.trim() || isAiLoading) return;
    setIsAiLoading(true);
    setAiResponse('');
    setAiTps(null);

    const startTime = Date.now();
    let tokenChunks = 0;

    try {
      const response = await fetch('/api/gemini/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: promptText,
          model: 'gemini-4-argon',
          systemInstruction:
            'Bạn là Gemini 4 Argon - Lõi Siêu Trí Tuệ Quantum Frontier. Hãy giải đáp cực kỳ nhanh, súc tích, chính xác và chuyên sâu bằng tiếng Việt.',
        }),
      });

      if (response.ok && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let accumulated = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const textChunk = decoder.decode(value, { stream: true });
          const lines = textChunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const dataPayload = line.slice(6).trim();
              if (dataPayload === '[DONE]') continue;
              try {
                const parsed = JSON.parse(dataPayload);
                if (parsed.text) {
                  accumulated += parsed.text;
                  tokenChunks++;
                  const elapsedSec = (Date.now() - startTime) / 1000;
                  if (elapsedSec > 0.4) {
                    setAiTps(Math.round((tokenChunks * 2.8) / elapsedSec));
                  }
                  setAiResponse(accumulated);
                }
              } catch (_) {
                if (dataPayload) {
                  accumulated += dataPayload;
                  setAiResponse(accumulated);
                }
              }
            }
          }
        }
      } else {
        // Fallback to /api/gemini/generate
        const res = await fetch('/api/gemini/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: promptText,
            model: 'gemini-4-argon',
          }),
        });
        const data = await res.json();
        setAiResponse(data.text || 'Hoàn tất phản hồi.');
      }
    } catch (err: any) {
      setAiResponse(`⚠️ Lỗi kết nối: ${err?.message || 'Không thể gửi câu hỏi'}`);
    } finally {
      setIsAiLoading(false);
    }
  };

  // Keyboard navigation handler
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isInlineAiMode) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setIsInlineAiMode(false);
        }
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredActions.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filteredActions.length) % Math.max(1, filteredActions.length));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const action = filteredActions[selectedIndex];
        if (action) {
          action.run();
        }
      } else if (e.key === 'Tab') {
        e.preventDefault();
        // Shortcut to switch to Gemini 4 Argon prompt mode
        setIsInlineAiMode(true);
        if (query.trim()) {
          setAiPrompt(query.trim());
          executeInlineAi(query.trim());
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredActions, selectedIndex, isInlineAiMode, query]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-14 sm:pt-20 px-3 sm:px-4">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/80 backdrop-blur-md transition-opacity"
      />

      {/* Palette Modal Box */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: -16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: -16 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className="relative w-full max-w-2xl bg-[#0f1117]/95 border border-cyan-500/40 rounded-2xl shadow-[0_0_50px_rgba(6,182,212,0.25)] backdrop-blur-2xl flex flex-col overflow-hidden text-stone-200"
      >
        {/* Toast Floating Notification */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute top-3 left-1/2 -translate-x-1/2 z-30 px-3 py-1.5 rounded-xl bg-cyan-950/90 border border-cyan-400 text-cyan-200 text-xs font-semibold shadow-[0_0_15px_rgba(6,182,212,0.4)] flex items-center space-x-2"
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
              <span>{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top Search Input Area */}
        <div className="flex items-center px-4 py-3.5 border-b border-white/10 bg-white/[0.02]">
          <Search className="w-5 h-5 text-cyan-400 mr-3 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isInlineAiMode
                ? 'Nhập câu hỏi gửi đến Gemini 4 Argon...'
                : 'Tìm tính năng, gõ để lọc tab, hoặc nhấn Tab để hỏi AI...'
            }
            className="w-full bg-transparent text-sm sm:text-base text-white placeholder-white/40 focus:outline-hidden font-medium"
          />

          {query && !isInlineAiMode && (
            <button
              onClick={() => setQuery('')}
              className="p-1 text-white/40 hover:text-white rounded-md cursor-pointer mr-2 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <div className="flex items-center space-x-1 shrink-0">
            <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-white/10 border border-white/15 rounded text-white/70">
              ESC
            </kbd>
          </div>
        </div>

        {/* Category Pill Filters */}
        {!isInlineAiMode && (
          <div className="flex items-center space-x-1.5 px-4 py-2 border-b border-white/5 bg-black/30 overflow-x-auto custom-scrollbar text-xs">
            <button
              onClick={() => setFilterCategory('all')}
              className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap ${
                filterCategory === 'all'
                  ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/60 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              Tất Cả ({actions.length})
            </button>
            <button
              onClick={() => setFilterCategory('ai_actions')}
              className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap flex items-center space-x-1 ${
                filterCategory === 'ai_actions'
                  ? 'bg-purple-500/25 text-purple-200 border border-purple-400/60 shadow-[0_0_10px_rgba(168,85,247,0.2)]'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              <Sparkles className="w-3 h-3 text-purple-400" />
              <span>Tác Vụ AI (7)</span>
            </button>
            <button
              onClick={() => setFilterCategory('navigation')}
              className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap flex items-center space-x-1 ${
                filterCategory === 'navigation'
                  ? 'bg-blue-500/25 text-blue-200 border border-blue-400/60 shadow-[0_0_10px_rgba(59,130,246,0.2)]'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              <Layers className="w-3 h-3 text-blue-400" />
              <span>Điều Hướng Tab (20)</span>
            </button>
            <button
              onClick={() => setFilterCategory('system')}
              className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap flex items-center space-x-1 ${
                filterCategory === 'system'
                  ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/60 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              <Cpu className="w-3 h-3 text-emerald-400" />
              <span>Hệ Thống (4)</span>
            </button>
          </div>
        )}

        {/* Content Area: Either Inline AI Mode OR Filtered Actions List */}
        {isInlineAiMode ? (
          <div className="p-4 flex flex-col space-y-4 max-h-[60vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping"></span>
                <span className="text-xs font-bold text-cyan-300 font-mono">
                  ⚛️ GEMINI 4 ARGON • LIVE STREAMING
                </span>
                {aiTps && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-400 font-mono border border-cyan-800">
                    {aiTps} tps
                  </span>
                )}
              </div>
              <button
                onClick={() => setIsInlineAiMode(false)}
                className="text-xs text-white/50 hover:text-white px-2 py-1 rounded bg-white/5 hover:bg-white/10 cursor-pointer transition-colors"
              >
                ← Quay lại danh sách
              </button>
            </div>

            {/* Prompt input for Gemini 4 Argon */}
            <div className="flex items-center space-x-2">
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    executeInlineAi(aiPrompt);
                  }
                }}
                placeholder="Nhập câu hỏi kỹ thuật, kiến trúc, code..."
                className="flex-1 bg-black/50 border border-cyan-500/40 rounded-xl px-3 py-2 text-sm text-white placeholder-white/40 focus:outline-hidden focus:border-cyan-400 font-medium"
              />
              <button
                onClick={() => executeInlineAi(aiPrompt)}
                disabled={isAiLoading || !aiPrompt.trim()}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-bold text-xs flex items-center space-x-1.5 cursor-pointer disabled:opacity-50 transition-all shadow-[0_0_12px_rgba(6,182,212,0.3)]"
              >
                {isAiLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Hỏi AI</span>
              </button>
            </div>

            {/* Streaming Output Box */}
            <div className="bg-black/60 border border-white/10 rounded-xl p-3.5 text-xs text-stone-200 min-h-[140px] max-h-[300px] overflow-y-auto leading-relaxed select-text">
              {aiResponse ? (
                <FormattedAiText text={aiResponse} />
              ) : isAiLoading ? (
                <div className="flex items-center space-x-2 text-cyan-400">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang xử lý yêu cầu qua Server Gemini Proxy...</span>
                </div>
              ) : (
                <span className="text-white/30 italic">
                  Nhập câu hỏi và nhấn &apos;Hỏi AI&apos; hoặc gõ phím Enter để gửi tới trợ lý Gemini.
                </span>
              )}
            </div>

            {/* Quick Actions for AI Response */}
            {aiResponse && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await copyTextSafe(stripRawMarkdown(aiResponse));
                      showToast(ok ? 'Đã sao chép phản hồi vào clipboard.' : 'Không thể truy cập clipboard.');
                    }}
                    className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/80 text-xs font-semibold cursor-pointer transition-colors"
                  >
                    <Copy className="w-3 h-3 text-cyan-400" />
                    <span>Sao chép</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTab('chatbot');
                      onClose();
                    }}
                    className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 text-xs font-bold border border-cyan-400/50 cursor-pointer transition-colors"
                  >
                    <Bot className="w-3 h-3" />
                    <span>Tiếp tục trong Chatbot</span>
                  </button>
                </div>
                <span className="text-[10px] text-white/40 font-mono">
                  Sovereign AI Studio • Server Proxy
                </span>
              </div>
            )}
          </div>
        ) : (
          <div
            ref={listRef}
            className="max-h-[60vh] overflow-y-auto p-2 space-y-1 custom-scrollbar"
          >
            {filteredActions.length === 0 ? (
              <div className="py-12 text-center text-white/40 space-y-3">
                <Search className="w-8 h-8 mx-auto text-white/20" />
                <p className="text-sm">Không tìm thấy tính năng nào khớp với "{query}"</p>
                <button
                  onClick={() => {
                    setIsInlineAiMode(true);
                    setAiPrompt(query);
                    executeInlineAi(query);
                  }}
                  className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-400/60 text-xs font-bold hover:bg-cyan-500/30 transition-all cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Hỏi Gemini 4 Argon về "{query}"</span>
                </button>
              </div>
            ) : (
              filteredActions.map((action, idx) => {
                const isSelected = idx === selectedIndex;
                const IconComponent = action.icon;

                return (
                  <button
                    key={action.id}
                    ref={isSelected ? selectedItemRef : null}
                    onClick={() => action.run()}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left transition-all cursor-pointer group ${
                      isSelected
                        ? 'bg-gradient-to-r from-cyan-500/20 via-blue-600/15 to-indigo-600/15 border border-cyan-400/60 shadow-[0_0_15px_rgba(6,182,212,0.18)]'
                        : 'hover:bg-white/[0.04] border border-transparent'
                    }`}
                  >
                    <div className="flex items-center space-x-3 min-w-0 pr-2">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-all ${
                          isSelected
                            ? 'bg-cyan-500/20 border-cyan-400/80 shadow-[0_0_10px_rgba(6,182,212,0.3)]'
                            : 'bg-white/5 border-white/10 group-hover:border-white/20'
                        }`}
                      >
                        <IconComponent className={`w-4 h-4 ${action.iconColor}`} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center space-x-2 flex-wrap">
                          <span
                            className={`text-xs sm:text-sm font-bold truncate transition-colors ${
                              isSelected ? 'text-cyan-200' : 'text-white'
                            }`}
                          >
                            {action.title}
                          </span>
                          {action.badge && (
                            <span
                              className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-bold border ${
                                action.badgeColor || 'bg-white/10 text-white/70 border-white/15'
                              }`}
                            >
                              {action.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-white/50 truncate mt-0.5">
                          {action.description}
                        </p>
                      </div>
                    </div>

                    {/* Right Shortcut / Indicator */}
                    <div className="flex items-center space-x-2 shrink-0">
                      {action.shortcut && (
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded border transition-colors ${
                            isSelected
                              ? 'bg-cyan-950/80 text-cyan-300 border-cyan-500/50'
                              : 'bg-black/40 text-white/40 border-white/10'
                          }`}
                        >
                          {action.shortcut}
                        </span>
                      )}
                      {isSelected && (
                        <CornerDownLeft className="w-3.5 h-3.5 text-cyan-400 animate-pulse hidden sm:block" />
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}

        {/* Footer with Keyboard Guidance */}
        <div className="px-4 py-2.5 bg-black/40 border-t border-white/10 flex items-center justify-between text-[11px] text-white/50">
          <div className="flex items-center space-x-3">
            <span className="flex items-center space-x-1">
              <kbd className="px-1 py-0.5 text-[9px] font-mono bg-white/10 border border-white/20 rounded text-white/80">
                ↑↓
              </kbd>
              <span>Điều hướng</span>
            </span>
            <span className="flex items-center space-x-1">
              <kbd className="px-1 py-0.5 text-[9px] font-mono bg-white/10 border border-white/20 rounded text-white/80">
                ↵
              </kbd>
              <span>Chọn</span>
            </span>
            <span className="flex items-center space-x-1 hidden sm:inline-flex">
              <kbd className="px-1 py-0.5 text-[9px] font-mono bg-white/10 border border-white/20 rounded text-white/80">
                Tab
              </kbd>
              <span>Hỏi Gemini 4 Argon</span>
            </span>
          </div>

          <div className="flex items-center space-x-1.5 font-mono text-[10px] text-cyan-400/80">
            <span>SOVEREIGN CODE</span>
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
            <span>Cmd+K</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
