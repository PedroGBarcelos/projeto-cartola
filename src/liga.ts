const API = "https://api.cartola.globo.com";
const LIGA_ID = 3995574;
const LIGA_NOME = "LIDERA FLU NA LIGA";
const PARTICIPANTES_IDS = [
  122962, 8548713, 243088, 21528, 20095, 10864556, 47601500, 49386509, 8374928,
  8561216, 9379641, 14742908, 749453, 49834703, 51027380, 26484405, 26133371,
  47861185, 320192,
];

interface StatusMercado {
  rodada_atual: number;
}

interface DadosTime {
  time: { time_id: number; nome: string };
  rodada_atual: number;
  pontos: number | null;
  pontos_campeonato: number | null;
}

export interface ParticipanteLiga {
  posicao: number;
  timeId: number;
  nome: string;
  pontos: number;
  movimento: number | null;
}

export interface ResultadoLiga {
  ligaId: number;
  ligaNome: string;
  rodadaSelecionada: number | "total";
  ultimaRodadaDisponivel: number;
  rodadaDados: number;
  participantes: ParticipanteLiga[];
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { headers: { "User-Agent": "cartola-top5/1.0" } });
  if (!res.ok) throw new Error(`HTTP ${res.status} em ${path}`);
  return (await res.json()) as T;
}

function classificar(times: DadosTime[], usarAcumulado: boolean): ParticipanteLiga[] {
  return times
    .map((time) => ({
      timeId: time.time.time_id,
      nome: time.time.nome.trim(),
      pontosExatos: (usarAcumulado ? time.pontos_campeonato : time.pontos) ?? 0,
    }))
    .sort((a, b) => b.pontosExatos - a.pontosExatos || a.nome.localeCompare(b.nome, "pt-BR"))
    .map((time, index) => ({
      posicao: index + 1,
      timeId: time.timeId,
      nome: time.nome,
      pontos: Number(time.pontosExatos.toFixed(2)),
      movimento: null,
    }));
}

export async function gerarRankingLiga(
  rodadaSolicitada?: number | "total"
): Promise<ResultadoLiga> {
  const status = await getJson<StatusMercado>("/mercado/status");

  if (
    typeof rodadaSolicitada === "number" &&
    (!Number.isInteger(rodadaSolicitada) ||
      rodadaSolicitada < 1 ||
      rodadaSolicitada > status.rodada_atual)
  ) {
    throw new RangeError(`A rodada deve estar entre 1 e ${status.rodada_atual}.`);
  }
  const rodadaParaConsultar =
    typeof rodadaSolicitada === "number" ? rodadaSolicitada : status.rodada_atual;

  const times = await Promise.all(
    PARTICIPANTES_IDS.map((id) => getJson<DadosTime>(`/time/id/${id}/${rodadaParaConsultar}`))
  );
  const rodadasDisponiveis = new Set(times.map((time) => time.rodada_atual));
  if (rodadasDisponiveis.size !== 1) {
    throw new Error("A API do Cartola retornou rodadas diferentes para os participantes.");
  }
  const ultimaRodadaDisponivel = times[0].rodada_atual;
  if (typeof rodadaSolicitada === "number" && rodadaSolicitada > ultimaRodadaDisponivel) {
    throw new RangeError(
      `A rodada ${rodadaSolicitada} ainda não está disponível na API. Última rodada disponível: ${ultimaRodadaDisponivel}.`
    );
  }
  const rodadaSelecionada = rodadaSolicitada ?? ultimaRodadaDisponivel;

  let participantes = classificar(times, rodadaSelecionada === "total");
  if (rodadaSelecionada === "total" && ultimaRodadaDisponivel > 1) {
    const rodadaAnterior = ultimaRodadaDisponivel - 1;
    const timesAnteriores = await Promise.all(
      PARTICIPANTES_IDS.map((id) => getJson<DadosTime>(`/time/id/${id}/${rodadaAnterior}`))
    );
    if (timesAnteriores.some((time) => time.rodada_atual !== rodadaAnterior)) {
      throw new Error("A API do Cartola ainda não disponibilizou os dados da rodada anterior.");
    }

    const posicoesAnteriores = new Map(
      classificar(timesAnteriores, true).map((time) => [time.timeId, time.posicao])
    );
    participantes = participantes.map((time) => {
      const posicaoAnterior = posicoesAnteriores.get(time.timeId);
      return {
        ...time,
        movimento: posicaoAnterior === undefined ? null : posicaoAnterior - time.posicao,
      };
    });
  }

  return {
    ligaId: LIGA_ID,
    ligaNome: LIGA_NOME,
    rodadaSelecionada,
    ultimaRodadaDisponivel,
    rodadaDados: times[0].rodada_atual,
    participantes,
  };
}
