import { SCENARIOS, SCENARIO_CONFIG, type Scenario } from '../domain/status';

interface Props {
  scenario: Scenario;
  onSelect: (scenario: Scenario) => void;
}

/** Инструмент проверяющего. В настоящем кабинете этой панели не будет. */
export function DemoBar({ scenario, onSelect }: Props) {
  return (
    <aside className="demo" aria-label="Переключатель состояний демо">
      <div className="demo-inner">
        <span className="demo-title">Демо: состояние заявки</span>
        <div className="demo-options">
          {SCENARIOS.map((id) => (
            <button key={id} type="button" aria-pressed={id === scenario} onClick={() => onSelect(id)}>
              {SCENARIO_CONFIG[id].demoLabel}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
