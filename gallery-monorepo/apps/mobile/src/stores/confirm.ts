/**
 * 全局二次确认弹窗：`const ok = await confirm({...})` 返回 Promise<boolean>。
 * 与 Web 端 ConfirmProvider 的文案、按钮与关闭行为保持一致。
 */
import { create } from 'zustand';

export interface ConfirmOptions {
  title: string;
  text?: string;
  okText?: string;
  cancelText?: string;
  danger?: boolean;
}

interface PendingConfirm {
  options: ConfirmOptions;
  resolve: (value: boolean) => void;
}

interface ConfirmState {
  current: PendingConfirm | null;
  open: (options: ConfirmOptions) => Promise<boolean>;
  close: (result: boolean) => void;
}

export const useConfirmStore = create<ConfirmState>()((set, get) => ({
  current: null,
  open: (options) => {
    get().current?.resolve(false);
    return new Promise<boolean>((resolve) => {
      set({ current: { options, resolve } });
    });
  },
  close: (result) => {
    const pending = get().current;
    set({ current: null });
    pending?.resolve(result);
  },
}));

/** 打开确认弹窗；遮罩 / 返回键 / 取消按钮均返回 false。 */
export function confirm(options: ConfirmOptions): Promise<boolean> {
  return useConfirmStore.getState().open(options);
}
