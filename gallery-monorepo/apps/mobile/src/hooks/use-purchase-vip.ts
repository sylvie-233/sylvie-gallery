/**
 * 会员开通 / 续费流程（与 Web 端 purchaseVip 对齐）：
 * 确认订单 → 创建支付宝订单 → 模拟支付（ALIPAY_MOCK）→ 刷新登录态与页面数据。
 * 真实支付模式下打开支付宝收银台；返回应用后根布局监听 AppState 刷新用户资料。
 */
import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import type { MembershipPlanDto } from '@sylvie/types';
import { formatPrice } from '@sylvie/utils';

import { orderApi } from '@/api/endpoints';
import { confirm } from '@/stores/confirm';
import { toast } from '@/stores/toast';
import { errorMessage } from '@/utils/format';

import { useAuth } from './use-auth';

export function usePurchaseVip() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, refreshUser } = useAuth();

  return useCallback(
    async (plan: MembershipPlanDto): Promise<boolean> => {
      if (!user) {
        router.push('/login');
        return false;
      }

      const ok = await confirm({
        title: '确认开通付费会员？',
        text: `套餐：${plan.name}\n金额：${formatPrice(plan.priceCents)} · 有效期 ${plan.durationDays} 天\n支付方式：支付宝`,
        okText: '立即支付',
      });
      if (!ok) {
        return false;
      }

      try {
        const result = await orderApi.createVip(plan.code);

        if (!result.payment.mock) {
          if (!result.payment.payUrl) {
            toast('支付渠道暂不可用，请稍后再试', 'error');
            return false;
          }
          toast('正在跳转支付宝收银台…', 'info');
          const canOpen = await Linking.canOpenURL(result.payment.payUrl);
          if (canOpen) {
            await Linking.openURL(result.payment.payUrl);
          } else {
            toast('无法打开支付宝收银台，请稍后再试', 'error');
            return false;
          }
          return true;
        }

        const order = await orderApi.pay(result.order.orderNo);
        toast(
          order.status === 'paid' ? '支付成功，会员权益已生效' : '订单已创建，请完成支付',
          'success',
        );
        await refreshUser();
        await queryClient.invalidateQueries();
        return true;
      } catch (error) {
        toast(errorMessage(error, '支付失败，请稍后重试'), 'error');
        return false;
      }
    },
    [queryClient, refreshUser, router, user],
  );
}
