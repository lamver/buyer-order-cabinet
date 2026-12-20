import { summarize, withoutOffer, type Order, type OrderItem } from './order';

/** Этапы обработки заявки. Оплата сюда не входит: это отдельный признак. */
export const STAGES = [
  { id: 'received', title: 'Заявка получена' },
  { id: 'matching', title: 'Подбираем товары' },
  { id: 'approval', title: 'Проверьте предложение' },
  { id: 'invoice', title: 'Счёт готов' },
  { id: 'shipping', title: 'Передано в отгрузку' },
] as const;

export type StageId = (typeof STAGES)[number]['id'];
export type Payment = 'unpaid' | 'paid';

export const SCENARIOS = ['received', 'matching', 'approval', 'invoice', 'paid', 'shipping'] as const;
export type Scenario = (typeof SCENARIOS)[number];
export const DEFAULT_SCENARIO: Scenario = 'matching';

/** Что значит строка без предложения: до неё не дошли, её ищут, ждут решения или её исключили. */
export type PendingMeaning = 'queued' | 'searching' | 'decision' | 'excluded';

interface ScenarioConfig {
  demoLabel: string;
  stage: StageId;
  payment: Payment;
  paymentNote: string;
  headline: string;
  details: string;
  next: string;
  /** null — от покупателя ничего не требуется */
  action: string | null;
  pending: PendingMeaning;
  invoice: 'none' | 'preliminary' | 'final';
}

export const SCENARIO_CONFIG: Record<Scenario, ScenarioConfig> = {
  received: {
    demoLabel: 'Получена',
    stage: 'received',
    payment: 'unpaid',
    paymentNote: 'Счёта пока нет, платить не нужно',
    headline: 'Мы получили вашу заявку',
    details: 'Менеджер проверит список и начнёт подбирать товары у поставщиков.',
    next: 'Подберём товары, и здесь появятся цены и сроки отгрузки.',
    action: null,
    pending: 'queued',
    invoice: 'none',
  },
  matching: {
    demoLabel: 'Подбор: 9 из 10',
    stage: 'matching',
    payment: 'unpaid',
    paymentNote: 'Платить рано: сумма может измениться',
    headline: 'Подбираем последнюю позицию',
    details: 'Девять товаров из десяти уже подобраны, цены и сроки ниже. Ищем тройник DN160/110.',
    next: 'Закончим подбор и попросим вас проверить предложение.',
    action: null,
    pending: 'searching',
    invoice: 'preliminary',
  },
  approval: {
    demoLabel: 'Нужно решение',
    stage: 'approval',
    payment: 'unpaid',
    paymentNote: 'Сначала подтвердите состав заказа',
    headline: 'Проверьте предложение',
    details: 'Девять товаров готовы к заказу. Тройник DN160/110 пока не нашли: можно продолжить без него или подождать.',
    next: 'После вашего решения выставим счёт или продолжим подбор.',
    action: 'Сверьте товары в списке ниже и выберите, как поступить с тройником.',
    pending: 'decision',
    invoice: 'preliminary',
  },
  invoice: {
    demoLabel: 'Счёт готов',
    stage: 'invoice',
    payment: 'unpaid',
    paymentNote: 'Ждём вашу оплату',
    headline: 'Счёт готов, можно оплачивать',
    details: 'Вы согласовали девять позиций. Тройник DN160/110 в этот заказ не входит.',
    next: 'Получим оплату и передадим заказ в отгрузку.',
    action: 'Скачайте счёт и оплатите его. Срок отгрузки считается со дня оплаты.',
    pending: 'excluded',
    invoice: 'final',
  },
  paid: {
    demoLabel: 'Оплачен',
    stage: 'invoice',
    payment: 'paid',
    paymentNote: 'Деньги поступили полностью',
    headline: 'Оплата получена, готовим отгрузку',
    details: 'Срок отгрузки указан у каждого товара и считается со дня оплаты.',
    next: 'Передадим товары в отгрузку, и статус на этой странице изменится.',
    action: null,
    pending: 'excluded',
    invoice: 'final',
  },
  shipping: {
    demoLabel: 'В отгрузке',
    stage: 'shipping',
    payment: 'paid',
    paymentNote: 'Деньги поступили полностью',
    headline: 'Заказ передан в отгрузку',
    details: 'Все девять согласованных позиций переданы в отгрузку.',
    next: 'Обработка заявки завершена. Счёт останется на этой странице.',
    action: null,
    pending: 'excluded',
    invoice: 'final',
  },
};

/** Допустимые переходы. Назад можно только с согласования, если покупатель решил подождать. */
export const TRANSITIONS: Record<Scenario, Scenario[]> = {
  received: ['matching'],
  matching: ['approval'],
  approval: ['invoice', 'matching'],
  invoice: ['paid'],
  paid: ['shipping'],
  shipping: [],
};

export function parseScenario(search: string): Scenario {
  const value = new URLSearchParams(search).get('state');
  return SCENARIOS.find((scenario) => scenario === value) ?? DEFAULT_SCENARIO;
}

export function getOrderView(order: Order, scenario: Scenario) {
  const items: OrderItem[] = scenario === 'received' ? order.items.map(withoutOffer) : order.items;
  return {
    scenario,
    ...SCENARIO_CONFIG[scenario],
    stageIndex: STAGES.findIndex((stage) => stage.id === SCENARIO_CONFIG[scenario].stage),
    /** Последний этап не «в процессе», а завершён. */
    isComplete: scenario === 'shipping',
    items,
    summary: summarize(items),
  };
}

export type OrderView = ReturnType<typeof getOrderView>;
