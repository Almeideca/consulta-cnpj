import { useState } from 'react'
import { reais, reaisCurto, textoParaCadastro, type Empresa } from '../lib/empresa'

const SECUNDARIAS_VISIVEIS = 5
const SOCIOS_VISIVEIS = 6

function Copiar({ texto, rotulo }: { texto: string; rotulo: string }) {
  const [feito, setFeito] = useState(false)
  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto)
      setFeito(true)
      setTimeout(() => setFeito(false), 1800)
    } catch {
      window.prompt('Copie o texto abaixo:', texto)
    }
  }
  return (
    <button type="button" onClick={copiar} aria-live="polite">
      {feito ? 'Copiado ✓' : rotulo}
    </button>
  )
}

function baixarJson(e: Empresa) {
  const blob = new Blob([JSON.stringify(e, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `cnpj-${e.cnpj}.json`
  a.click()
  URL.revokeObjectURL(url)
}

export function Ficha({ empresa: e }: { empresa: Empresa }) {
  const [todasAtividades, setTodasAtividades] = useState(false)
  const [todosSocios, setTodosSocios] = useState(false)
  const secundarias = todasAtividades ? e.atividadesSecundarias : e.atividadesSecundarias.slice(0, SECUNDARIAS_VISIVEIS)
  const socios = todosSocios ? e.socios : e.socios.slice(0, SOCIOS_VISIVEIS)

  return (
    <article className="ficha" aria-labelledby="razao">
      <header className="cabeca">
        <div>
          <p className="doc">
            {e.cnpjFormatado}
            {e.tipo && <span className="etiqueta">{e.tipo}</span>}
          </p>
          <h2 id="razao">{e.razaoSocial}</h2>
          {e.nomeFantasia && <p className="fantasia">{e.nomeFantasia}</p>}
        </div>
        <div className={`situacao ${e.situacao.tom}`}>
          <span className="ponto" aria-hidden="true" />
          <div>
            <b>{e.situacao.descricao}</b>
            {e.situacao.desde && <small>desde {e.situacao.desde}</small>}
            {e.situacao.motivo && <small>{e.situacao.motivo}</small>}
          </div>
        </div>
      </header>

      <dl className="kpis">
        <div><dt>Tempo de empresa</dt><dd>{e.idade ?? '—'}</dd>{e.abertura && <small>aberta em {e.abertura}</small>}</div>
        <div><dt>Porte</dt><dd>{e.porte ?? '—'}</dd></div>
        <div>
          <dt>Capital social</dt>
          <dd>{e.capitalSocial !== null ? reaisCurto(e.capitalSocial) : '—'}</dd>
          {e.capitalSocial !== null && e.capitalSocial >= 1_000_000 && <small>{reais(e.capitalSocial)}</small>}
        </div>
        <div><dt>Regime</dt><dd>{e.regime}</dd></div>
      </dl>

      <div className="acoes">
        <Copiar texto={textoParaCadastro(e)} rotulo="Copiar dados para cadastro" />
        <Copiar texto={e.cnpjFormatado} rotulo="Copiar CNPJ" />
        <button type="button" onClick={() => baixarJson(e)}>Baixar JSON</button>
      </div>

      <div className="grade">
        <section className="painel atividades">
          <h3>O que a empresa faz</h3>
          {e.atividadePrincipal ? (
            <div className="principal-cnae">
              <code>{e.atividadePrincipal.codigo}</code>
              <p>{e.atividadePrincipal.descricao}</p>
            </div>
          ) : <p className="vazio">Atividade principal não informada.</p>}
          {e.natureza && <p className="natureza"><span>Natureza jurídica</span> {e.natureza}</p>}

          {e.atividadesSecundarias.length > 0 && (
            <>
              <h4>Atividades secundárias <span className="conta">{e.atividadesSecundarias.length}</span></h4>
              <ul className="cnaes">
                {secundarias.map((a) => (
                  <li key={a.codigo}><code>{a.codigo}</code> {a.descricao}</li>
                ))}
              </ul>
              {e.atividadesSecundarias.length > SECUNDARIAS_VISIVEIS && (
                <button type="button" className="mais" onClick={() => setTodasAtividades(!todasAtividades)}>
                  {todasAtividades ? 'Mostrar menos' : `Ver todas (${e.atividadesSecundarias.length})`}
                </button>
              )}
            </>
          )}
        </section>

        <section className="painel">
          <h3>Onde fica</h3>
          {e.endereco ? (
            <address>
              {e.endereco.linha1 && <span>{e.endereco.linha1}</span>}
              {e.endereco.linha2 && <span>{e.endereco.linha2}</span>}
              {e.endereco.cep && <span>CEP {e.endereco.cep}</span>}
              <a className="mapa" href={e.endereco.mapa} target="_blank" rel="noopener noreferrer">Ver no mapa ↗</a>
            </address>
          ) : <p className="vazio">Endereço não informado.</p>}

          <h3 className="sub">Contato</h3>
          {e.telefones.length === 0 && !e.email ? (
            <p className="vazio">Sem telefone ou e-mail na base da Receita.</p>
          ) : (
            <ul className="contatos">
              {e.telefones.map((t) => (
                <li key={t}><a href={`tel:+55${t.replace(/\D/g, '')}`}>{t}</a></li>
              ))}
              {e.email && <li><a href={`mailto:${e.email}`}>{e.email}</a></li>}
            </ul>
          )}
        </section>
      </div>

      <section className="painel">
        <h3>Quadro de sócios <span className="conta">{e.socios.length}</span></h3>
        {e.socios.length === 0 ? (
          <p className="vazio">Sem sócios listados (comum em MEI e empresário individual).</p>
        ) : (
          <>
            <ul className="socios">
              {socios.map((s, i) => (
                <li key={`${s.nome}-${i}`}>
                  <span className="inicial" aria-hidden="true">{s.nome.charAt(0)}</span>
                  <div>
                    <b>{s.nome}</b>
                    <small>{[s.qualificacao, s.desde && `desde ${s.desde}`, s.faixaEtaria].filter(Boolean).join(' · ')}</small>
                  </div>
                </li>
              ))}
            </ul>
            {e.socios.length > SOCIOS_VISIVEIS && (
              <button type="button" className="mais" onClick={() => setTodosSocios(!todosSocios)}>
                {todosSocios ? 'Mostrar menos' : `Ver todos (${e.socios.length})`}
              </button>
            )}
          </>
        )}
      </section>
    </article>
  )
}
