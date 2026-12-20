import { STAGES, type OrderView, type Scenario } from '../domain/status';

interface Props {
  view: OrderView;
  onSelect: (scenario: Scenario) => void;
}

export function StatusPanel({ view, onSelect }: Props) {
  return (
    <section className="panel status" aria-labelledby="status-title">
      <div aria-live="polite">
        <h2 id="status-title">{view.headline}</h2>
        <p className="status-details">{view.details}</p>
      </div>

      <ol className="stages" aria-label="Этапы обработки заявки">
        {STAGES.map((stage, index) => {
          const state =
            index < view.stageIndex || view.isComplete ? 'done' : index === view.stageIndex ? 'current' : 'next';
          return (
            <li key={stage.id} data-state={state} aria-current={index === view.stageIndex ? 'step' : undefined}>
              <span className="stage-title">{stage.title}</span>
              <span className="stage-state">
                {state === 'done' ? 'Пройден' : state === 'current' ? 'Сейчас' : 'Впереди'}
              </span>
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
              <button type="button" className="button primary" onClick={() => onSelect('invoice')}>
                Заказать 9 позиций
              </button>
              <button type="button" className="button" onClick={() => onSelect('matching')}>
                Подождать подбора
              </button>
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
