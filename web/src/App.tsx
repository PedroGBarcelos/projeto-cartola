import { useEffect, useMemo, useState } from "react";
import LeaguePage from "./LeaguePage";

interface Linha { pos: number; jogador: string; clube: string; jogos: number; valor: number; pontos: number }
interface Ranking { grupo: string; titulo: string; coluna: string; linhas: Linha[] }
interface Resultado { rodadas: number[]; geradoEm: string; rankings: Ranking[] }

const GRUPOS = ["Goleiros", "Zagueiros", "Laterais", "Meias", "Atacantes", "Técnicos"];

export default function App() {
  const [n, setN] = useState(6);
  const [grupo, setGrupo] = useState("Todos");
  const [dados, setDados] = useState<Resultado | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [pagina, setPagina] = useState<"top5" | "liga">("top5");

  useEffect(() => {
    setCarregando(true);
    setErro(null);
    fetch(`/api/top5?rodadas=${n}`)
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json().catch(() => null))?.erro ?? `Erro ${r.status}`);
        return r.json() as Promise<Resultado>;
      })
      .then(setDados)
      .catch((e: Error) => setErro(e.message))
      .finally(() => setCarregando(false));
  }, [n]);

  const visiveis = useMemo(
    () => (dados?.rankings ?? []).filter((r) => grupo === "Todos" || r.grupo === grupo),
    [dados, grupo]
  );

  if (pagina === "liga") return <LeaguePage onBack={() => setPagina("top5")} />;

  return (
    <main>
      <header>
        <h1>LIDERA FLU NA LIGA</h1>
        <button type="button" onClick={() => setPagina("liga")}>Ranking da liga</button>
        {dados && (
          <p className="sub">
            Rodadas {dados.rodadas[0]} a {dados.rodadas.at(-1)}
          </p>
        )}
        <div className="controles">
          <label>
            Últimas
            <select value={n} onChange={(e) => setN(Number(e.target.value))}>
              {[1, 2, 3, 4, 5, 6, 8, 10].map((v) => (
                <option key={v} value={v}>{v} rodadas</option>
              ))}
            </select>
          </label>
          <div className="abas">
            {["Todos", ...GRUPOS].map((g) => (
              <button key={g} data-grupo={g} className={g === grupo ? "ativa" : ""} onClick={() => setGrupo(g)}>
                {g}
              </button>
            ))}
          </div>
        </div>
      </header>

      {carregando && <p className="aviso">Carregando…</p>}
      {erro && <p className="aviso erro">{erro}</p>}

      <section className="grade">
        {!carregando &&
          visiveis.map((r) => (
            <article key={`${r.grupo}-${r.titulo}`} className="card" data-grupo={r.grupo}>
              <h2>
                <span>{r.grupo}</span> {r.titulo}
              </h2>
              {r.linhas.length === 0 ? (
                <p className="vazio">Sem dados</p>
              ) : (
                <table>
                  <thead>
                    <tr><th>#</th><th>Jogador</th><th>Jogos</th><th>{r.coluna}</th><th>Pts</th></tr>
                  </thead>
                  <tbody>
                    {r.linhas.map((l) => (
                      <tr key={l.pos + l.jogador}>
                        <td>{l.pos}</td>
                        <td>{l.jogador} <small>{l.clube}</small></td>
                        <td>{l.jogos}</td>
                        <td className="destaque">{l.valor}</td>
                        <td>{l.pontos}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </article>
          ))}
      </section>
    </main>
  );
}
