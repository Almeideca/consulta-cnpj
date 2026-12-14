import { formatar } from './cnpj'

/** Formato devolvido pela BrasilAPI (/api/cnpj/v1/{cnpj}); só os campos que usamos. */
export interface RespostaApi {
  cnpj: string
  razao_social: string
  nome_fantasia?: string | null
  descricao_situacao_cadastral?: string | null
  data_situacao_cadastral?: string | null
  descricao_motivo_situacao_cadastral?: string | null
  descricao_identificador_matriz_filial?: string | null
  data_inicio_atividade?: string | null
  porte?: string | null
  natureza_juridica?: string | null
  capital_social?: number | null
  opcao_pelo_simples?: boolean | null
  data_opcao_pelo_simples?: string | null
  opcao_pelo_mei?: boolean | null
  data_opcao_pelo_mei?: string | null
  cnae_fiscal?: number | null
  cnae_fiscal_descricao?: string | null
  cnaes_secundarios?: { codigo: number; descricao: string }[] | null
  descricao_tipo_de_logradouro?: string | null
  logradouro?: string | null
  numero?: string | null
  complemento?: string | null
  bairro?: string | null
  municipio?: string | null
  uf?: string | null
  cep?: string | null
  ddd_telefone_1?: string | null
  ddd_telefone_2?: string | null
  email?: string | null
  qsa?: {
    nome_socio: string
    qualificacao_socio?: string | null
    data_entrada_sociedade?: string | null
    faixa_etaria?: string | null
  }[] | null
}

export type Tom = 'ok' | 'alerta' | 'erro'

export interface Atividade { codigo: string; descricao: string }

export interface Socio { nome: string; qualificacao: string; desde: string | null; faixaEtaria: string | null }

export interface Empresa {
  cnpj: string
  cnpjFormatado: string
  razaoSocial: string
  nomeFantasia: string | null
  situacao: { descricao: string; tom: Tom; desde: string | null; motivo: string | null }
  tipo: string | null
  abertura: string | null
  idade: string | null
  porte: string | null
  natureza: string | null
  capitalSocial: number | null
  regime: string
  atividadePrincipal: Atividade | null
  atividadesSecundarias: Atividade[]
  endereco: { linha1: string; linha2: string; cep: string | null; mapa: string } | null
  telefones: string[]
  email: string | null
  socios: Socio[]
}

/** Texto vazio, só espaços ou "********" (dado ocultado) vira null. */
function texto(v: string | null | undefined): string | null {
  const t = (v ?? '').trim()
  return t === '' || /^\*+$/.test(t) ? null : t
}

/** "BANCO DO BRASIL SA" → "Banco do Brasil SA" (mantém siglas curtas e preposições). */
export function capitalizar(v: string): string {
  const minusculas = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'com', 'para'])
  return v
    .toLowerCase()
    .split(/(\s+|\/|-|,)/)
    .map((p, i) => {
      if (/^(sa|s\/a|ltda|me|epp|eireli|mei)$/i.test(p)) return p.toUpperCase()
      if (/^[ivx]{2,4}$/.test(p) && /^(i{2,3}|iv|vi{0,3}|ix|xi{0,3})$/.test(p)) return p.toUpperCase() // TORRE II, BLOCO IV
      if (i > 0 && minusculas.has(p)) return p
      return p.charAt(0).toUpperCase() + p.slice(1)
    })
    .join('')
}

/** "2005-11-03" → "03/11/2005" */
export function dataBr(iso: string | null | undefined): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '')
  return m ? `${m[3]}/${m[2]}/${m[1]}` : null
}

/** Tempo decorrido em texto: "60 anos e 4 meses", "8 meses", "menos de 1 mês". */
export function idade(iso: string | null | undefined, hoje = new Date()): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '')
  if (!m) return null
  const [ano, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])]
  let meses = (hoje.getFullYear() - ano) * 12 + (hoje.getMonth() + 1 - mes)
  if (hoje.getDate() < dia) meses--
  if (meses < 0) return null
  if (meses === 0) return 'menos de 1 mês'
  const a = Math.floor(meses / 12)
  const r = meses % 12
  const pa = a === 1 ? '1 ano' : `${a} anos`
  const pm = r === 1 ? '1 mês' : `${r} meses`
  if (a === 0) return pm
  return r === 0 ? pa : `${pa} e ${pm}`
}

/** 6422100 → "6422-1/00" */
export function formatarCnae(codigo: number | string): string {
  const c = String(codigo).padStart(7, '0')
  return `${c.slice(0, 4)}-${c.slice(4, 5)}/${c.slice(5)}`
}

/** "6134939002" → "(61) 3493-9002"; celular com 9 dígitos → "(11) 98765-4321" */
export function formatarTelefone(v: string | null | undefined): string | null {
  const d = (v ?? '').replace(/\D/g, '')
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
  return null
}

export function formatarCep(v: string | null | undefined): string | null {
  const d = (v ?? '').replace(/\D/g, '')
  return d.length === 8 ? `${d.slice(0, 5)}-${d.slice(5)}` : null
}

/** Valores grandes em formato curto para caber no card: 120000000000 → "R$ 120 bi". */
export function reaisCurto(v: number): string {
  if (v < 1_000_000) return reais(v)
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1 })
}

export function reais(v: number): string {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: v % 1 === 0 ? 0 : 2 })
}

