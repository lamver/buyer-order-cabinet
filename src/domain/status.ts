import { isMatched, summarize, withoutOffer, type Order, type OrderItem } from './order';
import { getCopy } from './copy';

/** Этапы обработки заявки. Оплата сюда не входит: это отдельный признак. */
export const STAGES = [
  { id: 'received', title: 'Заявка получена' },
  { id: 'matching', title: 'Подбор товаров' },
  { id: 'approval', title: 'Согласование' },
  { id: 'invoice', title: 'Счёт' },
  { id: 'shipment', title: 'Отгрузка' },
] as const;

export type StageId = (typeof STAGES)[number]['id'];
export type Payment = 'unpaid' | 'paid';

/** waiting — тот же подбор, но после решения покупателя подождать. */
export const SCENARIOS = ['received', 'matching', 'approval', 'waiting', 'invoice', 'paid', 'shipping'] as const;
export type Scenario = (typeof SCENARIOS)[number];
export const DEFAULT_SCENARIO: Scenario = 'matching';

/** Что значит строка без предложения: до неё не дошли, её ищут, ждут решения или её исключили. */
export type PendingMeaning = 'queued' | 'searching' | 'decision' | 'excluded';

interface ScenarioConfig {
  stage: StageId;
  payment: Payment;
  pending: PendingMeaning;
  invoice: 'none' | 'preliminary' | 'final';
}

export const SCENARIO_CONFIG: Record<Scenario, ScenarioConfig> = {
  received: { stage: 'received', payment: 'unpaid', pending: 'queued', invoice: 'none' },
  matching: { stage: 'matching', payment: 'unpaid', pending: 'searching', invoice: 'preliminary' },
  approval: { stage: 'approval', payment: 'unpaid', pending: 'decision', invoice: 'preliminary' },
  waiting: { stage: 'matching', payment: 'unpaid', pending: 'searching', invoice: 'preliminary' },
  invoice: { stage: 'invoice', payment: 'unpaid', pending: 'excluded', invoice: 'final' },
  paid: { stage: 'shipment', payment: 'paid', pending: 'excluded', invoice: 'final' },
  shipping: { stage: 'shipment', payment: 'paid', pending: 'excluded', invoice: 'final' },
};

/** Допустимые переходы. Назад можно только с согласования, если покупатель решил подождать. */
export const TRANSITIONS: Record<Scenario, Scenario[]> = {
  received: ['matching'],
  matching: ['approval'],
  approval: ['invoice', 'waiting'],
  waiting: ['approval'],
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
  const pendingNames = items.filter((item) => !isMatched(item)).map((item) => item.clientName);
  const config = SCENARIO_CONFIG[scenario];
  const summary = summarize(items);
  return {
    scenario,
    ...config,
    ...getCopy(scenario, summary, pendingNames),
    stageIndex: STAGES.findIndex((stage) => stage.id === config.stage),
    /** Все этапы пройдены, текущего больше нет. */
    isComplete: scenario === 'shipping',
    items,
    summary,
    /** Пока не подобрано ничего, счёта быть не может. */
    invoice: summary.matched === 0 ? ('none' as const) : config.invoice,
  };
}

export type OrderView = ReturnType<typeof getOrderView>;
