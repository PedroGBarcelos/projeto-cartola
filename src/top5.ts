/** Lógica do Cartola: busca rodadas e calcula os Top 5 por posição. */
const API = "https://api.cartola.globo.com";
const TOP = 5;

export const POS = { GOLEIRO: 1, LATERAL: 2, ZAGUEIRO: 3, MEIA: 4, ATACANTE: 5, TECNICO: 6 } as const;

type Scout = Record<string, number>;

interface AtletaRodada {
  apelido: string;
  posicao_id: number;
  clube_id: number;
  pontuacao: number;
  scout?: Scout;
}

interface Pontuados {
  atletas?: Record<string, AtletaRodada>;
  clubes?: Record<string, { abreviacao: string }>;
}

interface Acumulado {
  apelido: string;
  clube: string;
  posicao: number;
  jogos: number;
  pontos: number;
  scout: Scout;
}

export interface Linha {
  pos: number;
  jogador: string;
  clube: string;
  jogos: number;
  valor: number;
  pontos: number;
}

export interface Ranking {
  grupo: string; // Goleiros, Zagueiros...
  titulo: string; // "Mais defesas"
  coluna: string; // rótulo do valor: Defesas, Gols...
  linhas: Linha[];
}

export interface Resultado {
  rodadas: number[];
  geradoEm: string;
  rankings: Ranking[];
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { headers: { "User-Agent": "cartola-top5/1.0" } });
  if (!res.ok) throw new Error(`HTTP ${res.status} em ${path}`);
  return (await res.json()) as T;
}

async function rodadasParaConsultar(n: number): Promise<number[]> {
  const s = await getJson<{ rodada_atual: number; status_mercado: number }>("/mercado/status");
  // status_mercado 1 = mercado aberto (rodada_atual ainda não aconteceu)
  const ultima = s.status_mercado === 1 ? s.rodada_atual - 1 : s.rodada_atual;
  const primeira = Math.max(1, ultima - n + 1);
  return Array.from({ length: ultima - primeira + 1 }, (_, i) => primeira + i);
}

async function acumular(rodadas: number[]): Promise<Acumulado[]> {
  const mapa = new Map<string, Acumulado>();
  const respostas = await Promise.all(
    rodadas.map((r) =>
      getJson<Pontuados>(`/atletas/pontuados/${r}`).catch((e) => {
        console.warn(`Aviso: rodada ${r} indisponível (${(e as Error).message})`);
        return null;
      })
    )
  );
  for (const data of respostas) {
    if (!data?.atletas) continue;
    for (const [id, a] of Object.entries(data.atletas)) {
      let acc = mapa.get(id);
      if (!acc) {
        acc = {
          apelido: a.apelido,
          clube: data.clubes?.[String(a.clube_id)]?.abreviacao ?? String(a.clube_id),
          posicao: a.posicao_id,
          jogos: 0,
          pontos: 0,
          scout: {},
        };
        mapa.set(id, acc);
      }
      acc.jogos += 1;
      acc.pontos += a.pontuacao ?? 0;
      for (const [k, v] of Object.entries(a.scout ?? {})) acc.scout[k] = (acc.scout[k] ?? 0) + v;
    }
  }
  return [...mapa.values()];
}

interface Opcoes {
  grupo: string;
  titulo: string;
  coluna: string;
  posicao: number;
  scout?: string; // omitido = pontuação total
  peso?: number;
  asc?: boolean;
  minJogos?: number;
  somentePositivos?: boolean;
}

function top(todos: Acumulado[], o: Opcoes): Ranking {
  const scoutValor = (a: Acumulado) => (o.scout ? a.scout[o.scout] ?? 0 : a.pontos);
  const valor = (a: Acumulado) => Number(scoutValor(a).toFixed(2));
  const pontos = (a: Acumulado) =>
    o.scout ? Number((scoutValor(a) * (o.peso ?? 1)).toFixed(2)) : Number(a.pontos.toFixed(2));
  const linhas = todos
    .filter((a) => a.posicao === o.posicao && a.jogos >= (o.minJogos ?? 1))
    .filter((a) => !o.somentePositivos || scoutValor(a) > 0)
    .sort((a, b) => {
      const d = o.asc ? scoutValor(a) - scoutValor(b) : scoutValor(b) - scoutValor(a);
      return d !== 0 ? d : b.jogos - a.jogos || b.pontos - a.pontos;
    })
    .slice(0, TOP)
    .map((a, i) => ({
      pos: i + 1,
      jogador: a.apelido,
      clube: a.clube,
      jogos: a.jogos,
      valor: valor(a),
      pontos: pontos(a),
    }));
  return { grupo: o.grupo, titulo: o.titulo, coluna: o.coluna, linhas };
}