function tomDaSituacao(descricao: string): Tom {
  const d = descricao.toUpperCase()
  if (d === 'ATIVA') return 'ok'
  if (d === 'SUSPENSA' || d === 'INAPTA') return 'alerta'
  return 'erro' // BAIXADA, NULA
}

function regime(r: RespostaApi): string {
  if (r.opcao_pelo_mei) return 'MEI'
  if (r.opcao_pelo_simples) return 'Simples Nacional'
  return 'Fora do Simples'
}

export function mapear(r: RespostaApi, hoje = new Date()): Empresa {
  const situacao = texto(r.descricao_situacao_cadastral) ?? 'DESCONHECIDA'
  const motivo = texto(r.descricao_motivo_situacao_cadastral)

  const rua = [texto(r.descricao_tipo_de_logradouro), texto(r.logradouro)]
    .filter(Boolean)
    .join(' ')
    // a API às vezes repete o tipo ("QUADRA" + "QUADRA 5...")
    .replace(/^(\S+) \1 /, '$1 ')
  const numero = texto(r.numero)
  const complemento = texto(r.complemento)
  const bairro = texto(r.bairro)
  const cidade = [texto(r.municipio), texto(r.uf)].filter(Boolean).join(' / ')
  const cep = formatarCep(r.cep)
  const semNumero = !numero || /^S\/?N$/i.test(numero)
  const linha1 = [
    rua && capitalizar(rua),
    semNumero ? (rua ? 's/n' : null) : numero,
    complemento && capitalizar(complemento),
  ].filter(Boolean).join(', ')
  const linha2 = [bairro, cidade].filter(Boolean).join(' · ')
  const endereco = linha1 || linha2
    ? {
        linha1,
        linha2: capitalizar(linha2).replace(/ \/ (\w\w)$/, (_, uf: string) => ` / ${uf.toUpperCase()}`),
        cep,
        mapa: 'https://www.google.com/maps/search/?api=1&query=' +
          encodeURIComponent([rua, numero, bairro, cidade, cep].filter(Boolean).join(', ')),
      }
    : null

  return {
    cnpj: r.cnpj,
    cnpjFormatado: formatar(r.cnpj),
    razaoSocial: r.razao_social,
    nomeFantasia: texto(r.nome_fantasia),
    situacao: {
      descricao: capitalizar(situacao),
      tom: tomDaSituacao(situacao),
      desde: dataBr(r.data_situacao_cadastral),
      motivo: motivo && motivo.toUpperCase() !== 'SEM MOTIVO' ? capitalizar(motivo) : null,
    },
    tipo: texto(r.descricao_identificador_matriz_filial) ? capitalizar(r.descricao_identificador_matriz_filial!) : null,
    abertura: dataBr(r.data_inicio_atividade),
    idade: idade(r.data_inicio_atividade, hoje),
    porte: porte(r.porte),
    natureza: texto(r.natureza_juridica),
    capitalSocial: typeof r.capital_social === 'number' ? r.capital_social : null,
    regime: regime(r),
    atividadePrincipal: r.cnae_fiscal
      ? { codigo: formatarCnae(r.cnae_fiscal), descricao: r.cnae_fiscal_descricao ?? '' }
      : null,
    atividadesSecundarias: (r.cnaes_secundarios ?? [])
      .filter((c) => c.codigo) // a API manda {codigo: 0, descricao: ""} quando não há
      .map((c) => ({ codigo: formatarCnae(c.codigo), descricao: c.descricao })),
    endereco,
    telefones: [r.ddd_telefone_1, r.ddd_telefone_2].map(formatarTelefone).filter((t): t is string => t !== null),
    email: texto(r.email)?.toLowerCase() ?? null,
    socios: (r.qsa ?? []).map((s) => ({
      nome: s.nome_socio,
      qualificacao: s.qualificacao_socio ?? '',
      desde: dataBr(s.data_entrada_sociedade),
      faixaEtaria: texto(s.faixa_etaria),
    })),
  }
}

function porte(v: string | null | undefined): string | null {
  const p = texto(v)?.toUpperCase()
  if (!p) return null
  if (p === 'DEMAIS') return 'Médio ou grande'
  if (p.includes('MICRO')) return 'Microempresa (ME)'
  if (p.includes('PEQUENO')) return 'Pequeno porte (EPP)'
  return capitalizar(p)
}

/** Texto pronto para colar em um cadastro de cliente/fornecedor no ERP. */
export function textoParaCadastro(e: Empresa): string {
  const linhas = [
    `CNPJ: ${e.cnpjFormatado}`,
    `Razão social: ${e.razaoSocial}`,
    e.nomeFantasia && `Nome fantasia: ${e.nomeFantasia}`,
    `Situação: ${e.situacao.descricao}${e.situacao.desde ? ` desde ${e.situacao.desde}` : ''}`,
    e.atividadePrincipal && `CNAE principal: ${e.atividadePrincipal.codigo} - ${e.atividadePrincipal.descricao}`,
    `Regime: ${e.regime}`,
    e.endereco && `Endereço: ${e.endereco.linha1} - ${e.endereco.linha2}${e.endereco.cep ? ` - CEP ${e.endereco.cep}` : ''}`,
    e.telefones.length > 0 && `Telefone: ${e.telefones.join(' / ')}`,
    e.email && `E-mail: ${e.email}`,
  ]
  return linhas.filter(Boolean).join('\n')
}
