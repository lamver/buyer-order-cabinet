import { DemoBar } from './components/DemoBar';
import { ItemsTable } from './components/ItemsTable';
import { Requisites } from './components/Requisites';
import { StatusPanel } from './components/StatusPanel';
import { SummaryPanel } from './components/SummaryPanel';
import { order } from './domain/order';
import { getOrderView } from './domain/status';
import { useScenario } from './useScenario';

export function App() {
  const [scenario, setScenario] = useScenario();
  const view = getOrderView(order, scenario);

  return (
    <>
      <DemoBar scenario={scenario} onSelect={setScenario} />
      <div className="page">
        <header className="page-header">
          <h1>Заявка №&nbsp;{order.number}</h1>
          <p>{order.payer.name}</p>
        </header>
        <main>
          <div className="overview">
            <StatusPanel view={view} onSelect={setScenario} />
            <SummaryPanel view={view} invoice={order.invoice} />
          </div>
          <ItemsTable view={view} />
          <Requisites payer={order.payer} />
        </main>
        <footer className="page-footer">
          Учебный прототип. Все реквизиты и документы вымышлены, счёт не предназначен для оплаты. Учебный PDF
          один для всех состояний демо, поэтому в нём всегда указано «не оплачено».
        </footer>
      </div>
    </>
  );
}
