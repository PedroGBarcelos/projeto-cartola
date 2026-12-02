/** CLI: npm start [-- N]  -> imprime os Top 5 no terminal e salva top5.json */
import { writeFileSync } from "node:fs";
import { gerarTop5 } from "./top5";

const n = Number(process.argv[2] ?? 6);
const res = await gerarTop5(n);
console.log(`\nCartola FC — rodadas ${res.rodadas[0]} a ${res.rodadas.at(-1)}`);
for (const r of res.rankings) {
  console.log(`\n=== ${r.grupo.toUpperCase()} — ${r.titulo} ===`);
  if (r.linhas.length === 0) console.log("(sem dados)");
  else
    console.table(
      r.linhas.map((l) => ({ "#": l.pos, Jogador: l.jogador, Clube: l.clube, Jogos: l.jogos, [r.coluna]: l.valor, Pontos: l.pontos }))
    );
}
writeFileSync("top5.json", JSON.stringify(res, null, 2));
console.log("\nResultado salvo em top5.json");
