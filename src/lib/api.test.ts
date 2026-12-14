import { describe, expect, it, vi } from 'vitest'
import { consultar, ErroConsulta, URL_API } from './api'
import { respostaFicticia } from './exemplo'

function resposta(status: number, corpo: unknown = {}) {
  return vi.fn(async () => new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } }))
}

async function erroDe(promessa: Promise<unknown>): Promise<ErroConsulta> {
  try {
    await promessa
  } catch (e) {
    return e as ErroConsulta
  }
  throw new Error('deveria ter falhado')
}

describe('consultar', () => {
  it('chama a BrasilAPI e devolve a empresa já mapeada', async () => {
    const f = resposta(200, respostaFicticia)
    const empresa = await consultar('98765432000198', { fetch: f })
    expect(f).toHaveBeenCalledWith(URL_API + '98765432000198', expect.anything())
    expect(empresa.razaoSocial).toBe('PADARIA PAO QUENTE LTDA')
    expect(empresa.regime).toBe('Simples Nacional')
  })

  it.each([
    [404, 'nao_encontrado', 'Nenhuma empresa encontrada'],
    [400, 'invalido', 'não reconhece'],
    [429, 'limite', 'Muitas consultas'],
    [500, 'servidor', 'erro 500'],
  ])('HTTP %i vira erro "%s" com mensagem clara', async (status, tipo, trecho) => {
    const erro = await erroDe(consultar('98765432000198', { fetch: resposta(status, { message: 'x' }) }))
    expect(erro).toBeInstanceOf(ErroConsulta)
    expect(erro.tipo).toBe(tipo)
    expect(erro.message).toContain(trecho)
  })

  it('mostra o CNPJ formatado na mensagem de não encontrado', async () => {
    const erro = await erroDe(consultar('98765432000198', { fetch: resposta(404) }))
    expect(erro.message).toContain('98.765.432/0001-98')
  })

  it('falha de rede vira erro "rede"', async () => {
    const f = vi.fn(async () => { throw new TypeError('Failed to fetch') })
    const erro = await erroDe(consultar('98765432000198', { fetch: f }))
    expect(erro.tipo).toBe('rede')
  })

  it('cancelamento feito por quem chamou não vira mensagem de erro', async () => {
    const controle = new AbortController()
    const f = vi.fn((_url: string, init?: RequestInit) => new Promise<Response>((_, rejeitar) => {
      init?.signal?.addEventListener('abort', () => rejeitar(new DOMException('cancelado', 'AbortError')))
    }))
    const promessa = consultar('98765432000198', { fetch: f as typeof fetch, signal: controle.signal })
    controle.abort()
    const erro = await erroDe(promessa)
    expect(erro).not.toBeInstanceOf(ErroConsulta)
    expect((erro as unknown as DOMException).name).toBe('AbortError')
  })
})
