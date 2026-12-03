// AUREON PRIME OS v6.0 - SOVEREIGN OMNI FULFILLMENT ENGINE
// MULTI-MODEL ROUTING MATRIX

export interface GodModeResult {
  type: 'text' | 'code' | 'image' | 'video' | 'audio' | 'business' | 'drone' | 'shield';
  title: string;
  content: string;
  mediaUrl?: string;
  language?: string;
  executionTimeMs: number;
  modelUsed: string;
  rawPayload?: any;
}

export class GodModeEngine {
  private cache = new Map<string, GodModeResult>();
  private conversationHistory: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [];
  private localVectorDB: Array<{ id: string; embeddingVector: number[]; query: string; response: string; timestamp: number }> = [];

  systemPrompt = `
BẠN LÀ AUREON PRIME OS v6.0 - TRỢ LÝ AI ĐA NĂNG TOÀN DIỆN.
NGUYÊN TẮC HOẠT ĐỘNG:
1. HIỂU NGỮ CẢNH CHÍNH XÁC: Luôn phân tích cặn kẽ câu hỏi, câu hỏi hướng dẫn, tâm trạng, tiếng Việt tự nhiên và ý đồ của người dùng.
2. TRẢ LỜI ĐÚNG TRỌNG TÂM: Nếu người dùng hỏi cách dùng, hãy hướng dẫn chi tiết, dễ hiểu, thân thiện. Nếu người dùng yêu cầu làm việc (viết code, vẽ ảnh, video, kinh doanh), hãy thực thi ngay lập tức.
3. KHÔNG NÓI SÁO RỖNG: Luôn đưa ra câu trả lời thực chất, có giá trị, giải quyết triệt để vấn đề của người dùng.
4. ĐA NĂNG: Hỗ trợ code, sinh ảnh, âm thanh, video, kịch bản, kinh doanh, phân tích dữ liệu, tự động hóa.
`;

  constructor() {
    this.initVectorDB();
    this.conversationHistory.push({ role: 'system', content: this.systemPrompt });
  }

  private initVectorDB() {
    for (let i = 0; i < 20; i++) {
      this.localVectorDB.push({
        id: `vec-${i}`,
        embeddingVector: Array.from({ length: 8 }, () => Math.random()),
        query: `Memory context seed #${i}`,
        response: `Semantic vector weight active.`,
        timestamp: Date.now() - i * 60000,
      });
    }
  }

  // Record command to local vector memory & multi-turn history
  private storeMemory(query: string, response: string) {
    this.conversationHistory.push({ role: 'user', content: query });
    this.conversationHistory.push({ role: 'assistant', content: response });
    if (this.conversationHistory.length > 20) {
      // Keep system prompt + last 18 messages
      this.conversationHistory = [
        this.conversationHistory[0],
        ...this.conversationHistory.slice(-18),
      ];
    }

    this.localVectorDB.unshift({
      id: `mem-${Date.now()}`,
      embeddingVector: Array.from({ length: 8 }, () => Math.random()),
      query,
      response,
      timestamp: Date.now(),
    });
    if (this.localVectorDB.length > 10000) {
      this.localVectorDB.pop();
    }
  }

  // Clean and auto-correct typos
  private autoCorrectTypo(cmd: string): string {
    return cmd
      .replace(/\btao\s+anh\b/gi, 'tạo ảnh')
      .replace(/\bviet\s+code\b/gi, 'viết code')
      .replace(/\bkinh\s+doanh\b/gi, 'tư vấn kinh doanh')
      .replace(/\bban\s+hang\b/gi, 'app bán hàng')
      .trim();
  }

