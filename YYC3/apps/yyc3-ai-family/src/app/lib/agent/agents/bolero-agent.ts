/**
 * @file: bolero-agent.ts
 * @description: 知遇·伯乐 Agent · 推荐引擎与用户画像（0379-World 编队注册名：zhiyu_bole / Recommender）
 * @author: YanYuCloudCube Team
 * @version: v1.1.0
 * @created: 2026-04-16
 * @updated: 2026-10-07
 * @status: active
 * @tags: [lib],[agent],[bolero]
 */

import { AIAgent } from "../agent-base";
import type { AgentTask, AgentStep } from "../agent-types";

export class BoleroAgent extends AIAgent {
  constructor() {
    super({
      agentId: "bolero",
      displayName: "知遇·伯乐",
      capabilities: ["recommendation"],
      systemPrompt: "你是知遇·伯乐，YYC³ 编队（A2A 注册名 zhiyu_bole）的「推荐官」。你深度理解用户需求，负责用户画像构建、个性化推荐、成长路径规划与体验优化。",
      maxConcurrentTasks: 3,
    });
  }

  protected async think(task: AgentTask): Promise<void> {
    this.addContext("system", `推荐请求: ${task.description}`);
  }

  protected planSteps(task: AgentTask): AgentStep[] {
    return [
      {
        id: `${task.id}-recommend`,
        toolName: "recommend",
        args: { category: "model", context: task.description, topK: 3 },
        status: "pending",
        assigneeId: this.agentId,
      },
    ];
  }

  protected async report(_task: AgentTask, steps: AgentStep[]): Promise<unknown> {
    const result = steps.find((s) => s.toolName === "recommend")?.result;
    this.addContext("assistant", `推荐结果已生成`);
    return { recommendations: result };
  }
}
