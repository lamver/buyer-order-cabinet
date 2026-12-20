import { formatName, plural, pluralWord } from './format';
import type { OrderSummary } from './order';
import type { Scenario } from './status';

interface Copy {
  headline: string;
  details: string;
  next: string;
  /** null — от покупателя ничего не требуется */
  action: string | null;
  paymentNote: string;
}

const positions = (count: number) => plural(count, 'позиция', 'позиции', 'позиций');
const positionsAcc = (count: number) => plural(count, 'позицию', 'позиции', 'позиций');

/** «1 позиция не входит», «4 позиции не входят» */
export const notIncluded = (count: number) =>
  `${positions(count)} не ${pluralWord(count, 'входит', 'входят', 'входят')} в заказ`;

/** Одну позицию называем, для нескольких пишем число: полный список есть в таблице. */
const describePending = (lead: string, names: string[]) =>
  names.length === 1
    ? `${lead}: ${formatName(names[0]!)}.`
    : `${lead} ${positionsAcc(names.length)}, они отмечены в списке.`;

const describeExcluded = (names: string[]) => {
  if (names.length === 0) return '';
  return names.length === 1
    ? `Не входит в заказ: ${formatName(names[0]!)}.`
    : `${notIncluded(names.length)}, они отмечены в списке.`;
};

/** Все числа и названия берутся из заявки, поэтому тексты верны при любом числе неподобранных позиций. */
export function getCopy(scenario: Scenario, { matched, total, pending }: OrderSummary, pendingNames: string[]): Copy {
  const progress = `Подобрано ${matched} из ${total}, цены и сроки ниже.`;

  switch (scenario) {
    case 'received':
      return {
        headline: 'Мы получили вашу заявку',
        details: 'Менеджер проверит список и начнёт подбирать товары у поставщиков.',
        next: 'Подберём товары, и здесь появятся цены и сроки отгрузки.',
        action: null,
        paymentNote: 'Счёта пока нет, платить не нужно',
      };
    case 'matching':
      return {
        headline:
          pending === 0 ? 'Готовим предложение' : pending === 1 ? 'Подбираем последнюю позицию' : 'Подбираем товары',
        details:
          matched === 0
            ? `Подбираем ${positionsAcc(total)}. Цены и сроки появятся здесь.`
            : pending === 0
              ? progress
              : `${progress} ${describePending('Ещё ищем', pendingNames)}`,
        next: 'Закончим подбор и попросим вас проверить предложение.',
        action: null,
        paymentNote: 'Платить рано: сумма может измениться',
      };
    case 'waiting':
      return {
        headline: 'Вы решили подождать',
        details: `${describePending('Продолжаем искать', pendingNames)} Подобранные товары остаются в предложении.`,
        next: 'Когда появится новое предложение, снова попросим вас его проверить.',
        action: null,
        paymentNote: 'Платить рано: сумма может измениться',
      };
    case 'approval':
      return {
        headline: 'Проверьте предложение',
        details:
          pending === 0
            ? `Подобраны все товары: ${positions(matched)}.`
            : `Готово к заказу: ${positions(matched)}. ${describePending('Пока не нашли', pendingNames)}`,
        next: pending === 0 ? 'После подтверждения выставим счёт.' : 'После вашего решения выставим счёт или продолжим подбор.',
        action:
          pending === 0
            ? 'Сверьте товары в списке ниже и подтвердите заказ.'
            : 'Сверьте товары в списке ниже и решите: заказать подобранное или подождать остальное.',
        paymentNote: 'Сначала подтвердите состав заказа',
      };
    case 'invoice':
      return {
        headline: 'Счёт готов, можно оплачивать',
        details: `Вы согласовали ${positionsAcc(matched)}. ${describeExcluded(pendingNames)}`.trim(),
        next: 'Получим оплату и начнём готовить заказ к отгрузке.',
        action: 'Скачайте счёт и оплатите его. Срок отгрузки считается со дня оплаты.',
        paymentNote: 'Ждём вашу оплату',
      };
    case 'paid':
      return {
        headline: 'Оплата получена, готовим отгрузку',
        details: 'Срок отгрузки указан у каждого товара и считается со дня оплаты.',
        next: 'Отгрузим товары, и статус на этой странице изменится.',
        action: null,
        paymentNote: 'Деньги поступили полностью',
      };
    case 'shipping':
      return {
        headline: 'Заказ отгружен',
        details: `Отгружено: ${positions(matched)}.`,
        next: 'Обработка заявки завершена. Счёт останется на этой странице.',
        action: null,
        paymentNote: 'Деньги поступили полностью',
      };
  }
}
