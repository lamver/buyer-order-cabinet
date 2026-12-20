import { existsSync, readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ItemsTable } from './components/ItemsTable';
import { SummaryPanel } from './components/SummaryPanel';
import { formatEta, formatMoney, plural } from './domain/format';
import { isMatched, order, summarize } from './domain/order';
import { DEFAULT_SCENARIO, getOrderView, parseScenario, SCENARIOS, TRANSITIONS, type Scenario } from './domain/status';

const text = (value: string) => value.replace(/[\u00a0\u202f]/g, ' ');

describe('учебные данные', () => {
  it('сумма каждой строки равна цене, умноженной на количество', () => {
    for (const item of order.items.filter(isMatched)) {
      expect(item.lineTotalKopecks).toBe(item.unitPriceKopecks * item.quantity);
    }
  });

  it('итог и счётчики совпадают с заявкой: 9 из 10, 131 786 ₽', () => {
    expect(summarize(order.items)).toEqual({ total: 10, matched: 9, pending: 1, sumKopecks: 13178600 });
    expect(order.totalKopecks).toBe(13178600);
    expect([order.processedCount, order.totalCount]).toEqual([9, 10]);
  });

  it('файл счёта лежит в public и это PDF', () => {
    const path = `public/${order.invoice.filename}`;
    expect(existsSync(path)).toBe(true);
    expect(readFileSync(path).subarray(0, 5).toString()).toBe('%PDF-');
  });
});

describe('состояния', () => {
  it('неизвестное состояние в ссылке заменяется исходным', () => {
    expect(parseScenario('?state=paid')).toBe('paid');
    expect(parseScenario('?state=oops')).toBe(DEFAULT_SCENARIO);
    expect(parseScenario('')).toBe('matching');
  });

  it('из начального состояния можно дойти до каждого', () => {
    const reached = new Set<Scenario>(['received']);
    for (const from of reached) TRANSITIONS[from].forEach((to) => reached.add(to));
    expect(reached.size).toBe(SCENARIOS.length);
  });

  it('оплата не меняет этап обработки', () => {
    const unpaid = getOrderView(order, 'invoice');
    const paid = getOrderView(order, 'paid');
    expect(unpaid.stage).toBe(paid.stage);
    expect([unpaid.payment, paid.payment]).toEqual(['unpaid', 'paid']);
  });
});

describe('интерфейс', () => {
  it.each(SCENARIOS)('%s: позиция без предложения не выглядит бесплатной', (scenario) => {
    const html = text(renderToStaticMarkup(<ItemsTable view={getOrderView(order, scenario)} />));
    expect(html).toContain('Тройник DN160/110 45°');
    expect(html).not.toMatch(/>0 ₽/);
  });

  it('счёт недоступен до подбора и скачивается после', () => {
    const render = (scenario: Scenario) =>
      text(renderToStaticMarkup(<SummaryPanel view={getOrderView(order, scenario)} invoice={order.invoice} />));
    expect(render('received')).not.toContain('download=');
    expect(render('matching')).toContain('Скачать предварительный счёт');
    expect(render('matching')).toContain('131 786 ₽');
    expect(render('invoice')).toContain('invoice-demo.pdf');
  });
});

describe('форматирование', () => {
  it('деньги, склонения и сроки', () => {
    expect(text(formatMoney(90550))).toBe('905,50 ₽');
    expect(text(plural(1, 'позиция', 'позиции', 'позиций'))).toBe('1 позиция');
    expect(text(plural(9, 'позиция', 'позиции', 'позиций'))).toBe('9 позиций');
    expect(formatEta('2-3 рабочих дня')).toBe('2–3 рабочих дня');
  });
});
