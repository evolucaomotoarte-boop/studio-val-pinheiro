// Extrai as funções puras do App.jsx (leitura de títulos, conflitos, clientes, contatos) para testar sem navegador.
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export async function carregar() {
  const s = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  const corte = (a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error("trecho não encontrado: " + a); return s.slice(i, j); };
  const codigo = [
    corte("const FORMAS_PAGAMENTO", "\n"),
    corte("const fmt = ", "function isoLocal"),
    corte("function isoLocal", "function saudacao"),
    corte("const FORMA_DIVIDIDO", "function DividirPagamento"),
    corte("const semAcento", "function lerTokenAgenda"),
    corte("const DDD_PADRAO", "// Cartão do Início"),
    "export { lerTituloEvento, registroDoEvento, eventoParaItem, analisarDia, limparTelefone, mostrarTelefone, lerContatos, sugerirContatos, montarClientes, textoLembrete, isoLocal, today, listaPartes, somaPartes, erroDivisao, repartirPagamento, partesPagamento, textoPagamento };",
  ].join("\n");
  const arq = join(mkdtempSync(join(tmpdir(), "val-")), "puro.mjs");
  writeFileSync(arq, codigo);
  return import(pathToFileURL(arq).href);
}
