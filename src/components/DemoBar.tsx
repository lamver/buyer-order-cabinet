import { useEffect, useRef } from 'react';
import type { Scenario } from '../domain/status';

const OPTIONS: { scenario: Scenario; label: string }[] = [
  { scenario: 'received', label: 'Получена' },
  { scenario: 'matching', label: 'Идёт подбор' },
  { scenario: 'approval', label: 'Нужно решение' },
  { scenario: 'invoice', label: 'Счёт готов' },
  { scenario: 'paid', label: 'Оплачен' },
  { scenario: 'shipping', label: 'В отгрузке' },
];

interface Props {
  scenario: Scenario;
  onSelect: (scenario: Scenario) => void;
}

/** Инструмент проверяющего. В настоящем кабинете этой панели не будет. */
export function DemoBar({ scenario, onSelect }: Props) {
  const listRef = useRef<HTMLDivElement>(null);
  // «Решили подождать» — это тоже подбор, отдельной кнопки у него нет.
  const active = scenario === 'waiting' ? 'matching' : scenario;

  // На телефоне ряд прокручивается: держим выбранную кнопку на виду.
  useEffect(() => {
    const list = listRef.current;
    const button = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!list || !button) return;
    const offset = button.getBoundingClientRect().left - list.getBoundingClientRect().left;
    list.scrollLeft += offset - (list.clientWidth - button.offsetWidth) / 2;
  }, [active]);

  return (
    <aside className="demo" aria-label="Переключатель состояний демо">
      <div className="demo-inner">
        <span className="demo-title">Демо: состояние заявки</span>
        <div className="demo-options" ref={listRef}>
          {OPTIONS.map((option) => (
            <button
              key={option.scenario}
              type="button"
              aria-pressed={option.scenario === active}
              onClick={() => onSelect(option.scenario)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
