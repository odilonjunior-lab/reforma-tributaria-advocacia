import { NavLink, Outlet } from "react-router-dom";
import { alertasAtivos, classificarEventos } from "../domain/calendario";
import { useApp } from "./contexto";

const GESTAO = [
  { to: "/", label: "Painel", fim: true },
  { to: "/clientes", label: "Clientes" },
  { to: "/processos", label: "Processos" },
  { to: "/prazos", label: "Prazos" },
  { to: "/propostas", label: "Propostas" },
];

const MODULO = [
  { to: "/reforma", label: "Diagnóstico" },
  { to: "/reforma/honorarios", label: "Honorários" },
  { to: "/reforma/contratos", label: "Contratos" },
  { to: "/reforma/calendario", label: "Calendário" },
  { to: "/reforma/base-legal", label: "Base legal" },
  { to: "/reforma/parametros", label: "Parâmetros" },
];

export function Shell() {
  const { parametros, lidos } = useApp();
  const ativos = alertasAtivos(classificarEventos(parametros.eventos, new Date()), lidos);

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="mark">AO</span>
          <div>
            <strong>AdvocaciaOS</strong>
            <small>demonstração</small>
          </div>
        </div>
        <p className="side-label">Gestão</p>
        <nav>
          {GESTAO.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.fim} className={({ isActive }) => (isActive ? "active" : "")}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <p className="side-label">Módulo</p>
        <nav>
          {MODULO.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? "active" : "")}>
              {item.label}
              {item.to === "/reforma/calendario" && ativos.length > 0 ? (
                <em data-testid="alerta-contagem">{ativos.length}</em>
              ) : null}
            </NavLink>
          ))}
        </nav>
        <p className="side-foot">Dados fictícios. Sem conexão com a API de produção.</p>
      </aside>
      <div className="workspace">
        <div className="banner">
          Protótipo com escritório, clientes e processos inventados. Não é parecer jurídico. A CBS de 2027 segue provisória.
        </div>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
