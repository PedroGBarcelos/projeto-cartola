/** API: GET /api/top5?rodadas=6 (cache de 10 min). */
import express from "express";
import { gerarRankingLiga } from "./liga";
import { gerarTop5, type Resultado } from "./top5";

export const app = express();
const TTL = 10 * 60 * 1000;
const cache = new Map<number, { em: number; dados: Resultado }>();

app.get("/api/top5", async (req, res) => {
  const n = Math.min(20, Math.max(1, Number(req.query.rodadas ?? 6) || 6));
  const hit = cache.get(n);
  if (hit && Date.now() - hit.em < TTL) return res.json(hit.dados);
  try {
    const dados = await gerarTop5(n);
    cache.set(n, { em: Date.now(), dados });
    res.json(dados);
  } catch (e) {
    console.error(e);
    res.status(502).json({ erro: "Não foi possível consultar a API do Cartola agora." });
  }
});

app.get("/api/liga/ranking", async (req, res) => {
  let rodada: number | "total" | undefined;
  if (req.query.rodada !== undefined) {
    if (req.query.rodada === "total") {
      rodada = "total";
    } else if (typeof req.query.rodada === "string" && /^\d+$/.test(req.query.rodada)) {
      rodada = Number(req.query.rodada);
    } else {
      return res.status(400).json({ erro: "Informe um número de rodada válido." });
    }
  }

  try {
    const dados = await gerarRankingLiga(rodada);
    res.json(dados);
  } catch (e) {
    if (e instanceof RangeError) {
      return res.status(400).json({ erro: e.message });
    }
    console.error(e);
    const mensagem = e instanceof Error ? e.message : "Não foi possível consultar a classificação da liga.";
    res.status(502).json({ erro: mensagem });
  }
});
