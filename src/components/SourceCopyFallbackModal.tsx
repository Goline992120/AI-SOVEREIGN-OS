import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileText,
  Layers,
  X,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  buildFileBoundaryChunks,
  copyTextResilient,
  ExportFormat,
  ExportScope,
  getExportDownloadUrl,
  SourceBundlePayload,
  triggerFileDownload,
} from '../utils/sourceExport';

interface SourceCopyFallbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  payload: SourceBundlePayload | null;
  format: ExportFormat;
  scope: ExportScope;
  fallbackReason?: string;
}

export const SourceCopyFallbackModal: React.FC<SourceCopyFallbackModalProps> = ({
  isOpen,
  onClose,
  payload,
  format,
  scope,
  fallbackReason,
}) => {
  const [copiedChunkIndices, setCopiedChunkIndices] = useState<Set<number>>(new Set());
  const [expandedChunk, setExpandedChunk] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');

  const chunks = useMemo(() => {
    if (!payload) return [];
    return buildFileBoundaryChunks(payload, format, 250000);
  }, [payload, format]);

  useEffect(() => {
    setCopiedChunkIndices(new Set());
    setExpandedChunk(null);
    setStatusMessage('');
  }, [payload, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !payload) return null;

  const handleCopyChunk = async (chunkIndex: number, content: string) => {
    const result = await copyTextResilient(content);
    if (result.ok) {
      setCopiedChunkIndices((prev) => {
        const next = new Set(prev);
        next.add(chunkIndex);
        return next;
      });
      setStatusMessage(`Đã sao chép Phần ${chunkIndex}/${chunks.length} vào clipboard.`);
    } else {
      setExpandedChunk(chunkIndex);
      setStatusMessage(result.reason || 'Không thể sao chép tự động, vui lòng bôi đen nội dung bên dưới hoặc tải file.');
    }
  };

  const handleDownloadTxt = () => {
    const { url, filename } = getExportDownloadUrl('bundle', scope, format);
    triggerFileDownload(url, filename);
    setStatusMessage(`Đang tải xuống ${filename}...`);
  };

  const handleDownloadZip = () => {
    const { url, filename } = getExportDownloadUrl('zip', scope, format);
    triggerFileDownload(url, filename);
    setStatusMessage(`Đang tải xuống ${filename}...`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="source-fallback-modal-title"
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] bg-[#121214] border border-white/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <Layers className="w-5 h-5 text-cyan-400 shrink-0" />
              <h2 id="source-fallback-modal-title" className="text-base font-bold text-white">
                Sao Chép Mã Nguồn Theo Từng Phần &amp; Tải Trọn Bộ
              </h2>
            </div>
            <p className="text-xs text-white/70 font-mono tabular-nums">
              {payload.totalSourceFiles} files · {payload.totalLines.toLocaleString()} dòng · {(payload.totalBytes / 1024).toFixed(1)} KB · Định dạng {format.toUpperCase()}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Đóng cửa sổ"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Fallback notice + 1-click download actions */}
        <div className="px-5 py-3.5 bg-[#0c0c0f] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start space-x-2 text-xs text-amber-200 max-w-md">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              {fallbackReason ||
                'Mã nguồn dự án khá lớn cho một lần ghi clipboard. Bạn có thể tải trọn file hoặc sao chép nhanh từng phần theo ranh giới tệp bên dưới.'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Tải File (.{format.toUpperCase()})</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadZip}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Tải Trọn Bộ (.ZIP)</span>
            </button>
          </div>
        </div>

        {/* Status Feedback */}
        {statusMessage && (
          <div className="px-5 py-2 bg-emerald-950/50 border-b border-emerald-500/20 text-xs text-emerald-200 font-mono">
            {statusMessage}
          </div>
        )}

        {/* Chunks List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {chunks.map((chunk) => {
            const isCopied = copiedChunkIndices.has(chunk.index);
            const isExpanded = expandedChunk === chunk.index;

            return (
              <div
                key={chunk.index}
                className="border border-white/10 rounded-xl bg-[#09090b] overflow-hidden"
              >
                <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center space-x-2 text-xs font-bold text-white">
                      <FileCode2 className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span className="font-mono tabular-nums">
                        Phần {chunk.index}/{chunk.total}
                      </span>
                      <span className="text-white/40" aria-hidden="true">·</span>
                      <span className="text-white/70 font-mono tabular-nums">
                        {chunk.fileCount} files · {(chunk.charCount / 1024).toFixed(1)} KB
                      </span>
                    </div>
                    <p className="text-[11px] font-mono text-white/50 truncate" title={chunk.label}>
                      {chunk.label}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setExpandedChunk(isExpanded ? null : chunk.index)}
                      className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/80 text-xs font-medium border border-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      <span>{isExpanded ? 'Thu gọn' : 'Xem'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyChunk(chunk.index, chunk.content)}
                      className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isCopied
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 border border-cyan-400/40'
                      }`}
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? `Đã chép Phần ${chunk.index}` : `Sao chép Phần ${chunk.index}`}</span>
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-white/10 p-3 bg-black">
                    <textarea
                      readOnly
                      value={chunk.content}
                      onFocus={(e) => e.currentTarget.select()}
                      className="w-full h-56 bg-[#070709] text-emerald-200 font-mono text-[11px] p-3 rounded-lg border border-white/10 focus:outline-hidden resize-y"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-white/10 bg-[#0c0c0f] flex items-center justify-between text-xs text-white/60">
          <span className="font-mono tabular-nums">
            Đã sao chép {copiedChunkIndices.size}/{chunks.length} phần
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
