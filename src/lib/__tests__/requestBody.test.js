import { describe, it, expect } from 'vitest';
import { parseJsonBody } from '../requestBody';

describe('parseJsonBody', () => {
  it('retorna ok: true com data quando o JSON é um objeto válido', async () => {
    const req = new Request('http://localhost/api/test', {
      method: 'POST',
      body: JSON.stringify({ title: 'Chamado válido' }),
      headers: { 'Content-Type': 'application/json' },
    });

    const result = await parseJsonBody(req);
    expect(result).toEqual({ ok: true, data: { title: 'Chamado válido' } });
  });

  it('retorna ok: false quando o JSON está malformado', async () => {
    const req = new Request('http://localhost/api/test', {
      method: 'POST',
      body: '{ invalido',
      headers: { 'Content-Type': 'application/json' },
    });

    const result = await parseJsonBody(req);
    expect(result).toEqual({ ok: false, data: null });
  });

  it('rejeita null e valores primitivos', async () => {
    for (const payload of ['null', '"texto"', '123', 'true']) {
      const req = new Request('http://localhost/api/test', {
        method: 'POST',
        body: payload,
        headers: { 'Content-Type': 'application/json' },
      });
      const result = await parseJsonBody(req);
      expect(result, payload).toEqual({ ok: false, data: null });
    }
  });

  it('rejeita arrays JSON', async () => {
    const req = new Request('http://localhost/api/test', {
      method: 'POST',
      body: JSON.stringify([{ title: 'A' }]),
      headers: { 'Content-Type': 'application/json' },
    });

    const result = await parseJsonBody(req);
    expect(result).toEqual({ ok: false, data: null });
  });
});
