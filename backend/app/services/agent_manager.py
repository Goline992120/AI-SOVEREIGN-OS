from typing import List, Dict, Any

class MultiAgentManager:
    """
    Sovereign Multi-Agent Orchestrator
    Manages sequential pipelines across Researcher, Architect, Engineer, QA, and DevOps agents.
    """
    def __init__(self):
        self.registered_agents = {
            "researcher": {
                "name": "Market & Tech Researcher",
                "role": "Thu thập bối cảnh, phân tích yêu cầu kỹ thuật"
            },
            "architect": {
                "name": "Chief System Architect",
                "role": "Thiết kế kiến trúc hệ thống, sơ đồ phân luồng dữ liệu"
            },
            "engineer": {
                "name": "Full-Stack Senior Engineer",
                "role": "Sinh mã nguồn hoàn chỉnh, cấu trúc module chuẩn Clean Code"
            },
            "qa": {
                "name": "Security & Quality Assurance",
                "role": "Kiểm thử tự động, quét lỗ hổng bảo mật và tối ưu hiệu năng"
            },
            "devops": {
                "name": "DevOps & Cloud Orchestrator",
                "role": "Tạo cấu hình Docker, CI/CD và kịch bản triển khai"
            }
        }

    def get_agent_specs(self) -> Dict[str, Any]:
        return self.registered_agents
