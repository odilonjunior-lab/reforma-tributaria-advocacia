import type { EventoTransicao } from "./types";

export type EstadoEvento = "passado" | "em_curso" | "proximo" | "futuro";

export interface EventoClassificado extends EventoTransicao {
  estado: EstadoEvento;
  dias: number;
}

export function parseIsoDate(iso: string): Date {
  const [ano, mes, dia] = iso.split("-").map(Number);
  return new Date(ano, (mes ?? 1) - 1, dia ?? 1);
}

export function isoDe(data: Date): string {
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${data.getFullYear()}-${mes}-${dia}`;
}

function inicioDoDia(data: Date): Date {
  return new Date(data.getFullYear(), data.getMonth(), data.getDate());
}

export function estadoDoEvento(evento: EventoTransicao, hoje: Date): EstadoEvento {
  const hojeMs = inicioDoDia(hoje).getTime();
  const inicio = inicioDoDia(parseIsoDate(evento.inicio)).getTime();
  const fim = inicioDoDia(parseIsoDate(evento.fim ?? evento.inicio)).getTime();
  if (hojeMs > fim) return "passado";
  if (hojeMs >= inicio && hojeMs <= fim) return "em_curso";
  const dias = (inicio - hojeMs) / 86_400_000;
  if (dias <= 45) return "proximo";
  return "futuro";
}

export function classificarEventos(eventos: EventoTransicao[], hoje: Date): EventoClassificado[] {
  return [...eventos]
    .map((evento) => {
      const inicio = inicioDoDia(parseIsoDate(evento.inicio)).getTime();
      const hojeMs = inicioDoDia(hoje).getTime();
      const dias = Math.round((inicio - hojeMs) / 86_400_000);
      return { ...evento, estado: estadoDoEvento(evento, hoje), dias };
    })
    .sort((a, b) => a.inicio.localeCompare(b.inicio) || a.titulo.localeCompare(b.titulo));
}

export function alertasAtivos(eventos: EventoClassificado[], lidos: readonly string[]): EventoClassificado[] {
  return eventos.filter(
    (evento) =>
      (evento.estado === "proximo" || evento.estado === "em_curso") &&
      evento.gravidade !== "info" &&
      !lidos.includes(evento.id),
  );
}
