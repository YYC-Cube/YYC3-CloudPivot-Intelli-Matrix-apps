/**
 * broadcast-channel.ts — Token-Console 移植件 · 跨标签页广播
 * RF-009 语义保留；无 BroadcastChannel 环境（jsdom/旧内核）回落 noop。
 */
export interface SharedChannel {
  postMessage: (msg: unknown) => void;
  onmessage: ((ev: MessageEvent) => void) | null;
}

const channels = new Map<string, SharedChannel>();

export function getSharedChannel(name: string): SharedChannel {
  const hit = channels.get(name);
  if (hit) return hit;
  if (typeof BroadcastChannel === "undefined") {
    const noop: SharedChannel = { postMessage: () => undefined, onmessage: null };
    channels.set(name, noop);
    return noop;
  }
  const bc = new BroadcastChannel(name);
  const ch: SharedChannel = {
    postMessage: (msg) => bc.postMessage(msg),
    onmessage: null,
  };
  bc.onmessage = (ev) => ch.onmessage?.(ev);
  channels.set(name, ch);
  return ch;
}
