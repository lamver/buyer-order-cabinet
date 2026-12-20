import { formatMoney, plural } from '../domain/format';
import type { Order } from '../domain/order';
import type { OrderView } from '../domain/status';

interface Props {
  view: OrderView;
  invoice: Order['invoice'];
}

export function SummaryPanel({ view, invoice }: Props) {
  const { summary } = view;
  const isFinal = view.invoice === 'final';

  return (
    <section className="panel summary" aria-labelledby="summary-title">
      <h2 id="summary-title">{isFinal ? 'Сумма заказа' : 'Предварительная сумма'}</h2>

      {summary.matched === 0 ? (
        <>
          <p className="sum sum-empty">Ещё не рассчитана</p>
          <p className="sum-note">Цены появятся, когда подберём товары.</p>
        </>
      ) : (
        <>
          <p className="sum">{formatMoney(summary.sumKopecks)}</p>
          <p className="sum-note">
            {isFinal ? (
              <>За {plural(summary.matched, 'согласованную позицию', 'согласованные позиции', 'согласованных позиций')}</>
            ) : (
              <>
                За {plural(summary.matched, 'позицию', 'позиции', 'позиций')} с ценой.
                {summary.pending > 0 && (
                  <>
                    {' '}
                    Ещё {plural(summary.pending, 'позиция', 'позиции', 'позиций')} без цены: если найдём товар, итог
                    вырастет.
                  </>
                )}
              </>
            )}
          </p>
        </>
      )}

      <div className="payment" data-payment={view.payment}>
        <span className="payment-label">Оплата</span>
        <strong>{view.payment === 'paid' ? 'Оплачено' : 'Не оплачено'}</strong>
        <span className="payment-note">{view.paymentNote}</span>
      </div>

      {view.invoice === 'none' ? (
        <p className="invoice-note">Счёт можно будет скачать здесь после подбора товаров.</p>
      ) : (
        <div className="invoice">
          <a
            className={view.scenario === 'invoice' ? 'button primary' : 'button'}
            href={`${import.meta.env.BASE_URL}${invoice.filename}`}
            download={`Счёт ${invoice.number}.pdf`}
          >
            {isFinal ? 'Скачать счёт' : 'Скачать предварительный счёт'}
          </a>
          <p className="invoice-note">
            № {invoice.number}, PDF.{' '}
            {isFinal
              ? 'В нём только согласованные товары.'
              : 'В нём только подобранные товары. Пока не оплачивайте его.'}
          </p>
        </div>
      )}
    </section>
  );
}
