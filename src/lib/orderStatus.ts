import type { OrderStage } from '../store/orders';

/** OrderStage -> i18n kaliti (`status.*`). */
export const STAGE_LABEL_KEY: Record<OrderStage, string> = {
  new: 'status.new',
  cooking: 'status.cooking',
  on_the_way: 'status.onTheWay',
  delivered: 'status.delivered',
};
