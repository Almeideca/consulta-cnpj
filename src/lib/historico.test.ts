import { describe, expect, it } from 'vitest'
import { adicionar, carregar, MAXIMO, salvar, type Recente } from './historico'

function memoria(inicial: Record<string, string> = {}) {
  const dados = { ...inicial }
  return {
    getItem: (k: string) => dados[k] ?? null,
    setItem: (k: string, v: string) => { dados[k] = v },
  }
}

const item = (n: number): Recente => ({ cnpj: String(n).padStart(14, '0'), nome: `Empresa ${n}` })

describe('histórico de consultas', () => {
  it('coloca a última consulta no topo sem duplicar', () => {
    const lista = adicionar(adicionar(adicionar([], item(1)), item(2)), item(1))
    expect(lista.map((r) => r.nome)).toEqual(['Empresa 1', 'Empresa 2'])
  })

  it(`guarda no máximo ${MAXIMO} consultas`, () => {
    let lista: Recente[] = []
    for (let i = 1; i <= 10; i++) lista = adicionar(lista, item(i))
    expect(lista).toHaveLength(MAXIMO)
    expect(lista[0].nome).toBe('Empresa 10')
  })

  it('salva e carrega do armazenamento', () => {
    const m = memoria()
    salvar([item(1), item(2)], m)
    expect(carregar(m)).toEqual([item(1), item(2)])
  })

  it('ignora dado corrompido ou em formato errado', () => {
    expect(carregar(memoria({ 'consulta-cnpj:recentes': '{quebrado' }))).toEqual([])
    expect(carregar(memoria({ 'consulta-cnpj:recentes': '{"a":1}' }))).toEqual([])
    expect(carregar(memoria({ 'consulta-cnpj:recentes': '[{"cnpj":1},{"cnpj":"x","nome":"ok"}]' }))).toEqual([{ cnpj: 'x', nome: 'ok' }])
  })

  it('não quebra se o navegador recusar salvar', () => {
    expect(() => salvar([item(1)], { setItem: () => { throw new Error('cota') } })).not.toThrow()
  })
})
