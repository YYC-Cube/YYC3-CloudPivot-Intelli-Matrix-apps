/**
 * @file: ai-assistant-config.ts
 * @description: YYC³ Gateway 浮窗配置 · 命令集/提示词预设/Mock 词域抽离（总纲 §5.2 八要素）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @status: active
 * @tags: [gateway],[ai-assistant],[config]
 */

import { Activity, Database, Eye, Layers, RotateCcw, Route, Server, Shield, Zap } from 'lucide-react';
import type { CommandCategory } from '../../types';

export interface SystemCommand {
  id: string;
  icon: typeof Zap;
  label: string;
  desc: string;
  category: CommandCategory;
  action: string;
  color: string;
}

export interface PromptPreset {
  id: string;
  name: string;
  prompt: string;
  category: string;
}

/** 助手人设（i18n 词条见 gw.assistant.*，此处为组件内直引用文案） */
export const GW_ASSISTANT = {
  title: 'Gateway 枢机',
  titleWithHint: 'Gateway 枢机 (⌘J)',
  welcome:
    '你好！我是 YYC³ Gateway 枢机助理。\n\n我可以帮你：\n- 🌐 网关状态总览与上游健康巡检\n- 🔀 模型路由诊断与灰度切换预检\n- 📊 配额用量报告与日志检索\n- 📚 RAG 知识库问答与向量冒烟\n\n请输入指令或点击右侧快捷命令开始操作。',
} as const;

export const SYSTEM_COMMANDS: SystemCommand[] = [
  { id: 'cmd-01', icon: Activity, label: '网关状态总览', desc: '查看全部上游实时状态', category: 'cluster', action: '查看当前网关所有上游的运行状态、TTFT 与实时 QPS', color: '#00d4ff' },
  { id: 'cmd-02', icon: Route, label: '模型路由诊断', desc: '诊断模型路由与回退链路', category: 'monitor', action: '对当前模型路由执行诊断，给出回退链与修复建议', color: '#ff3366' },
  { id: 'cmd-03', icon: Database, label: '配额用量报告', desc: '汇总调用方配额与用量', category: 'data', action: '汇总当前所有调用方的配额水位与 token 用量', color: '#00ff88' },
  { id: 'cmd-04', icon: Shield, label: '灰度切换预检', desc: '候选上游灰度前预检', category: 'monitor', action: '对候选上游执行灰度切换前预检（健康/时延/回退历史）', color: '#ffdd00' },
  { id: 'cmd-05', icon: Eye, label: '知识库问答', desc: '基于 RAG 知识库回答', category: 'model', action: '基于网关 RAG 知识库检索并回答问题', color: '#aa55ff' },
  { id: 'cmd-06', icon: Zap, label: '向量冒烟', desc: 'embeddings/rerank 冒烟', category: 'model', action: '对 embeddings(1024维) 与 rerank 通道执行冒烟验证', color: '#00d4ff' },
  { id: 'cmd-07', icon: Layers, label: '重排调优建议', desc: '给出 rerank 调优建议', category: 'model', action: '基于近期检索日志给出 rerank 模型与参数调优建议', color: '#ff6600' },
  { id: 'cmd-08', icon: Server, label: '上游健康巡检', desc: '执行上游健康巡检', category: 'cluster', action: '对所有上游执行一轮健康巡检（心跳/时延/回退）并输出结果', color: '#00ff88' },
  { id: 'cmd-09', icon: Database, label: '日志检索', desc: '检索网关结构化日志', category: 'data', action: '按时间/级别/上游检索网关近期结构化日志（Loki 30 天）', color: '#ffdd00' },
  { id: 'cmd-10', icon: RotateCcw, label: '告警静默', desc: '设置上游告警静默期', category: 'monitor', action: '为指定上游设置告警静默期，避免告警风暴', color: '#aa55ff' },
];

export const PROMPT_PRESETS: PromptPreset[] = [
  { id: 'p1', name: '晨间网关简报', prompt: '你是 YYC³ Gateway 的晨间值守助理。请汇总隔夜上游状态、回退事件、QPS 与 TTFT 趋势，生成一份简洁的中文晨间简报，突出异常与今日关注点。', category: '网关' },
  { id: 'p2', name: '故障复盘', prompt: '你是网关故障复盘专家。请针对近期上游故障与自动回退记录，按时间线梳理触发-回退-恢复过程，识别回退风暴与漏报风险，给出路由规则优化建议。', category: '故障' },
  { id: 'p3', name: '容量规划', prompt: '你是容量规划分析师。请基于当前 token 吞吐、上游配额水位与调用量趋势，预测未来 30 天网关容量瓶颈，给出上游扩容与调度建议。', category: '容量' },
  { id: 'p4', name: '新模型接入评估', prompt: '你是模型接入评估师。请针对候选新模型（能力/时延/价格/上下长），对照现有上游矩阵给出接入评估与 Shadow 灰度方案。', category: '评估' },
  { id: 'p5', name: '运维周报', prompt: '你是网关运维周报撰写助手。请汇总本周网关可用性、路由分布、回退统计、配额消耗与知识库调用量，生成结构化中文周报。', category: '运维' },
];
