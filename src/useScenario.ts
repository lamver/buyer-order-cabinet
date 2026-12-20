import { useEffect, useState } from 'react';
import { parseScenario, type Scenario } from './domain/status';

/** Состояние хранится в ?state=…, поэтому любой экран можно открыть по ссылке. */
export function useScenario() {
  const [scenario, setScenario] = useState<Scenario>(() => parseScenario(window.location.search));

  useEffect(() => {
    const onPopState = () => setScenario(parseScenario(window.location.search));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const select = (next: Scenario) => {
    if (next === scenario) return;
    window.history.pushState(null, '', `?state=${next}`);
    setScenario(next);
  };

  return [scenario, select] as const;
}
