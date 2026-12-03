export interface MetaFeatureItem {
  id: number;
  name: string;
  icon: string;
  desc: string;
  api: string;
  category: 'HỘI THOẠI' | 'TẠO ẢNH/VIDEO' | 'GIỌNG NÓI/VISION' | 'AGENT/SOVEREIGN';
  groupColor: 'cyan' | 'gold' | 'purple' | 'emerald';
  status: string;
}

export const META_40_GROUPS = [
  { id: 'chat', title: 'HỘI THOẠI & SIÊU TRÍ TUỆ', count: 6, color: 'cyan', badge: 'text-cyan-300 border-cyan-400/50 bg-cyan-950/40' },
  { id: 'media', title: 'TẠO ẢNH & VIDEO 8K', count: 10, color: 'gold', badge: 'text-amber-300 border-amber-400/50 bg-amber-950/40' },
  { id: 'multimodal', title: 'GIỌNG NÓI & OMNI VISION', count: 10, color: 'purple', badge: 'text-purple-300 border-purple-400/50 bg-purple-950/40' },
  { id: 'agent', title: 'AGENT & SOVEREIGN EMPIRE', count: 14, color: 'emerald', badge: 'text-emerald-300 border-emerald-400/50 bg-emerald-950/40' },
] as const;

export const META_15: MetaFeatureItem[] = [
  // ==========================================
  // NHÓM 1: HỘI THOẠI (6 CHỨC NĂNG) - CYAN
  // ==========================================
  { id: 1, name: "Chat Llama 4 405B", icon: "💬", desc: "Hội thoại ngữ cảnh dài, phân tích logic và đa phương thức", api: "/api/chat", category: "HỘI THOẠI", groupColor: "cyan", status: "READY" },
  { id: 2, name: "GPT-5 Omni Pro", icon: "🧠", desc: "Tư duy suy luận toán học, lý luận logic và tổng hợp tài liệu", api: "/api/gpt5", category: "HỘI THOẠI", groupColor: "cyan", status: "READY" },
  { id: 3, name: "Gemini 2.5 Pro / Flash", icon: "✨", desc: "Mô hình đa phương thức đọc mã nguồn và xử lý ngữ cảnh dài", api: "/api/gemini", category: "HỘI THOẠI", groupColor: "cyan", status: "READY" },
  { id: 4, name: "Claude 4.0 Opus", icon: "🎭", desc: "Hỗ trợ lập trình kiến trúc hệ thống và biên tập văn phong", api: "/api/claude", category: "HỘI THOẠI", groupColor: "cyan", status: "READY" },
  { id: 5, name: "DeepSeek R1 Reasoning", icon: "🐳", desc: "Suy luận chuỗi tư duy mở cho lập trình và thuật toán", api: "/api/deepseek", category: "HỘI THOẠI", groupColor: "cyan", status: "READY" },
  { id: 6, name: "Grok 3 Real-Time", icon: "🚀", desc: "Phân tích xu hướng, tin tức công nghệ và thị trường", api: "/api/grok", category: "HỘI THOẠI", groupColor: "cyan", status: "READY" },

  // ==========================================
  // NHÓM 2: TẠO ẢNH / VIDEO (10 CHỨC NĂNG) - GOLD
  // ==========================================
  { id: 7, name: "Imagine Emu Studio", icon: "🎨", desc: "Tạo ảnh nghệ thuật độ phân giải 1024x1024 từ mô tả tiếng Việt", api: "/api/imagine", category: "TẠO ẢNH/VIDEO", groupColor: "gold", status: "READY" },
  { id: 8, name: "Flux 1.1 Pro", icon: "⚡", desc: "Sinh ảnh chi tiết ánh sáng studio và phối cảnh chân thực", api: "/api/flux", category: "TẠO ẢNH/VIDEO", groupColor: "gold", status: "READY" },
  { id: 9, name: "Midjourney Concept", icon: "🌌", desc: "Phong cách nghệ thuật thị giác, UI mockup và minh họa", api: "/api/midjourney", category: "TẠO ẢNH/VIDEO", groupColor: "gold", status: "READY" },
  { id: 10, name: "Movie Gen Studio", icon: "🎬", desc: "Tạo khung hình storyboard điện ảnh từ prompt mô tả", api: "/api/movie", category: "TẠO ẢNH/VIDEO", groupColor: "gold", status: "READY" },
  { id: 11, name: "Sora Keyframe", icon: "🎥", desc: "Thiết kế bối cảnh chuyển động và bố cục cảnh quay", api: "/api/sora", category: "TẠO ẢNH/VIDEO", groupColor: "gold", status: "READY" },
  { id: 12, name: "Runway Camera Studio", icon: "🎞️", desc: "Gợi ý góc máy, ánh sáng và chuyển động cảnh quay", api: "/api/runway", category: "TẠO ẢNH/VIDEO", groupColor: "gold", status: "READY" },
  { id: 13, name: "Veo Storyboard", icon: "📽️", desc: "Biên soạn phân cảnh quay và hình ảnh minh họa kịch bản", api: "/api/veo", category: "TẠO ẢNH/VIDEO", groupColor: "gold", status: "READY" },
  { id: 14, name: "Kling Motion Frame", icon: "📹", desc: "Phác họa chuyển động nhân vật và tư thế hành động", api: "/api/kling", category: "TẠO ẢNH/VIDEO", groupColor: "gold", status: "READY" },
  { id: 15, name: "Luma 3D Scene", icon: "💫", desc: "Tạo phối cảnh không gian 3D và ánh sáng kiến trúc", api: "/api/luma", category: "TẠO ẢNH/VIDEO", groupColor: "gold", status: "READY" },
  { id: 16, name: "Stable Diffusion 3.5", icon: "🖼️", desc: "Sinh đồ họa vector, poster typography và concept art", api: "/api/sd3", category: "TẠO ẢNH/VIDEO", groupColor: "gold", status: "READY" },

  // ==========================================
  // NHÓM 3: GIỌNG NÓI & VISION (10 CHỨC NĂNG) - PURPLE
  // ==========================================
  { id: 17, name: "Voice Reader Studio", icon: "🎙️", desc: "Đọc văn bản đa ngôn ngữ qua Web Speech Synthesis", api: "/api/voice", category: "GIỌNG NÓI/VISION", groupColor: "purple", status: "READY" },
  { id: 18, name: "Expressive Voice TTS", icon: "🎧", desc: "Chuyển văn bản phản hồi thành giọng đọc tự nhiên", api: "/api/elevenlabs", category: "GIỌNG NÓI/VISION", groupColor: "purple", status: "READY" },
  { id: 19, name: "Suno Lyric & Chord", icon: "🎵", desc: "Sáng tác ca từ, cấu trúc bài hát và gợi ý phối khí", api: "/api/suno", category: "GIỌNG NÓI/VISION", groupColor: "purple", status: "READY" },
  { id: 20, name: "Udio Arrangement", icon: "🎼", desc: "Lập cấu trúc hòa âm, nhịp điệu và phong cách âm nhạc", api: "/api/udio", category: "GIỌNG NÓI/VISION", groupColor: "purple", status: "READY" },
  { id: 21, name: "Speech Recognition", icon: "👂", desc: "Nhận diện giọng nói trực tiếp qua Micro trình duyệt", api: "/api/whisper", category: "GIỌNG NÓI/VISION", groupColor: "purple", status: "READY" },
  { id: 22, name: "Omni Vision 360", icon: "👁️", desc: "Đọc ảnh, tài liệu, hóa đơn & phân tích dữ liệu tệp tin", api: "/api/vision", category: "GIỌNG NÓI/VISION", groupColor: "purple", status: "READY" },
  { id: 23, name: "Realtime Voice Chat", icon: "🗣️", desc: "Tương tác hỏi đáp giọng nói hai chiều trên trình duyệt", api: "/api/realtime_voice", category: "GIỌNG NÓI/VISION", groupColor: "purple", status: "READY" },
  { id: 24, name: "Live Camera Vision", icon: "👓", desc: "Nhận diện khung hình camera và giải thích ngữ cảnh", api: "/api/rayban", category: "GIỌNG NÓI/VISION", groupColor: "purple", status: "READY" },
  { id: 25, name: "Instant Translator", icon: "🌐", desc: "Dịch thuật văn bản và hội thoại đa ngôn ngữ nhanh chóng", api: "/api/translate", category: "GIỌNG NÓI/VISION", groupColor: "purple", status: "READY" },
  { id: 26, name: "Sound Design Script", icon: "🔊", desc: "Gợi ý hiệu ứng âm thanh và cue sheet cho sản xuất video", api: "/api/sfx", category: "GIỌNG NÓI/VISION", groupColor: "purple", status: "READY" },

  // ==========================================
  // NHÓM 4: AGENT & SOVEREIGN (14 CHỨC NĂNG) - EMERALD
  // ==========================================
  { id: 27, name: "Auto Post Engine", icon: "📱", desc: "Soạn nội dung và chia sẻ nhanh qua Web Share / Clipboard", api: "/api/post", category: "AGENT/SOVEREIGN", groupColor: "emerald", status: "READY" },
  { id: 28, name: "Business AI Advisor", icon: "💼", desc: "Tư vấn chiến lược vận hành, quy trình & tối ưu chi phí", api: "/api/business", category: "AGENT/SOVEREIGN", groupColor: "emerald", status: "READY" },
  { id: 29, name: "Code Genie Studio", icon: "⚡", desc: "Sinh mã nguồn TypeScript/React, review kiến trúc & sửa lỗi", api: "/api/code", category: "AGENT/SOVEREIGN", groupColor: "emerald", status: "READY" },
  { id: 30, name: "App Builder Agent", icon: "💻", desc: "Khởi tạo cấu trúc ứng dụng web, lưu VFS và xuất .ZIP", api: "/api/devin", category: "AGENT/SOVEREIGN", groupColor: "emerald", status: "READY" },
  { id: 31, name: "Multi-Agent Planner", icon: "🤖", desc: "Phân công chuỗi tác vụ phối hợp nhiều vai trò AI", api: "/api/crewai", category: "AGENT/SOVEREIGN", groupColor: "emerald", status: "READY" },
  { id: 32, name: "AutoTask Workflow", icon: "🔄", desc: "Tự động phân rã mục tiêu thành checklist bước thực thi", api: "/api/autogpt", category: "AGENT/SOVEREIGN", groupColor: "emerald", status: "READY" },
  { id: 33, name: "Ads Copy Factory", icon: "📢", desc: "Sinh nhiều biến thể nội dung quảng cáo Facebook/TikTok", api: "/api/ads", category: "AGENT/SOVEREIGN", groupColor: "emerald", status: "READY" },
  { id: 34, name: "Route & Telemetry Planner", icon: "🚁", desc: "Lập lộ trình vận hành và mô phỏng kịch bản điều phối", api: "/api/drone", category: "AGENT/SOVEREIGN", groupColor: "emerald", status: "READY" },
  { id: 35, name: "Security Audit Advisor", icon: "🛡️", desc: "Rà soát checklist bảo mật web, CORS và biến môi trường", api: "/api/shield", category: "AGENT/SOVEREIGN", groupColor: "emerald", status: "READY" },
  { id: 36, name: "Audit & Ledger Core", icon: "⛓️", desc: "Quản trị nhật ký tác vụ, kiểm toán & lưu trữ dữ liệu", api: "/api/chain", category: "AGENT/SOVEREIGN", groupColor: "emerald", status: "READY" },
  { id: 37, name: "AI Workforce Suite", icon: "👥", desc: "Điều phối nhóm tác nhân Marketing, Code, Design, CSKH", api: "/api/workforce", category: "AGENT/SOVEREIGN", groupColor: "emerald", status: "READY" },
  { id: 38, name: "Content Batch Studio", icon: "🏭", desc: "Lập kế hoạch sản xuất nội dung và kịch bản video ngắn", api: "/api/factory", category: "AGENT/SOVEREIGN", groupColor: "emerald", status: "READY" },
  { id: 39, name: "SaaS Launch Planner", icon: "👑", desc: "Thiết kế lộ trình ra mắt sản phẩm số và phễu vận hành", api: "/api/empire", category: "AGENT/SOVEREIGN", groupColor: "emerald", status: "READY" },
  { id: 40, name: "Hermes Orchestrator", icon: "🏛️", desc: "Bộ điều phối trung tâm kết nối các phân hệ AI", api: "/api/hermes", category: "AGENT/SOVEREIGN", groupColor: "emerald", status: "READY" },
];