export async function gerarTop5(nRodadas = 6): Promise<Resultado> {
  const rodadas = await rodadasParaConsultar(nRodadas);
  const todos = await acumular(rodadas);
  const minVazados = Math.max(1, Math.ceil(nRodadas / 2));
  const p = (grupo: string, posicao: number, titulo: string, coluna: string, scout: string, peso: number): Ranking =>
    top(todos, { grupo, posicao, titulo, coluna, scout, peso, somentePositivos: true });

  const rankings: Ranking[] = [
    top(todos, { grupo: "Goleiros", posicao: POS.GOLEIRO, titulo: "Mais pontuaram", coluna: "Pontos" }),
    p("Goleiros", POS.GOLEIRO, "Mais defesas", "Defesas", "DE", 1.3),
    p("Goleiros", POS.GOLEIRO, "Jogo sem sofrer Gols", "Jogos SG", "SG", 5),
    top(todos, {
      grupo: "Goleiros",
      posicao: POS.GOLEIRO,
      titulo: `Menos vazados (mín. ${minVazados} jogos)`,
      coluna: "Gols sofridos",
      scout: "GS",
      peso: -2,
      asc: true,
      minJogos: minVazados,
    }),
    top(todos, { grupo: "Zagueiros", posicao: POS.ZAGUEIRO, titulo: "Mais pontuaram", coluna: "Pontos" }),
    p("Zagueiros", POS.ZAGUEIRO, "Gols", "Gols", "G", 8),
    p("Zagueiros", POS.ZAGUEIRO, "Desarmes", "Desarmes", "DS", 1.2),
    p("Zagueiros", POS.ZAGUEIRO, "Jogo sem sofrer Gols", "Jogos SG", "SG", 5),
    top(todos, { grupo: "Laterais", posicao: POS.LATERAL, titulo: "Mais pontuaram", coluna: "Pontos" }),
    p("Laterais", POS.LATERAL, "Assistências", "Assist.", "A", 5),
    p("Laterais", POS.LATERAL, "Desarmes", "Desarmes", "DS", 1.2),
    p("Laterais", POS.LATERAL, "Gols", "Gols", "G", 8),
    p("Laterais", POS.LATERAL, "Jogo sem sofrer Gols", "Jogos SG", "SG", 5),
    top(todos, { grupo: "Meias", posicao: POS.MEIA, titulo: "Mais pontuaram", coluna: "Pontos" }),
    p("Meias", POS.MEIA, "Gols", "Gols", "G", 8),
    p("Meias", POS.MEIA, "Desarmes", "Desarmes", "DS", 1.2),
    p("Meias", POS.MEIA, "Assistências", "Assist.", "A", 5),
    top(todos, { grupo: "Atacantes", posicao: POS.ATACANTE, titulo: "Mais pontuaram", coluna: "Pontos" }),
    p("Atacantes", POS.ATACANTE, "Gols", "Gols", "G", 8),
    p("Atacantes", POS.ATACANTE, "Assistências", "Assist.", "A", 5),
    p("Atacantes", POS.ATACANTE, "Desarmes", "Desarmes", "DS", 1.2),
    p("Atacantes", POS.ATACANTE, "Finalizações defendidas", "Finaliz. defendidas", "FD", 1.2),
    top(todos, { grupo: "Técnicos", posicao: POS.TECNICO, titulo: "Mais pontuaram", coluna: "Pontos" }),
    p("Técnicos", POS.TECNICO, "Vitórias", "Vitórias", "V", 1),
  ];

  return { rodadas, geradoEm: new Date().toISOString(), rankings };
}