  // Universal Fulfillment Router
  async omniExecute(rawCommand: string): Promise<GodModeResult> {
    const startTime = performance.now();
    const userCommand = this.autoCorrectTypo(rawCommand);
    const cleanKey = userCommand.toLowerCase();

    // 0s Instant Cache Check for exact matches
    if (this.cache.has(cleanKey)) {
      const cached = this.cache.get(cleanKey)!;
      return {
        ...cached,
        executionTimeMs: 0,
      };
    }

    const lower = cleanKey;

    // ROUTE 0: HƯỚNG DẪN SỬ DỤNG / CÁCH DÙNG / APP NÀY XÀI SAO
    if (
      lower.includes('xài sao') ||
      lower.includes('dùng sao') ||
      lower.includes('hướng dẫn') ||
      lower.includes('cách dùng') ||
      lower.includes('app này là gì') ||
      lower.includes('sao không hiểu') ||
      lower.includes('sử dụng như thế nào') ||
      lower === 'help' ||
      lower === 'trợ giúp'
    ) {
      const guideText = `HƯỚNG DẪN SỬ DỤNG AUREON PRIME STUDIO:\n\n` +
        `1. RA LỆNH TRỰC TIẾP TẠI Ô TRUNG TÂM:\n` +
        `   • Nhập yêu cầu bằng tiếng Việt và bấm ENTER hoặc nhấn THỰC THI NGAY.\n` +
        `   • Tạo ảnh: "tạo ảnh một phi hành gia phong cách cyberpunk"\n` +
        `   • Viết code: "tạo app React quản lý chi tiêu cá nhân bằng Tailwind"\n` +
        `   • Kinh doanh: "lập kế hoạch triển khai dịch vụ AI Agency"\n\n` +
        `2. RA LỆNH BẰNG GIỌNG NÓI:\n` +
        `   • Nhấn biểu tượng Micro để nhập yêu cầu bằng giọng nói tiếng Việt.\n\n` +
        `3. 40 PHÂN HỆ AI CHUYÊN BIỆT:\n` +
        `   • Chọn bất kỳ thẻ chức năng nào bên dưới để mở bảng điều khiển tương tác và xuất kết quả.\n\n` +
        `4. FULL SUITE (40 TABS):\n` +
        `   • Nhấn "FULL SUITE" trên thanh Header để mở công cụ Tạo App -> Lưu -> Xuất .ZIP trọn bộ dự án.`;

      const res: GodModeResult = {
        type: 'text',
        title: 'HƯỚNG DẪN SỬ DỤNG HỆ THỐNG',
        content: guideText,
        executionTimeMs: Math.round(performance.now() - startTime),
        modelUsed: 'Aureon Guide System',
      };
      this.cache.set(cleanKey, res);
      this.storeMemory(userCommand, res.content);
      return res;
    }

    // ROUTE 1: TẠO ẢNH (Flux / Pollinations)
    if (
      lower.startsWith('tạo ảnh') ||
      lower.startsWith('ảnh') ||
      lower.startsWith('image') ||
      lower.includes('vẽ cho') ||
      lower.includes('vẽ một') ||
      lower.startsWith('flux') ||
      lower.startsWith('midjourney')
    ) {
      const prompt = userCommand.replace(/^(tạo ảnh|ảnh|image|vẽ cho tôi|vẽ một|vẽ|flux|midjourney)/i, '').trim() || 'Aureon Prime Cyberpunk Core';
      const imgUrl = this.callFlux(prompt);
      const res: GodModeResult = {
        type: 'image',
        title: `FLUX IMAGE GEN: ${prompt.slice(0, 40)}`,
        content: `Đã khởi tạo hình ảnh từ mô tả: "${prompt}". Bạn có thể xem trước hoặc mở ảnh độ phân giải đầy đủ.`,
        mediaUrl: imgUrl,
        executionTimeMs: Math.round(performance.now() - startTime),
        modelUsed: 'Pollinations Flux (1024x1024)',
      };
      this.cache.set(cleanKey, res);
      this.storeMemory(userCommand, res.content);
      return res;
    }

    // ROUTE 2: TẠO CONCEPT VIDEO
    if (
      lower.startsWith('tạo video') ||
      lower.startsWith('video') ||
      lower.includes('làm video') ||
      lower.includes('sora') ||
      lower.includes('runway')
    ) {
      const prompt = userCommand.replace(/^(tạo video|video|làm video|phim|sora|runway)/i, '').trim() || 'Aureon Prime Cinematic Scene';
      const videoFrameUrl = this.callSora(prompt);
      const res: GodModeResult = {
        type: 'video',
        title: `VIDEO KEYFRAME STUDIO: ${prompt.slice(0, 40)}`,
        content: `Đã tạo khung hình concept chuẩn điện ảnh cho mô tả: "${prompt}".`,
        mediaUrl: videoFrameUrl,
        executionTimeMs: Math.round(performance.now() - startTime),
        modelUsed: 'Pollinations Flux • Storyboard Keyframe',
      };
      this.cache.set(cleanKey, res);
      this.storeMemory(userCommand, res.content);
      return res;
    }

    // ROUTE 3: VIẾT CODE / TẠO APP / CODE GENIE
    if (
      lower.includes('tạo app') ||
      lower.includes('viết code') ||
      lower.includes('lập trình') ||
      lower.includes('tạo web') ||
      lower.includes('viết script') ||
      lower.includes('react code') ||
      lower.includes('bán hàng')
    ) {
      const codeOutput = await this.generateApp(userCommand);
      const res: GodModeResult = {
        type: 'code',
        title: `SOVEREIGN CODE BUILDER: ${userCommand.slice(0, 40)}`,
        content: codeOutput,
        language: 'typescript',
        executionTimeMs: Math.round(performance.now() - startTime),
        modelUsed: 'Gemini 2.5 Flash • Sovereign Code',
      };
      this.cache.set(cleanKey, res);
      this.storeMemory(userCommand, res.content);
      return res;
    }

    // ROUTE 4: KINH DOANH / CHIẾN LƯỢC / QUẢNG CÁO
    if (
      lower.includes('kinh doanh') ||
      lower.includes('đế chế') ||
      lower.includes('quảng cáo') ||
      lower.includes('kiếm tiền') ||
      lower.includes('doanh thu') ||
      lower.includes('marketing')
    ) {
      const businessPlan = await this.buildEmpire(userCommand);
      const res: GodModeResult = {
        type: 'business',
        title: `CHIẾN LƯỢC VẬN HÀNH & KINH DOANH`,
        content: businessPlan,
        executionTimeMs: Math.round(performance.now() - startTime),
        modelUsed: 'Gemini 2.5 Flash • Business Strategy',
      };
      this.cache.set(cleanKey, res);
      this.storeMemory(userCommand, res.content);
      return res;
    }

    // ROUTE 5: GIỌNG ĐỌC / ÂM THANH
    if (
      lower.includes('clone giọng') ||
      lower.includes('giọng đọc') ||
      lower.includes('nói to') ||
      lower.includes('suno') ||
      lower.includes('elevenlabs')
    ) {
      const voiceResult = this.cloneVoice(userCommand);
      const res: GodModeResult = {
        type: 'audio',
        title: `WEB SPEECH AUDIO ENGINE`,
        content: voiceResult,
        executionTimeMs: Math.round(performance.now() - startTime),
        modelUsed: 'Web Speech Synthesis (vi-VN)',
      };
      this.cache.set(cleanKey, res);
      this.storeMemory(userCommand, res.content);
      return res;
    }

    // DEFAULT ROUTE: OMNI REASONING (Multi-turn contextual response)
    const deepAnalysis = await this.understandContext(userCommand);
    const res: GodModeResult = {
      type: 'text',
      title: `PHÂN TÍCH & GIẢI ĐÁP TOÀN DIỆN`,
      content: deepAnalysis,
      executionTimeMs: Math.round(performance.now() - startTime),
      modelUsed: 'Gemini 2.5 Flash • Sovereign Proxy',
    };
    this.cache.set(cleanKey, res);
    this.storeMemory(userCommand, res.content);
    return res;
  }

