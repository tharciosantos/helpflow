/**
 * Faz o parse seguro de JSON de uma requisição HTTP.
 * Aceita apenas objetos JSON (exclui null, arrays e primitivos), devolvendo
 * `{ ok: false, data: null }` em JSON malformado para a rota responder 400.
 */
export async function parseJsonBody(req) {
  try {
    const body = await req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return { ok: false, data: null };
    }
    return { ok: true, data: body };
  } catch {
    return { ok: false, data: null };
  }
}
