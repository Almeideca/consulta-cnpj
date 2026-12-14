import { describe, expect, it } from 'vitest'
import { capitalizar, dataBr, reaisCurto, formatarCep, formatarCnae, formatarTelefone, idade, mapear, reais, textoParaCadastro } from './empresa'
import { respostaFicticia } from './exemplo'

const HOJE = new Date(2026, 11, 14) // 14/12/2026

describe('formatadores', () => {
  it('formata CNAE', () => {
    expect(formatarCnae(6422100)).toBe('6422-1/00')
    expect(formatarCnae(111301)).toBe('0111-3/01') // código com zero à esquerda
  })

  it('formata telefone fixo e celular', () => {
    expect(formatarTelefone('6134939002')).toBe('(61) 3493-9002')
    expect(formatarTelefone('11987654321')).toBe('(11) 98765-4321')
    expect(formatarTelefone('')).toBeNull()
    expect(formatarTelefone(null)).toBeNull()
  })

  it('formata CEP e data', () => {
    expect(formatarCep('07010000')).toBe('07010-000')
    expect(formatarCep('123')).toBeNull()
    expect(dataBr('2005-11-03')).toBe('03/11/2005')
    expect(dataBr(null)).toBeNull()
  })

  it('capitaliza mantendo siglas e preposições', () => {
    expect(capitalizar('BANCO DO BRASIL SA')).toBe('Banco do Brasil SA')
    expect(capitalizar('PADARIA PAO QUENTE LTDA')).toBe('Padaria Pao Quente LTDA')
    expect(capitalizar('GUARULHOS / SP')).toBe('Guarulhos / Sp')
    expect(capitalizar('TORRE I, II, III E IV')).toBe('Torre I, II, III e IV')
    expect(capitalizar('RUA VIVI')).toBe('Rua Vivi') // não é número romano
  })

  it('formata reais sem centavos quando o valor é inteiro', () => {
    expect(reais(50000)).toMatch(/R\$\s50\.000$/)
    expect(reais(1234.5)).toMatch(/R\$\s1\.234,50$/)
    expect(reaisCurto(50000)).toMatch(/R\$\s50\.000$/)
    expect(reaisCurto(120_000_000_000)).toMatch(/R\$\s120\sbi$/)
    expect(reaisCurto(2_500_000)).toMatch(/R\$\s2,5\smi$/)
  })
})

describe('idade', () => {
  it('conta anos e meses completos', () => {
    expect(idade('1966-08-01', HOJE)).toBe('60 anos e 4 meses')
    expect(idade('2019-03-12', HOJE)).toBe('7 anos e 9 meses')
    expect(idade('2025-12-14', HOJE)).toBe('1 ano')
  })

  it('só conta o mês quando o dia já chegou', () => {
    expect(idade('2026-11-15', HOJE)).toBe('menos de 1 mês')
    expect(idade('2026-11-14', HOJE)).toBe('1 mês')
    expect(idade('2026-04-01', HOJE)).toBe('8 meses')
  })

  it('devolve null para data vazia ou no futuro', () => {
    expect(idade(null, HOJE)).toBeNull()
    expect(idade('2027-01-01', HOJE)).toBeNull()
  })
})

describe('mapear', () => {
  const e = mapear(respostaFicticia, HOJE)

  it('traz identificação e situação', () => {
    expect(e.cnpjFormatado).toBe('98.765.432/0001-98')
    expect(e.nomeFantasia).toBe('PAO QUENTE')
    expect(e.situacao).toEqual({ descricao: 'Ativa', tom: 'ok', desde: '12/03/2019', motivo: null })
    expect(e.tipo).toBe('Matriz')
    expect(e.idade).toBe('7 anos e 9 meses')
  })

  it('traduz porte e regime', () => {
    expect(e.porte).toBe('Microempresa (ME)')
    expect(e.regime).toBe('Simples Nacional')
    expect(mapear({ ...respostaFicticia, opcao_pelo_mei: true }).regime).toBe('MEI')
    expect(mapear({ ...respostaFicticia, opcao_pelo_simples: false }).regime).toBe('Fora do Simples')
    expect(mapear({ ...respostaFicticia, porte: 'DEMAIS' }).porte).toBe('Médio ou grande')
  })

  it('formata atividades e ignora a secundária vazia que a API manda', () => {
    expect(e.atividadePrincipal?.codigo).toBe('1091-1/02')
    expect(e.atividadesSecundarias.map((a) => a.codigo)).toEqual(['4721-1/02', '5611-2/03'])
    const semSecundaria = mapear({ ...respostaFicticia, cnaes_secundarios: [{ codigo: 0, descricao: '' }] })
    expect(semSecundaria.atividadesSecundarias).toEqual([])
  })

  it('monta endereço legível e link do mapa', () => {
    expect(e.endereco?.linha1).toBe('Rua das Flores, 120, Loja 2')
    expect(e.endereco?.linha2).toBe('Centro · Guarulhos / SP')
    expect(e.endereco?.cep).toBe('07010-000')
    expect(e.endereco?.mapa).toContain('google.com/maps')
    expect(decodeURIComponent(e.endereco!.mapa)).toContain('RUA DAS FLORES, 120')
  })

  it('não repete o tipo do logradouro e trata "SN"', () => {
    const m = mapear({ ...respostaFicticia, descricao_tipo_de_logradouro: 'QUADRA', logradouro: 'QUADRA 5 BLOCO B', numero: 'SN', complemento: '' })
    expect(m.endereco?.linha1).toBe('Quadra 5 Bloco B, s/n')
  })

  it('limpa contato e mantém só telefones válidos', () => {
    expect(e.telefones).toEqual(['(11) 2444-5566'])
    expect(e.email).toBe('contato@paoquente.exemplo')
    expect(mapear({ ...respostaFicticia, email: null }).email).toBeNull()
  })

  it('lista sócios com data e faixa etária', () => {
    expect(e.socios).toEqual([
      { nome: 'MARIA EXEMPLO DA SILVA', qualificacao: 'Sócio-Administrador', desde: '12/03/2019', faixaEtaria: 'Entre 31 a 40 anos' },
      { nome: 'JOAO EXEMPLO SOUZA', qualificacao: 'Sócio', desde: '01/08/2021', faixaEtaria: null },
    ])
    expect(mapear({ ...respostaFicticia, qsa: null }).socios).toEqual([])
  })

  it('classifica a situação por gravidade e mostra o motivo', () => {
    const baixada = mapear({ ...respostaFicticia, descricao_situacao_cadastral: 'BAIXADA', descricao_motivo_situacao_cadastral: 'EXTINCAO POR ENCERRAMENTO LIQUIDACAO VOLUNTARIA' })
    expect(baixada.situacao.tom).toBe('erro')
    expect(baixada.situacao.motivo).toBe('Extincao Por Encerramento Liquidacao Voluntaria')
    expect(mapear({ ...respostaFicticia, descricao_situacao_cadastral: 'INAPTA' }).situacao.tom).toBe('alerta')
  })
})

describe('textoParaCadastro', () => {
  it('gera um bloco pronto para colar no cadastro', () => {
    const t = textoParaCadastro(mapear(respostaFicticia, HOJE))
    expect(t).toContain('CNPJ: 98.765.432/0001-98')
    expect(t).toContain('Razão social: PADARIA PAO QUENTE LTDA')
    expect(t).toContain('CNAE principal: 1091-1/02')
    expect(t).toContain('CEP 07010-000')
    expect(t.split('\n')).toHaveLength(9)
  })
})
