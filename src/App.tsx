import { HashRouter, Route, Routes } from "react-router-dom";
import { BaseLegal } from "./pages/BaseLegal";
import { Calendario } from "./pages/Calendario";
import { Contratos } from "./pages/Contratos";
import { Diagnostico } from "./pages/Diagnostico";
import { ClienteDetalhe, Clientes, Prazos, Processos, Propostas } from "./pages/Gestao";
import { Honorarios } from "./pages/Honorarios";
import { Painel } from "./pages/Painel";
import { Parametros } from "./pages/Parametros";
import { AppProvider } from "./shell/contexto";
import { Shell } from "./shell/Shell";

export function App() {
  return (
    <AppProvider>
      <HashRouter>
        <Routes>
          <Route element={<Shell />}>
            <Route index element={<Painel />} />
            <Route path="clientes" element={<Clientes />} />
            <Route path="clientes/:id" element={<ClienteDetalhe />} />
            <Route path="processos" element={<Processos />} />
            <Route path="prazos" element={<Prazos />} />
            <Route path="propostas" element={<Propostas />} />
            <Route path="reforma" element={<Diagnostico />} />
            <Route path="reforma/honorarios" element={<Honorarios />} />
            <Route path="reforma/contratos" element={<Contratos />} />
            <Route path="reforma/calendario" element={<Calendario />} />
            <Route path="reforma/base-legal" element={<BaseLegal />} />
            <Route path="reforma/parametros" element={<Parametros />} />
            <Route path="*" element={<Painel />} />
          </Route>
        </Routes>
      </HashRouter>
    </AppProvider>
  );
}
