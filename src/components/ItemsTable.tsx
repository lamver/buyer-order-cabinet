import { formatEta, formatMoney, formatName, plural } from '../domain/format';
import { isMatched, type OrderItem } from '../domain/order';
import type { OrderView, PendingMeaning } from '../domain/status';

const PENDING_TEXT: Record<PendingMeaning, { title: string; note: string; price: string }> = {
  queued: {
    title: 'Ждёт подбора',
    note: 'Предложение появится здесь',
    price: 'Цена появится после подбора',
  },
  searching: {
    title: 'Подбираем товар',
    note: 'Предложение появится здесь',
    price: 'Цена появится после подбора',
  },
  decision: {
    title: 'Пока не нашли',
    note: 'Можно продолжить без этой позиции или подождать',
    price: 'Цены нет, в сумму не входит',
  },
  excluded: {
    title: 'Не входит в заказ',
    note: 'Вы решили продолжить без этой позиции',
    price: 'В счёт не включена',
  },
};

export function ItemsTable({ view }: { view: OrderView }) {
  const { summary } = view;

  return (
    <section className="panel items" aria-labelledby="items-title">
      <div className="items-head">
        <h2 id="items-title">Товары</h2>
        <p>
          Подобрано {summary.matched} из {summary.total}
        </p>
      </div>
      {summary.matched > 0 && (
        <p className="items-hint">
          Названия у вас и у поставщика могут различаться. Например, Ду и DN обозначают один и тот же условный диаметр.
        </p>
      )}

      {/* Роли заданы явно: на телефоне строки становятся карточками, а display сбрасывает табличную семантику. */}
      <table role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">№</th>
            <th role="columnheader" scope="col">Вы просили</th>
            <th role="columnheader" scope="col">Мы предлагаем</th>
            <th role="columnheader" scope="col" className="num">Кол-во</th>
            <th role="columnheader" scope="col" className="num">Цена</th>
            <th role="columnheader" scope="col" className="num">Сумма</th>
            <th role="columnheader" scope="col">Отгрузка</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {view.items.map((item) => (
            <ItemRow key={item.id} item={item} view={view} />
          ))}
        </tbody>
        {summary.matched > 0 && (
          <tfoot role="rowgroup">
            <tr role="row">
              <th role="rowheader" scope="row" colSpan={5}>
                Итого за {plural(summary.matched, 'позицию', 'позиции', 'позиций')}
                {summary.pending > 0 && (
                  <span>
                    {view.pending === 'excluded'
                      ? `${plural(summary.pending, 'позиция', 'позиции', 'позиций')} не входит в заказ`
                      : `${plural(summary.pending, 'позиция', 'позиции', 'позиций')} без цены, итог может измениться`}
                  </span>
                )}
              </th>
              <td role="cell" className="num">{formatMoney(summary.sumKopecks)}</td>
              <td role="cell" className="foot-spacer" />
            </tr>
          </tfoot>
        )}
      </table>
    </section>
  );
}

function ItemRow({ item, view }: { item: OrderItem; view: OrderView }) {
  const quantity = (
    <td role="cell" className="num cell-qty" data-label="Количество">
      {item.quantity}&nbsp;{item.unit}
    </td>
  );
  const requested = (
    <>
      <td role="cell" className="cell-id">{item.id}</td>
      <td role="cell" className="cell-client" data-label="Вы просили">{formatName(item.clientName)}</td>
    </>
  );

  if (!isMatched(item)) {
    const text = PENDING_TEXT[view.pending];
    return (
      <tr role="row" data-pending={view.pending}>
        {requested}
        <td role="cell" className="cell-supplier" data-label="Мы предлагаем">
          <span className="pending-title">{text.title}</span>
          <span className="sub">{text.note}</span>
        </td>
        {quantity}
        <td role="cell" className="cell-no-price" colSpan={3}>{text.price}</td>
      </tr>
    );
  }

  return (
    <tr role="row">
      {requested}
      <td role="cell" className="cell-supplier" data-label="Мы предлагаем">
        {formatName(item.supplierName)}
        <span className="sub">Артикул {item.supplierSku}</span>
      </td>
      {quantity}
      <td role="cell" className="num cell-price" data-label="Цена">{formatMoney(item.unitPriceKopecks)}</td>
      <td role="cell" className="num cell-sum" data-label="Сумма">{formatMoney(item.lineTotalKopecks)}</td>
      <td role="cell" className="cell-eta" data-label="Отгрузка">
        {view.isComplete
          ? 'Передано в отгрузку'
          : item.shippingEta
            ? formatEta(item.shippingEta)
            : 'Срок уточняем'}
      </td>
    </tr>
  );
}
