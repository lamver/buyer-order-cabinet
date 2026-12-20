import rawOrder from '../data/order.json';

export interface MatchedItem {
  id: number;
  clientName: string;
  quantity: number;
  unit: string;
  status: 'matched';
  supplierName: string;
  supplierSku: string;
  unitPriceKopecks: number;
  lineTotalKopecks: number;
  shippingEta: string | null;
}

/** Предложения ещё нет, поэтому цены нет вовсе: null, а не 0. */
export interface PendingItem {
  id: number;
  clientName: string;
  quantity: number;
  unit: string;
  status: 'pending';
  supplierName: null;
  supplierSku: null;
  unitPriceKopecks: null;
  lineTotalKopecks: null;
  shippingEta: null;
}

export type OrderItem = MatchedItem | PendingItem;

export interface Order {
  number: string;
  paymentStatus: 'unpaid' | 'paid';
  processedCount: number;
  totalCount: number;
  currency: 'RUB';
  totalKopecks: number;
  payer: {
    name: string;
    inn: string;
    kpp: string;
    address: string;
    email: string;
    note: string;
  };
  invoice: { number: string; filename: string; note: string };
  items: OrderItem[];
}

/** Исходные данные задания без изменений. Их целостность проверяют тесты. */
export const order = rawOrder as Order;

export const isMatched = (item: OrderItem): item is MatchedItem => item.status === 'matched';

export interface OrderSummary {
  total: number;
  matched: number;
  pending: number;
  sumKopecks: number;
}

/** Итог считаем из строк и только в целых копейках, чтобы не копить ошибку округления. */
export function summarize(items: OrderItem[]): OrderSummary {
  const matched = items.filter(isMatched);
  return {
    total: items.length,
    matched: matched.length,
    pending: items.length - matched.length,
    sumKopecks: matched.reduce((sum, item) => sum + item.lineTotalKopecks, 0),
  };
}

export function withoutOffer(item: OrderItem): PendingItem {
  return {
    id: item.id,
    clientName: item.clientName,
    quantity: item.quantity,
    unit: item.unit,
    status: 'pending',
    supplierName: null,
    supplierSku: null,
    unitPriceKopecks: null,
    lineTotalKopecks: null,
    shippingEta: null,
  };
}
