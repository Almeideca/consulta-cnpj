/**
 * Validação e formatação de CNPJ, incluindo o formato alfanumérico
 * que a Receita Federal passou a emitir em julho de 2026.
 *
 * Regra do dígito verificador (vale para os dois formatos):
 * cada caractere vale (código ASCII − 48). Assim '0'..'9' continuam
 * valendo 0..9 e 'A'..'Z' passam a valer 17..42. O cálculo é o módulo 11
 * de sempre, com os pesos 5,4,3,2,9,8,7,6,5,4,3,2 (e 6 na frente para o 2º dígito).
 */

const PESOS = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]

export type Validacao =
  | { ok: true; cnpj: string }
  | { ok: false; motivo: string }

/** Remove pontuação e espaços e passa letras para maiúsculas. */
export function limpar(entrada: string): string {
  return entrada.toUpperCase().replace(/[^0-9A-Z]/g, '')
}

function valor(caractere: string): number {
  return caractere.charCodeAt(0) - 48
}

function digito(base: string, pesos: number[]): string {
  let soma = 0
  for (let i = 0; i < base.length; i++) soma += valor(base[i]) * pesos[i]
  const resto = soma % 11
  return resto < 2 ? '0' : String(11 - resto)
}

/** Calcula os dois dígitos verificadores para uma base de 12 caracteres. */
export function calcularDigitos(base12: string): string {
  const primeiro = digito(base12, PESOS)
  const segundo = digito(base12 + primeiro, [6, ...PESOS])
  return primeiro + segundo
}

export function validar(entrada: string): Validacao {
  const cnpj = limpar(entrada)
  if (cnpj.length === 0) return { ok: false, motivo: 'Digite um CNPJ.' }
  if (cnpj.length !== 14) {
    return { ok: false, motivo: `O CNPJ tem 14 caracteres. Você digitou ${cnpj.length}.` }
  }
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(cnpj)) {
    return { ok: false, motivo: 'Os dois últimos caracteres (dígitos verificadores) são sempre números.' }
  }
  if (/^(.)\1{13}$/.test(cnpj)) {
    return { ok: false, motivo: 'CNPJ com todos os caracteres iguais não existe.' }
  }
  const esperado = calcularDigitos(cnpj.slice(0, 12))
  if (cnpj.slice(12) !== esperado) {
    return {
      ok: false,
      motivo: `Dígitos verificadores não conferem: o certo para essa base seria ${esperado}. Confira se não houve erro de digitação.`,
    }
  }
  return { ok: true, cnpj }
}

/** 12ABC34501DE35 → 12.ABC.345/01DE-35 (aceita entrada parcial, para a máscara do campo). */
export function formatar(entrada: string): string {
  const c = limpar(entrada).slice(0, 14)
  const partes = [c.slice(0, 2), c.slice(2, 5), c.slice(5, 8), c.slice(8, 12), c.slice(12, 14)]
  let saida = partes[0]
  if (partes[1]) saida += '.' + partes[1]
  if (partes[2]) saida += '.' + partes[2]
  if (partes[3]) saida += '/' + partes[3]
  if (partes[4]) saida += '-' + partes[4]
  return saida
}

export function ehAlfanumerico(cnpj: string): boolean {
  return /[A-Z]/.test(limpar(cnpj))
}
