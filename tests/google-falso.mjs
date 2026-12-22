// Um Google Agenda de mentira, em memória, para testar a função sem rede.
export function googleFalso({ papel = "writer", eventos = [] } = {}) {
  const banco = new Map(eventos.map(e => [e.id, { status: "confirmed", etag: '"1"', ...e }]));
  const chamadas = [];
  let falhar = null;   // (metodo, caminho) => status | null
  const api = async (metodo, caminho, corpo, cab) => {
    chamadas.push(metodo + " " + caminho.split("?")[0]);
    const f = falhar && falhar(metodo, caminho);
    if (f === "erro") throw new Error("rede");
    if (f) return { status: f, json: null };
    const [rota, qs] = caminho.split("?");
    if (metodo === "GET" && rota === "/events") {
      const q = new URLSearchParams(qs);
      const min = new Date(q.get("timeMin")), max = q.get("timeMax") ? new Date(q.get("timeMax")) : new Date(8640000000000000);
      const items = [...banco.values()].filter(e => e.status !== "cancelled" && new Date(e.end.dateTime) > min && new Date(e.start.dateTime) < max)
        .sort((a, b) => new Date(a.start.dateTime) - new Date(b.start.dateTime));
      return { status: 200, json: { accessRole: papel, items } };
    }
    const id = decodeURIComponent(rota.replace("/events/", ""));
    if (metodo === "POST" && rota === "/events") {
      if (papel === "reader") return { status: 403, json: null };
      if (banco.has(corpo.id)) return { status: 409, json: null };
      banco.set(corpo.id, { ...corpo, status: "confirmed", etag: '"1"' });
      return { status: 200, json: banco.get(corpo.id) };
    }
    const e = banco.get(id);
    if (metodo === "GET") return e ? { status: 200, json: e } : { status: 404, json: null };
    if (metodo === "PATCH") {
      if (!e || e.status === "cancelled") return { status: 404, json: null };
      if (cab && cab["If-Match"] && cab["If-Match"] !== e.etag) return { status: 412, json: null };
      Object.assign(e, corpo, { etag: `"${Number(e.etag.replace(/"/g, "")) + 1}"` });
      return { status: 200, json: e };
    }
    if (metodo === "DELETE") { if (!e || e.status === "cancelled") return { status: 410, json: null }; e.status = "cancelled"; return { status: 204, json: null }; }
    return { status: 400, json: null };
  };
  return { api, banco, chamadas, falharQuando: (fn) => { falhar = fn; } };
}
