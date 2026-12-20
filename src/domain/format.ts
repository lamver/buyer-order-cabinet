export function formatMoney(kopecks: number): string {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    minimumFractionDigits: kopecks % 100 === 0 ? 0 : 2,
  }).format(kopecks / 100);
}

const pluralRules = new Intl.PluralRules('ru');

export function pluralWord(count: number, one: string, few: string, many: string): string {
  const form = pluralRules.select(count);
  return form === 'one' ? one : form === 'few' ? few : many;
}

export const plural = (count: number, one: string, few: string, many: string) =>
  `${count}\u00a0${pluralWord(count, one, few, many)}`;

/** «2-3 рабочих дня» → «2–3 рабочих дня» */
export const formatEta = (eta: string) => eta.replace(/(\d)-(\d)/g, '$1–$2');

/** Не отрываем единицу измерения от числа при переносе: «3000 мм». */
export const formatName = (name: string) => name.replace(/(\d) (мм|м)(?![а-яё])/gi, '$1\u00a0$2');
