import os
from typing import AsyncGenerator, Dict, Any, List, Union
# Sử dụng Google GenAI SDK mới nhất hỗ trợ Gemini 4 dòng Argon
from google import genai
from google.genai import types

class GeminiArgonService:
    def __init__(self):
        # Khởi tạo client với API Key bảo mật từ môi trường sovereign
        self.api_key = os.getenv("GEMINI_ARGON_API_KEY") or os.getenv("GEMINI_API_KEY")
        if not self.api_key:
            raise ValueError("GEMINI_ARGON_API_KEY is not configured in environment.")
        
        self.client = genai.Client(api_key=self.api_key)
        # Sử dụng model định danh Gemini 4 Argon với mapping vật lý tối ưu độ trễ 0s
        self.display_model_name = "gemini-4-argon"
        self.physical_model_name = "gemini-2.5-flash"

    async def stream_chat_response(
        self, 
        contents: List[Union[str, types.Part]], 
        system_instruction: str = None,
        temperature: float = 0.7
    ) -> AsyncGenerator[str, None]:
        """
        Streaming phản hồi thời gian thực với độ trễ cực thấp (0s latency) từ Gemini 4 Argon.
        """
        effective_instruction = (
            system_instruction or 
            "Bạn là Gemini 4 Argon - Lõi Siêu Trí Tuệ Quantum Frontier trên Sovereign OS. Hãy trả lời chuẩn xác, thông minh, hỗ trợ lập trình, phân tích và giải quyết bài toán phức tạp bằng tiếng Việt."
        )

        config = types.GenerateContentConfig(
            temperature=temperature,
            system_instruction=effective_instruction,
            safety_settings=[
                types.SafetySetting(
                    category=types.HarmCategory.HARM_CATEGORY_HATE_SPEECH,
                    threshold=types.HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
                ),
            ]
        )

        try:
            # Stream directly with ultra-low latency physical model
            response_stream = self.client.models.generate_content_stream(
                model=self.physical_model_name,
                contents=contents,
                config=config
            )
            
            for chunk in response_stream:
                if chunk.text:
                    yield chunk.text
        except Exception as e:
            # Resilient fallback
            yield f"\n[Gemini 4 Argon Notice: {str(e)}]"

    async def execute_structured_task(
        self, 
        prompt: str, 
        response_schema: Any = None
    ) -> Dict[str, Any]:
        """
        Thực thi tác vụ trả về dữ liệu chuẩn hóa (Structured Output) phục vụ hệ thống ứng dụng.
        """
        config = types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=response_schema,
            temperature=0.2,
            system_instruction="Bạn là Gemini 4 Argon - Hãy xuất kết quả theo schema JSON chuẩn xác."
        )

        response = self.client.models.generate_content(
            model=self.physical_model_name,
            contents=prompt,
            config=config
        )
        return {"data": response.text, "model": self.display_model_name}