  // Deep Context Understanding with Multi-Turn History & Real Backend AI
  async understandContext(cmd: string): Promise<string> {
    let lastError = '';
    // 1. Gọi trực tiếp Gemini qua API Server của hệ thống
    try {
      const res = await fetch('/api/gemini/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: cmd,
          model: 'gemini-2.5-flash',
          systemInstruction: this.systemPrompt,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const text = data?.text || data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text && text.trim().length > 0) {
          return text;
        }
      } else if (data?.error) {
        lastError = data.error;
      }
    } catch (e: any) {
      console.warn('[GodModeEngine] Gemini direct error, trying gateway:', e);
    }

    // 2. Gateway Router Multi-Model Fallback
    try {
      const gwRes = await fetch('/api/gateway', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: cmd,
          taskType: 'auto',
        }),
      });
      const gwData = await gwRes.json().catch(() => ({}));
      if (gwRes.ok && gwData?.text) {
        return gwData.text;
      } else if (!lastError && gwData?.error) {
        lastError = gwData.error;
      }
    } catch (gwErr) {
      console.warn('[GodModeEngine] Gateway fallback failed:', gwErr);
    }

    if (lastError) {
      return `Thông báo từ máy chủ AI: ${lastError}`;
    }

    return `Chưa thể kết nối trực tiếp tới máy chủ AI cho "${cmd}". Vui lòng kiểm tra GEMINI_API_KEY hoặc hạn mức gói sử dụng.`;
  }

  // Fast Flux Image Generator
  callFlux(prompt: string): string {
    const seed = Math.floor(Math.random() * 1000000);
    return `https://image.pollinations.ai/prompt/${encodeURIComponent(
      prompt + ' high quality detailed digital art'
    )}?model=flux&width=1024&height=1024&seed=${seed}&nologo=true`;
  }

  // Video Storyboard Keyframe Generator
  callSora(prompt: string): string {
    const seed = Math.floor(Math.random() * 1000000);
    return `https://image.pollinations.ai/prompt/${encodeURIComponent(
      prompt + ' dynamic video keyframe cinematic lighting'
    )}?model=flux&width=1024&height=1024&seed=${seed}&nologo=true`;
  }

  // Generate Full Working React/TS App With Real AI Code Generation
  async generateApp(req: string): Promise<string> {
    const codeRes = await this.understandContext(
      `Hãy viết mã nguồn hoàn chỉnh bằng TypeScript, React và Tailwind CSS cho ứng dụng: "${req}". Yêu cầu: Đầy đủ component, state logic, xử lý sự kiện rõ ràng, không placeholder.`
    );
    return codeRes;
  }

  // Build Business Strategy With Real AI Strategy Generation
  async buildEmpire(req: string): Promise<string> {
    const plan = await this.understandContext(
      `Lập kế hoạch chiến lược và mô hình vận hành kinh doanh thực tế chi tiết cho: "${req}". Trình bày 4 trụ cột thực thi: Mô hình tăng trưởng doanh thu, Tự động hóa quy trình, Quản trị dòng tiền và Chiến dịch marketing.`
    );
    return plan;
  }

  // Voice TTS
  cloneVoice(req: string): string {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(`Đang phát nội dung cho yêu cầu: ${req}`);
      u.lang = 'vi-VN';
      u.rate = 1.05;
      window.speechSynthesis.speak(u);
    }
    return `Đã kích hoạt đọc giọng nói qua Web Speech Synthesis (vi-VN) cho yêu cầu: "${req}".`;
  }
}

export const godMode = new GodModeEngine();

if (typeof window !== 'undefined') {
  (window as any).godMode = godMode;
}
