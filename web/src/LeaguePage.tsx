import { useEffect, useRef, useState } from "react";

interface Participante {
  posicao: number;
  timeId: number;
  nome: string;
  pontos: number;
  movimento: number | null;
}

interface ResultadoLiga {
  ligaNome: string;
  rodadaSelecionada: number | "total";
  ultimaRodadaDisponivel: number;
  rodadaDados: number;
  participantes: Participante[];
}

interface LeaguePageProps {
  onBack: () => void;
}

export default function LeaguePage({ onBack }: LeaguePageProps) {
  const [dados, setDados] = useState<ResultadoLiga | null>(null);
  const [rodada, setRodada] = useState<number | "total" | null>(null);
  const [mostrarUltimos, setMostrarUltimos] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const requisicao = useRef(0);

  async function carregarRanking(rodadaSolicitada?: number | "total") {
    const idRequisicao = ++requisicao.current;
    setCarregando(true);
    setErro(null);

    try {
      const query = rodadaSolicitada === undefined ? "" : `?rodada=${rodadaSolicitada}`;
      const response = await fetch(`/api/liga/ranking${query}`);
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.erro ?? `Erro ${response.status}`);
      }

      const resultado = (await response.json()) as ResultadoLiga;
      if (idRequisicao !== requisicao.current) return;
      setDados(resultado);
      setRodada(resultado.rodadaSelecionada);
    } catch (e) {
      if (idRequisicao !== requisicao.current) return;
      setErro(e instanceof Error ? e.message : "Não foi possível carregar o ranking da liga.");
    } finally {
      if (idRequisicao === requisicao.current) setCarregando(false);
    }
  }

  useEffect(() => {
    void carregarRanking();
  }, []);

  const participantes = dados
    ? mostrarUltimos
      ? dados.participantes.slice(-4)
      : dados.participantes
    : [];

  return (
    <main className="liga-pagina">
      <header>
        <button type="button" onClick={onBack}>← Voltar ao Top 5</button>
        <h1>{dados?.ligaNome ?? "LIDERA FLU NA LIGA"}</h1>
        {dados && (
          <p className="sub">
            {dados.rodadaSelecionada === "total"
              ? `Pontuação total acumulada até a rodada ${dados.rodadaDados}`
              : `Pontuação da rodada ${dados.rodadaDados}`}
          </p>
        )}
        <div className="controles">
          <label>
            Rodada
            <select
              value={rodada ?? ""}
              onChange={(e) =>
                void carregarRanking(e.target.value === "total" ? "total" : Number(e.target.value))
              }
              disabled={!dados || carregando}
            >
              <option value="total">Total</option>
              {dados &&
                Array.from(
                  { length: dados.ultimaRodadaDisponivel },
                  (_, index) => index + 1
                ).map((value) => (
                  <option key={value} value={value}>Rodada {value}</option>
                ))}
            </select>
          </label>
          <button
            type="button"
            className={mostrarUltimos ? "ativa" : ""}
            onClick={() => setMostrarUltimos((atual) => !atual)}
            disabled={!dados}
          >
            {mostrarUltimos ? "Mostrar todos" : "Mostrar os 4 últimos"}
          </button>
        </div>
      </header>

      {carregando && <p className="aviso">Carregando classificação…</p>}
      {erro && <p className="aviso erro">{erro}</p>}
      {dados &&
        dados.rodadaDados <
          (dados.rodadaSelecionada === "total"
            ? dados.ultimaRodadaDisponivel
            : dados.rodadaSelecionada) && (
        <p className="aviso">
          A pontuação solicitada ainda não está disponível por completo; exibindo dados até a rodada {dados.rodadaDados}.
        </p>
      )}

      {!carregando && dados && (
        <section className="card liga-tabela">
          <table>
            <thead>
              <tr>
                <th>Pos.</th>
                <th>Time</th>
                <th>{dados.rodadaSelecionada === "total" ? "Pontos totais" : "Pontos na rodada"}</th>
                {dados.rodadaSelecionada === "total" && (
                  <th className="diferenca-header" aria-label="Diferença para o colocado acima"></th>
                )}
                <th></th>
              </tr>
            </thead>
            <tbody>
              {participantes.map((participante) => {
                const acima = dados.participantes[participante.posicao - 2];
                const diferenca = acima ? Math.round(acima.pontos - participante.pontos) : null;
                const classeLinha =
                  dados.rodadaSelecionada === "total" && participante.posicao <= 2
                    ? "primeiros-geral"
                    : participante.posicao > dados.participantes.length - 4
                      ? "ultimos-colocados"
                      : "";
                return (
                  <tr
                    key={participante.timeId}
                    className={classeLinha}
                  >
                    <td>{participante.posicao}º</td>
                    <td>
                      {participante.nome}
                      {dados.rodadaSelecionada === "total" &&
                        participante.movimento !== null &&
                        participante.movimento !== 0 && (
                          <span
                            className={`movimento-posicao ${
                              participante.movimento > 0 ? "subiu" : "desceu"
                            }`}
                            title={`${Math.abs(participante.movimento)} posição(ões) ${
                              participante.movimento > 0 ? "acima" : "abaixo"
                            } em relação à rodada anterior`}
                          >
                            {participante.movimento > 0 ? "↑" : "↓"}
                            {Math.abs(participante.movimento)}
                          </span>
                        )}
                    </td>
                    <td className="destaque">{participante.pontos.toFixed(2)}</td>
                    {dados.rodadaSelecionada === "total" && (
                      <td className="diferenca-pontos">
                        {acima && diferenca !== null && (
                          <span title={`Diferença para ${acima.nome}: ${diferenca} pontos`}>
                            {diferenca}
                          </span>
                        )}
                      </td>
                    )}
                    <td>
                      <button
                        type="button"
                        className="perfil-botao"
                        disabled
                        title="O perfil será implementado em uma próxima etapa."
                      >
                        Perfil
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}
    </main>
  );
}
