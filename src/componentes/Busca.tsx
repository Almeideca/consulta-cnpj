import { useState, type FormEvent } from 'react'
import { formatar, validar } from '../lib/cnpj'
import type { Recente } from '../lib/historico'

const EXEMPLOS = [
  { nome: 'Banco do Brasil', cnpj: '00000000000191' },
  { nome: 'Petrobras', cnpj: '33000167000101' },
  { nome: 'Magazine Luiza', cnpj: '47960950000121' },
  { nome: 'Formato novo (alfanumérico)', cnpj: '12ABC34501DE35' },
]

interface Props {
  valorInicial: string
  carregando: boolean
  recentes: Recente[]
  aoConsultar: (cnpj: string) => void
  aoLimparRecentes: () => void
}

export function Busca({ valorInicial, carregando, recentes, aoConsultar, aoLimparRecentes }: Props) {
  const [valor, setValor] = useState(formatar(valorInicial))
  const [aviso, setAviso] = useState<string | null>(null)

  function enviar(e?: FormEvent, entrada = valor) {
    e?.preventDefault()
    const v = validar(entrada)
    if (!v.ok) {
      setAviso(v.motivo)
      return
    }
    setAviso(null)
    aoConsultar(v.cnpj)
  }

  function usar(cnpj: string) {
    setValor(formatar(cnpj))
    enviar(undefined, cnpj)
  }

  return (
    <div className="busca">
      <form onSubmit={enviar} noValidate>
        <label htmlFor="cnpj">CNPJ da empresa</label>
        <div className="campo">
          <input
            id="cnpj"
            value={valor}
            onChange={(e) => { setValor(formatar(e.target.value)); setAviso(null) }}
            placeholder="00.000.000/0000-00"
            inputMode="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-invalid={aviso !== null}
            aria-describedby="cnpj-ajuda"
          />
          <button className="principal" disabled={carregando}>
            {carregando ? 'Consultando…' : 'Consultar'}
          </button>
        </div>
        <p id="cnpj-ajuda" className={aviso ? 'ajuda erro' : 'ajuda'} role={aviso ? 'alert' : undefined}>
          {aviso ?? 'Aceita com ou sem pontuação, e também o novo CNPJ com letras.'}
        </p>
      </form>

      <div className="atalhos">
        <span>Experimente:</span>
        {EXEMPLOS.map((x) => (
          <button key={x.cnpj} type="button" className="chip" onClick={() => usar(x.cnpj)} disabled={carregando}>
            {x.nome}
          </button>
        ))}
      </div>

      {recentes.length > 0 && (
        <div className="atalhos">
          <span>Recentes:</span>
          {recentes.map((r) => (
            <button key={r.cnpj} type="button" className="chip recente" onClick={() => usar(r.cnpj)} disabled={carregando} title={formatar(r.cnpj)}>
              {r.nome}
            </button>
          ))}
          <button type="button" className="limpar" onClick={aoLimparRecentes}>limpar</button>
        </div>
      )}
    </div>
  )
}
