import { describe, expect, it } from 'vitest'
import { calcularDigitos, ehAlfanumerico, formatar, limpar, validar } from './cnpj'

describe('limpar', () => {
  it('remove pontuação e espaços e passa para maiúsculas', () => {
    expect(limpar(' 12.abc.345/01de-35 ')).toBe('12ABC34501DE35')
    expect(limpar('00.000.000/0001-91')).toBe('00000000000191')
  })
})

describe('calcularDigitos', () => {
  it('calcula os dígitos de CNPJs numéricos conhecidos', () => {
    expect(calcularDigitos('000000000001')).toBe('91') // Banco do Brasil
    expect(calcularDigitos('330001670001')).toBe('01') // Petrobras
  })

  it('calcula os dígitos do exemplo alfanumérico oficial da Receita', () => {
    expect(calcularDigitos('12ABC34501DE')).toBe('35')
  })
})

describe('validar', () => {
  it('aceita CNPJ numérico com ou sem máscara', () => {
    expect(validar('00.000.000/0001-91')).toEqual({ ok: true, cnpj: '00000000000191' })
    expect(validar('33000167000101')).toEqual({ ok: true, cnpj: '33000167000101' })
  })

  it('aceita CNPJ alfanumérico, inclusive digitado em minúsculas', () => {
    expect(validar('12.abc.345/01de-35')).toEqual({ ok: true, cnpj: '12ABC34501DE35' })
  })

  it('recusa campo vazio', () => {
    expect(validar('  ')).toMatchObject({ ok: false, motivo: 'Digite um CNPJ.' })
  })

  it('informa quantos caracteres faltam', () => {
    expect(validar('123')).toMatchObject({ ok: false, motivo: expect.stringContaining('digitou 3') })
  })

  it('recusa letra nos dígitos verificadores', () => {
    expect(validar('12ABC34501DE3A')).toMatchObject({ ok: false, motivo: expect.stringContaining('sempre números') })
  })

  it('recusa sequência repetida, mesmo que o cálculo feche', () => {
    expect(validar('00000000000000').ok).toBe(false)
    expect(validar('11111111111111').ok).toBe(false)
  })

  it('aponta o dígito correto quando há erro de digitação', () => {
    expect(validar('00000000000192')).toMatchObject({ ok: false, motivo: expect.stringContaining('seria 91') })
  })
})

describe('formatar', () => {
  it('aplica a máscara completa', () => {
    expect(formatar('00000000000191')).toBe('00.000.000/0001-91')
    expect(formatar('12abc34501de35')).toBe('12.ABC.345/01DE-35')
  })

  it('formata entrada parcial enquanto o usuário digita', () => {
    expect(formatar('12')).toBe('12')
    expect(formatar('12A')).toBe('12.A')
    expect(formatar('12ABC345')).toBe('12.ABC.345')
    expect(formatar('12ABC3450')).toBe('12.ABC.345/0')
    expect(formatar('12ABC34501DE3')).toBe('12.ABC.345/01DE-3')
  })

  it('ignora o que passar de 14 caracteres', () => {
    expect(formatar('000000000001919999')).toBe('00.000.000/0001-91')
  })
})

describe('ehAlfanumerico', () => {
  it('identifica o formato novo', () => {
    expect(ehAlfanumerico('12.ABC.345/01DE-35')).toBe(true)
    expect(ehAlfanumerico('00.000.000/0001-91')).toBe(false)
  })
})
