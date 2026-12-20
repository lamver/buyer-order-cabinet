import { useRef } from 'react';
import { plural } from '../domain/format';
import { STAGES, type OrderView, type Scenario } from '../domain/status';

interface Props {
  view: OrderView;
  onSelect: (scenario: Scenario) => void;
}

const STATE_TEXT = { done: 'Пройден', current: 'Сейчас', next: 'Впереди' };

export function StatusPanel({ view, onSelect }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { matched, pending } = view.summary;

  // После решения кнопки исчезают: показываем новый статус и переводим на него фокус.
  const decide = (next: Scenario) => {
    onSelect(next);
    requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: true });
      headingRef.current?.scrollIntoView({ block: 'nearest' });
    });
  };

  return (
    <section className="panel status" aria-labelledby="status-title">
      <div aria-live="polite">
        <h2 id="status-title" ref={headingRef} tabIndex={-1}>
          {view.headline}
        </h2>
        <p className="status-details">{view.details}</p>
      </div>

      <ol className="stages" aria-label="Этапы обработки заявки">
        {STAGES.map((stage, index) => {
          const state =
            index < view.stageIndex || view.isComplete ? 'done' : index === view.stageIndex ? 'current' : 'next';
          return (
            <li key={stage.id} data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
              <span className="stage-title">{stage.title}</span>
              {state === 'done' && (
                <span className="stage-state" aria-hidden="true">
                  ✓
                </span>
              )}
              <span className={state === 'current' ? 'stage-state' : 'sr-only'}>{STATE_TEXT[state]}</span>
            </li>
          );
        })}
      </ol>

      <dl className="guidance">
        <div data-attention={view.action !== null}>
          <dt>Что нужно от вас</dt>
          <dd>{view.action ?? 'Сейчас ничего не требуется.'}</dd>
          {view.scenario === 'approval' && (
            <dd className="decision">
              <button type="button" className="button primary" onClick={() => decide('invoice')}>
                Заказать {plural(matched, 'позицию', 'позиции', 'позиций')}
              </button>
              {pending > 0 && (
                <button type="button" className="button" onClick={() => decide('waiting')}>
                  Подождать подбора
                </button>
              )}
            </dd>
          )}
        </div>
        <div>
          <dt>Что будет дальше</dt>
          <dd>{view.next}</dd>
        </div>
      </dl>
    </section>
  );
}
