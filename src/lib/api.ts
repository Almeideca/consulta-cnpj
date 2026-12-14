import { formatar } from './cnpj'
import { mapear, type Empresa, type RespostaApi } from './empresa'

export const URL_API = 'https://brasilapi.com.br/api/cnpj/v1/'
const TEMPO_LIMITE_MS = 15_000

export type TipoErro = 'nao_encontrado' | 'invalido' | 'limite' | 'tempo' | 'rede' | 'servidor'

export class ErroConsulta extends Error {
  readonly tipo: TipoErro
  constructor(tipo: TipoErro, mensagem: string) {
    super(mensagem)
    this.name = 'ErroConsulta'
    this.tipo = tipo
  }
}

interface Opcoes {
  /** Para cancelar quando o usuário faz outra busca antes da anterior terminar. */
  signal?: AbortSignal
  /** Injetável nos testes. */
  fetch?: typeof fetch
  hoje?: Date
}

/**
 * Consulta o CNPJ na BrasilAPI (dados abertos da Receita Federal).
 * Espera um CNPJ já validado e sem pontuação.
 */
export async function consultar(cnpj: string, opcoes: Opcoes = {}): Promise<Empresa> {
  const buscar = opcoes.fetch ?? fetch
  const tempo = AbortSignal.timeout(TEMPO_LIMITE_MS)
  const signal = opcoes.signal ? AbortSignal.any([opcoes.signal, tempo]) : tempo

  let resposta: Response
  try {
    resposta = await buscar(URL_API + cnpj, { signal, headers: { Accept: 'application/json' } })
  } catch (e) {
    if (opcoes.signal?.aborted) throw e // cancelada por nós: quem chamou ignora
    if (tempo.aborted) throw new ErroConsulta('tempo', 'O serviço demorou demais para responder. Tente de novo em instantes.')
    throw new ErroConsulta('rede', 'Não foi possível conectar. Verifique sua internet e tente novamente.')
  }

  if (resposta.status === 404) {
    throw new ErroConsulta('nao_encontrado', `Nenhuma empresa encontrada com o CNPJ ${formatar(cnpj)}. O número é válido, mas não está na base da Receita.`)
  }
  if (resposta.status === 400) {
    throw new ErroConsulta('invalido', `A Receita não reconhece ${formatar(cnpj)} como um CNPJ válido.`)
  }
  if (resposta.status === 429) {
    throw new ErroConsulta('limite', 'Muitas consultas em pouco tempo. Aguarde um minuto e tente de novo.')
  }
  if (!resposta.ok) {
    throw new ErroConsulta('servidor', `O serviço de consulta está com problemas agora (erro ${resposta.status}). Tente mais tarde.`)
  }

  const dados = (await resposta.json()) as RespostaApi
  return mapear(dados, opcoes.hoje)
}
