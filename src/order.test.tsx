import { existsSync, readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ItemsTable } from './components/ItemsTable';
import { StatusPanel } from './components/StatusPanel';
import { SummaryPanel } from './components/SummaryPanel';
import { formatEta, formatMoney, plural } from './domain/format';
import { isMatched, order, summarize, withoutOffer, type Order } from './domain/order';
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

  it('оплата хранится отдельно и запускает отгрузку', () => {
    const unpaid = getOrderView(order, 'invoice');
    const paid = getOrderView(order, 'paid');
    const shipped = getOrderView(order, 'shipping');
    expect([unpaid.payment, paid.payment, shipped.payment]).toEqual(['unpaid', 'paid', 'paid']);
    expect([unpaid.stage, paid.stage, shipped.stage]).toEqual(['invoice', 'shipment', 'shipment']);
    expect([paid.isComplete, shipped.isComplete]).toEqual([false, true]);
  });

  it('решение подождать возвращает на подбор и подтверждается текстом', () => {
    const view = getOrderView(order, 'waiting');
    expect(view.stage).toBe('matching');
    expect(view.headline).toBe('Вы решили подождать');
    expect(TRANSITIONS.approval).toContain('waiting');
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

describe('тексты собираются из данных', () => {
  const withPending = (ids: number[]): Order => ({
    ...order,
    items: order.items.map((item) => (ids.includes(item.id) || !isMatched(item) ? withoutOffer(item) : item)),
  });
  const page = (source: Order, scenario: Scenario) => {
    const view = getOrderView(source, scenario);
    return text(
      renderToStaticMarkup(
        <>
          <StatusPanel view={view} onSelect={() => {}} />
          <SummaryPanel view={view} invoice={source.invoice} />
          <ItemsTable view={view} />
        </>,
      ),
    );
  };

  it('одну неподобранную позицию называем', () => {
    expect(page(order, 'matching')).toContain('Ещё ищем: Тройник DN160/110 45°.');
    expect(page(order, 'approval')).toContain('Заказать 9 позиций');
    expect(page(order, 'invoice')).toContain('Вы согласовали 9 позиций. Не входит в заказ: Тройник DN160/110 45°.');
  });

  it('при четырёх неподобранных числа и склонения согласованы', () => {
    const source = withPending([7, 8, 9]);
    expect(page(source, 'matching')).toContain('Подбираем товары');
    expect(page(source, 'matching')).toContain('Ещё ищем 4 позиции, они отмечены в списке.');
    expect(page(source, 'approval')).toContain('Заказать 6 позиций');
    expect(page(source, 'invoice')).toContain('Вы согласовали 6 позиций. 4 позиции не входят в заказ');
    expect(page(source, 'invoice')).toContain('За 6 согласованных позиций');
    for (const scenario of SCENARIOS) expect(page(source, scenario)).not.toMatch(/9 позиций|[Дд]евять/);
  });

  it('пока не подобрано ничего, цен и счёта не обещаем', () => {
    const html = page(withPending(order.items.map((item) => item.id)), 'matching');
    expect(html).toContain('Подбираем 10 позиций. Цены и сроки появятся здесь.');
    expect(html).not.toContain('цены и сроки ниже');
    expect(html).not.toContain('download=');
  });

  it('когда подобрано всё, ждать не предлагаем', () => {
    const source: Order = { ...order, items: order.items.filter(isMatched) };
    expect(page(source, 'approval')).toContain('Заказать 9 позиций');
    expect(page(source, 'approval')).not.toContain('Подождать');
    expect(page(source, 'invoice')).not.toContain('не вход');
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
