/** Consultas recentes, guardadas só no navegador (localStorage). */

export interface Recente { cnpj: string; nome: string }

const CHAVE = 'consulta-cnpj:recentes'
export const MAXIMO = 6

/** Coloca a consulta no topo, sem repetir o mesmo CNPJ, e limita o tamanho. */
export function adicionar(lista: Recente[], item: Recente): Recente[] {
  return [item, ...lista.filter((r) => r.cnpj !== item.cnpj)].slice(0, MAXIMO)
}

export function carregar(armazenamento: Pick<Storage, 'getItem'> = localStorage): Recente[] {
  try {
    const dados: unknown = JSON.parse(armazenamento.getItem(CHAVE) ?? '[]')
    if (!Array.isArray(dados)) return []
    return dados
      .filter((r): r is Recente => typeof r?.cnpj === 'string' && typeof r?.nome === 'string')
      .slice(0, MAXIMO)
  } catch {
    return [] // dado corrompido não pode quebrar a página
  }
}

export function salvar(lista: Recente[], armazenamento: Pick<Storage, 'setItem'> = localStorage): void {
  try {
    armazenamento.setItem(CHAVE, JSON.stringify(lista))
  } catch {
    // modo privado / cota cheia: segue sem histórico
  }
}
