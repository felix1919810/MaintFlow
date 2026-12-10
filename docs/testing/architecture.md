# MaintFlow 0.3架构与调用边界

```mermaid
flowchart TD
 UI[浏览器页面] --> CORE[core.mjs规则与状态机]
 CORE --> STORE[本浏览器localStorage]
 UI --> API[Node本机HTTP服务]
 API --> CHECK[输入与来源约束]
 CHECK --> MODEL[本机Ollama]
 MODEL --> VALID[输出契约与来源核验]
 VALID --> HUMAN[草稿展示与人工判断]
```

页面模型问答与任务状态机独立，模型无权调用交接或闭环动作。人工点检→补证复核→计划员发起交接→指定人接手→现场人工处理结果登记，角色检查在演示状态机完成；浏览器身份选择不是生产鉴权。

接口：`POST /api/assist`，JSON `{device,question}`；最多4096字节，question最多500字；仅同源与本机Host；模型服务器固定127.0.0.1:11434，模型名由服务端环境设置。响应mode为ollama/insufficient-evidence/blocked，带requestId及requiresHuman。成功的模型响应带model、durationMs和来源快照；错误不转固定成功答案。

来源只有合成M-01手册与M-02趋势。按设备/词匹配检索，再验证版本/时标；不是向量库或真实工厂RAG。模型返回必须有正确sourceId、非空摘要且不含已知越界语句；该校验不能证明模型事实正确，仍须本人用资料核查回答质量。HTTP超时20秒，服务不持久保存模型问答；终端仅打印调用元数据。

Task字段：id/device/originalSymptom/symptom/author/status/source/reviewReasons/reviewNote/recipient/handoffNote/closure/createdAt/audit。source含id、device、version、at、excerpt。closure分别记录修好/稳定复产时间、说明及确认人。模型请求ID可用于两屏证据对照，不写入Task审计，不宣称已获现场授权。

当前无账号服务、多人共享、生产数据库、真实设备连接、高可用或已验证公网模型服务。原src为平台参考，mvp为场景实现及AI辅助开发，维护者需理解和确认代码；不虚称全为本人独立手写。
