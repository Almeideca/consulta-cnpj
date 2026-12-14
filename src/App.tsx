import { useEffect, useRef, useState } from 'react'
import { Busca } from './componentes/Busca'
import { Ficha } from './componentes/Ficha'
import { consultar, ErroConsulta } from './lib/api'
import { ehAlfanumerico, validar } from './lib/cnpj'
import { capitalizar, type Empresa } from './lib/empresa'
import { adicionar, carregar, salvar, type Recente } from './lib/historico'

type Estado =
  | { fase: 'inicio' }
  | { fase: 'carregando'; cnpj: string }
  | { fase: 'pronto'; empresa: Empresa }
  | { fase: 'erro'; mensagem: string; dica?: string }

function cnpjDaUrl(): string {
  const v = validar(new URLSearchParams(location.search).get('cnpj') ?? '')
  return v.ok ? v.cnpj : ''
}

export default function App() {
  const [inicial] = useState(cnpjDaUrl)
  const [estado, setEstado] = useState<Estado>({ fase: 'inicio' })
  const [recentes, setRecentes] = useState<Recente[]>(() => carregar())
  const controle = useRef<AbortController | null>(null)
  const resultado = useRef<HTMLDivElement>(null)

  async function buscar(cnpj: string) {
    controle.current?.abort() // nova busca cancela a anterior
    const c = new AbortController()
    controle.current = c
    setEstado({ fase: 'carregando', cnpj })
    history.replaceState(null, '', `?cnpj=${cnpj}`)

    try {
      const empresa = await consultar(cnpj, { signal: c.signal })
      setEstado({ fase: 'pronto', empresa })
      const nome = capitalizar(empresa.razaoSocial)
      setRecentes((r) => {
        const nova = adicionar(r, { cnpj, nome: nome.length > 28 ? nome.slice(0, 27) + '…' : nome })
        salvar(nova)
        return nova
      })
    } catch (e) {
      if (c.signal.aborted) return
      const erro = e instanceof ErroConsulta ? e : new ErroConsulta('servidor', 'Algo inesperado aconteceu. Tente de novo.')
      const dica = erro.tipo === 'nao_encontrado' && ehAlfanumerico(cnpj)
        ? 'O formato e os dígitos estão certos: a validação alfanumérica funcionou. A Receita só começou a emitir CNPJs com letras em julho de 2026, então ainda existem poucos na base.'
        : undefined
      setEstado({ fase: 'erro', mensagem: erro.message, dica })
    }
  }

  // consulta automática quando a página abre com ?cnpj= (link compartilhado)
  useEffect(() => {
    if (inicial) buscar(inicial)
    return () => controle.current?.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (estado.fase === 'pronto' || estado.fase === 'erro') {
      resultado.current?.focus({ preventScroll: true })
      if (window.scrollY < 80 && window.innerWidth < 900) resultado.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [estado.fase])

  return (
    <>
      <nav className="portfolio" aria-label="Portfólio">
        <div className="wrap">
          <a className="marca" href="https://almeideca.github.io/">Gustavo.</a>
          <a className="home" href="https://almeideca.github.io/"><span aria-hidden="true">←</span> Início</a>
          <a href="https://almeideca.github.io/projetos.html">Projetos</a>
        </div>
      </nav>
      <header className="topo">
        <div className="wrap">
          <div className="titulo">
            <p className="selo">Dados abertos da Receita Federal</p>
            <h1>Consulta CNPJ</h1>
            <p>
              Digite um CNPJ e veja, numa ficha só, se a empresa está ativa, o que ela faz,
              onde fica e quem são os sócios. Pronto para o <b>novo CNPJ alfanumérico</b>.
            </p>
          </div>
          <Busca
            valorInicial={inicial}
            carregando={estado.fase === 'carregando'}
            recentes={recentes}
            aoConsultar={buscar}
            aoLimparRecentes={() => { setRecentes([]); salvar([]) }}
          />
        </div>
      </header>

      <main className="wrap" ref={resultado} tabIndex={-1} aria-live="polite" aria-busy={estado.fase === 'carregando'}>
        {estado.fase === 'inicio' && <Inicio />}
        {estado.fase === 'carregando' && <Esqueleto />}
        {estado.fase === 'erro' && (
          <div className="aviso erro" role="alert">
            <b>{estado.mensagem}</b>
            {estado.dica && <p>{estado.dica}</p>}
          </div>
        )}
        {estado.fase === 'pronto' && <Ficha empresa={estado.empresa} />}
      </main>

      <footer className="rodape wrap">
        <p>
          Dados públicos do CNPJ, via <a href="https://brasilapi.com.br" target="_blank" rel="noopener noreferrer">BrasilAPI</a>.
          Projeto de <a href="https://almeideca.github.io" target="_blank" rel="noopener noreferrer">Gustavo Almeida</a> ·{' '}
          <a href="https://github.com/Almeideca/consulta-cnpj" target="_blank" rel="noopener noreferrer">código no GitHub</a>
        </p>
      </footer>
    </>
  )
}

function Inicio() {
  return (
    <section className="inicio">
      <div className="painel">
        <span className="num">1</span>
        <h3>Valida antes de consultar</h3>
        <p>Os dígitos verificadores são conferidos no navegador. Se houver erro de digitação, você fica sabendo na hora, sem esperar a API.</p>
      </div>
      <div className="painel">
        <span className="num">2</span>
        <h3>CNPJ com letras</h3>
        <p>Desde julho de 2026 a Receita emite CNPJs como <code>12.ABC.345/01DE-35</code>. Muito sistema ainda recusa; este aceita.</p>
      </div>
      <div className="painel">
        <span className="num">3</span>
        <h3>Pronto para o cadastro</h3>
        <p>Um clique copia razão social, endereço, CNAE e contato no formato de cadastro de cliente ou fornecedor.</p>
      </div>
    </section>
  )
}

function Esqueleto() {
  return (
    <div className="esqueleto" aria-label="Consultando">
      <div className="barra larga" />
      <div className="barra" />
      <div className="linha-kpis"><div /><div /><div /><div /></div>
      <div className="linha-paineis"><div /><div /></div>
    </div>
  )
}
