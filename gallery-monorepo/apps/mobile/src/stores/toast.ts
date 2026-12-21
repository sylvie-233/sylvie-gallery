/**
 * 全局 Toast：最多同时展示 3 条，2.6 秒自动消失，语义与 Web 端 ToastProvider 一致。
 */
import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

interface ToastState {
  toasts: ToastItem[];
  push: (message: string, type: ToastType) => void;
  dismiss: (id: number) => void;
}

let toastSeq = 0;
const TOAST_DURATION = 2600;

export const useToastStore = create<ToastState>()((set, get) => ({
  toasts: [],
  push: (message, type) => {
    const id = (toastSeq += 1);
    const item: ToastItem = { id, message, type };
    set({ toasts: [...get().toasts.slice(-2), item] });
    setTimeout(() => {
      get().dismiss(id);
    }, TOAST_DURATION);
  },
  dismiss: (id) => {
    set({ toasts: get().toasts.filter((item) => item.id !== id) });
  },
}));

/** 命令式提示：可在事件回调、Mutation 与任意组件中调用。 */
export function toast(message: string, type: ToastType = 'info'): void {
  useToastStore.getState().push(message, type);
}
