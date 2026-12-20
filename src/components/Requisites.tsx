import type { Order } from '../domain/order';

export function Requisites({ payer }: { payer: Order['payer'] }) {
  const rows = [
    ['Плательщик', payer.name],
    ['ИНН', payer.inn],
    ['КПП', payer.kpp],
    ['Адрес', payer.address],
    ['Эл. почта', payer.email],
  ];

  return (
    <section className="panel requisites" aria-labelledby="requisites-title">
      <h2 id="requisites-title">Реквизиты покупателя</h2>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
