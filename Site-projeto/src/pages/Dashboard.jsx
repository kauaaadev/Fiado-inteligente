import { useMemo, useState } from 'react'
import Header from '../components/layout/Header.jsx'
import Tabs from '../components/layout/Tabs.jsx'
import Banner from '../components/ui/Banner.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import Skeleton from '../components/ui/Skeleton.jsx'
import ConfirmModal from '../components/ui/ConfirmModal.jsx'
import KpiCards from '../components/dividas/KpiCards.jsx'
import FiltrosDividas from '../components/dividas/FiltrosDividas.jsx'
import DividaCard from '../components/dividas/DividaCard.jsx'
import DividaFormModal from '../components/dividas/DividaFormModal.jsx'
import AbaterValorModal from '../components/dividas/AbaterValorModal.jsx'
import ClienteCard from '../components/clientes/ClienteCard.jsx'
import ClienteFormModal from '../components/clientes/ClienteFormModal.jsx'
import TelefoneRapidoModal from '../components/clientes/TelefoneRapidoModal.jsx'
import { calcularKpis, contarPorStatus, filtrarDividas, saldoAberto } from '../utils/dividas.js'
import { normalizarTexto, parseValorMonetario } from '../utils/format.js'
import { montarLinkWhatsApp } from '../utils/whatsapp.js'

function Dashboard({ user, preview, fiado, toast, onSair }) {
  const [aba, setAba] = useState('dividas')
  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState('todas')
  const [ordenacao, setOrdenacao] = useState('recentes')
  const [buscaCliente, setBuscaCliente] = useState('')
  const [salvando, setSalvando] = useState(false)

  const [dividaForm, setDividaForm] = useState({ aberto: false, atual: null })
  const [abate, setAbate] = useState({ aberto: false, atual: null })
  const [clienteForm, setClienteForm] = useState({ aberto: false, atual: null })
  const [telefoneRapido, setTelefoneRapido] = useState({ aberto: false, alvo: null, depoisCobrar: false })
  const [confirmar, setConfirmar] = useState({ aberto: false, tipo: '', alvo: null })

  const kpis = useMemo(() => calcularKpis(fiado.dividas), [fiado.dividas])
  const contagens = useMemo(() => contarPorStatus(fiado.dividas), [fiado.dividas])
  const dividasFiltradas = useMemo(
    () => filtrarDividas(fiado.dividas, { busca, status, ordenacao }),
    [fiado.dividas, busca, status, ordenacao],
  )
  const clientesFiltrados = useMemo(() => {
    const termo = normalizarTexto(buscaCliente)
    if (!termo) return fiado.clientes
    return fiado.clientes.filter((cliente) => {
      return (
        normalizarTexto(cliente.nome).includes(termo) ||
        normalizarTexto(cliente.telefone).includes(termo) ||
        normalizarTexto(cliente.observacao).includes(termo)
      )
    })
  }, [fiado.clientes, buscaCliente])

  const migracaoPendente = !fiado.capacidades.colunasCompletas || !fiado.capacidades.tabelaClientes

  async function executar(acao, sucesso) {
    setSalvando(true)
    try {
      await acao()
      if (sucesso) toast.mostrar(sucesso, 'sucesso')
      return true
    } catch (error) {
      if (error?.code === 'MIGRACAO_PENDENTE' || error?.message === 'MIGRACAO_PENDENTE') {
        toast.mostrar('Execute o arquivo 0002_complete_mvp.sql no Supabase para usar este recurso.', 'erro')
      } else {
        toast.mostrar(error.message || 'Não foi possível concluir a ação.', 'erro')
      }
      return false
    } finally {
      setSalvando(false)
    }
  }

  function abrirWhatsApp(alvo, itens, saldoTotal) {
    const telefone = alvo.telefone
    const link = montarLinkWhatsApp({
      telefone,
      nome: alvo.nome,
      itens,
      saldoTotal,
    })

    if (!link) {
      setTelefoneRapido({ aberto: true, alvo, depoisCobrar: true })
      return
    }

    window.open(link, '_blank', 'noopener,noreferrer')
  }

  function cobrarDivida(divida) {
    abrirWhatsApp(divida, [divida], saldoAberto(divida))
  }

  function cobrarCliente(cliente) {
    const abertas = (cliente.dividas || []).filter((item) => saldoAberto(item) > 0)
    abrirWhatsApp(cliente, abertas, cliente.saldoAberto)
  }

  return (
    <div className="app-shell">
      <Header email={user.email} onSair={onSair} preview={preview} />

      <main className="conteudo">
        {migracaoPendente && !preview ? (
          <Banner titulo="Atualize o banco para liberar o sistema completo">
            No SQL Editor do Supabase, execute o arquivo <code>supabase/migrations/0002_complete_mvp.sql</code>.
            Enquanto isso, o aplicativo continua listando e cadastrando dívidas com os campos básicos.
          </Banner>
        ) : null}

        {fiado.erroCarga ? (
          <Banner titulo="Não foi possível carregar os dados">{fiado.erroCarga}</Banner>
        ) : null}

        <Tabs
          aba={aba}
          onChange={setAba}
          totais={{ dividas: fiado.dividas.length, clientes: fiado.clientes.length }}
        />

        {aba === 'dividas' ? (
          <>
            <div className="secao-topo">
              <div>
                <h1>Dívidas da loja</h1>
                <p>Acompanhe o que está em aberto, o que foi abatido e o histórico do que já foi pago.</p>
              </div>
              <button
                type="button"
                className="botao botao-primario"
                onClick={() => setDividaForm({ aberto: true, atual: null })}
              >
                Nova dívida
              </button>
            </div>

            <KpiCards kpis={kpis} />
            <FiltrosDividas
              busca={busca}
              status={status}
              ordenacao={ordenacao}
              contagens={contagens}
              onBusca={setBusca}
              onStatus={setStatus}
              onOrdenacao={setOrdenacao}
            />

            {fiado.carregando ? (
              <Skeleton linhas={3} />
            ) : dividasFiltradas.length === 0 ? (
              <EmptyState
                titulo={fiado.dividas.length === 0 ? 'Nenhuma dívida cadastrada' : 'Nada encontrado'}
                texto={
                  fiado.dividas.length === 0
                    ? 'Quando alguém levar produto fiado, cadastre aqui para não perder o controle.'
                    : 'Tente outro nome, produto ou filtro de status.'
                }
                acaoTexto={fiado.dividas.length === 0 ? 'Cadastrar primeira dívida' : ''}
                onAcao={() => setDividaForm({ aberto: true, atual: null })}
              />
            ) : (
              <section className="lista-cards">
                {dividasFiltradas.map((divida) => (
                  <DividaCard
                    key={divida.id}
                    divida={divida}
                    onAbater={(item) => setAbate({ aberto: true, atual: item })}
                    onQuitar={(item) => setConfirmar({ aberto: true, tipo: 'quitar', alvo: item })}
                    onEditar={(item) => setDividaForm({ aberto: true, atual: item })}
                    onReabrir={(item) => setConfirmar({ aberto: true, tipo: 'reabrir', alvo: item })}
                    onExcluir={(item) => setConfirmar({ aberto: true, tipo: 'excluir', alvo: item })}
                    onCobrar={cobrarDivida}
                  />
                ))}
              </section>
            )}
          </>
        ) : (
          <>
            <div className="secao-topo">
              <div>
                <h1>Clientes</h1>
                <p>Veja quem está devendo, complete o WhatsApp e cobre com uma mensagem pronta.</p>
              </div>
              <button
                type="button"
                className="botao botao-primario"
                onClick={() => setClienteForm({ aberto: true, atual: null })}
              >
                Novo cliente
              </button>
            </div>

            <label className="busca busca-larga">
              <span className="sr-only">Buscar clientes</span>
              <input
                type="search"
                placeholder="Buscar cliente por nome ou WhatsApp"
                value={buscaCliente}
                onChange={(event) => setBuscaCliente(event.target.value)}
              />
            </label>

            {fiado.carregando ? (
              <Skeleton linhas={3} />
            ) : clientesFiltrados.length === 0 ? (
              <EmptyState
                titulo={fiado.clientes.length === 0 ? 'Nenhum cliente ainda' : 'Nenhum cliente encontrado'}
                texto="Cadastre os clientes da loja para acompanhar saldo, dívidas e cobranças."
                acaoTexto="Cadastrar cliente"
                onAcao={() => setClienteForm({ aberto: true, atual: null })}
              />
            ) : (
              <section className="lista-cards">
                {clientesFiltrados.map((cliente) => (
                  <ClienteCard
                    key={`${cliente.id}-${cliente.nome}`}
                    cliente={cliente}
                    onEditar={(item) => setClienteForm({ aberto: true, atual: item })}
                    onCobrar={cobrarCliente}
                  />
                ))}
              </section>
            )}
          </>
        )}
      </main>

      <DividaFormModal
        aberto={dividaForm.aberto}
        divida={dividaForm.atual}
        clientes={fiado.clientes}
        salvando={salvando}
        onFechar={() => setDividaForm({ aberto: false, atual: null })}
        onSalvar={async (form) => {
          const ok = await executar(
            () => fiado.salvarDivida(form, dividaForm.atual),
            dividaForm.atual ? 'Dívida atualizada.' : 'Dívida cadastrada.',
          )
          if (ok) setDividaForm({ aberto: false, atual: null })
        }}
      />

      <AbaterValorModal
        aberto={abate.aberto}
        divida={abate.atual}
        salvando={salvando}
        onFechar={() => setAbate({ aberto: false, atual: null })}
        onSalvar={async (valorInformado) => {
          const valor = parseValorMonetario(valorInformado)
          const ok = await executar(
            () => fiado.abaterValor(abate.atual, valor),
            'Pagamento parcial registrado.',
          )
          if (ok) setAbate({ aberto: false, atual: null })
        }}
      />

      <ClienteFormModal
        aberto={clienteForm.aberto}
        cliente={clienteForm.atual}
        salvando={salvando}
        onFechar={() => setClienteForm({ aberto: false, atual: null })}
        onSalvar={async (form) => {
          const ok = await executar(
            () => fiado.salvarCliente(form, clienteForm.atual),
            clienteForm.atual ? 'Cliente atualizado.' : 'Cliente cadastrado.',
          )
          if (ok) setClienteForm({ aberto: false, atual: null })
        }}
      />

      <TelefoneRapidoModal
        aberto={telefoneRapido.aberto}
        alvo={telefoneRapido.alvo}
        salvando={salvando}
        onFechar={() => setTelefoneRapido({ aberto: false, alvo: null, depoisCobrar: false })}
        onSalvar={async (telefone) => {
          const alvo = telefoneRapido.alvo
          const ok = await executar(
            () => fiado.salvarTelefoneRapido(alvo, telefone),
            'WhatsApp salvo.',
          )
          if (!ok) return
          setTelefoneRapido({ aberto: false, alvo: null, depoisCobrar: false })
          if (alvo) {
            const itens = alvo.dividas
              ? alvo.dividas.filter((item) => saldoAberto(item) > 0)
              : [alvo]
            const saldo = alvo.saldoAberto ?? saldoAberto(alvo)
            const link = montarLinkWhatsApp({
              telefone,
              nome: alvo.nome,
              itens,
              saldoTotal: saldo,
            })
            if (link) window.open(link, '_blank', 'noopener,noreferrer')
          }
        }}
      />

      <ConfirmModal
        aberto={confirmar.aberto}
        titulo={
          confirmar.tipo === 'excluir'
            ? 'Excluir dívida'
            : confirmar.tipo === 'reabrir'
              ? 'Reabrir dívida'
              : 'Quitar dívida'
        }
        mensagem={
          confirmar.tipo === 'excluir'
            ? `A dívida de ${confirmar.alvo?.nome} será apagada de vez. Essa ação não pode ser desfeita.`
            : confirmar.tipo === 'reabrir'
              ? `A dívida de ${confirmar.alvo?.nome} voltará a ficar em aberto.`
              : `Confirma que ${confirmar.alvo?.nome} já pagou ${confirmar.alvo?.produto}? O registro continua no histórico.`
        }
        confirmarTexto={
          confirmar.tipo === 'excluir' ? 'Excluir' : confirmar.tipo === 'reabrir' ? 'Reabrir' : 'Quitar'
        }
        perigo={confirmar.tipo === 'excluir'}
        carregando={salvando}
        onFechar={() => setConfirmar({ aberto: false, tipo: '', alvo: null })}
        onConfirmar={async () => {
          const tipo = confirmar.tipo
          const alvo = confirmar.alvo
          const ok = await executar(async () => {
            if (tipo === 'excluir') await fiado.removerDivida(alvo)
            else if (tipo === 'reabrir') await fiado.reabrir(alvo)
            else await fiado.marcarComoPaga(alvo)
          }, tipo === 'excluir' ? 'Dívida excluída.' : tipo === 'reabrir' ? 'Dívida reaberta.' : 'Dívida quitada e mantida no histórico.')
          if (ok) setConfirmar({ aberto: false, tipo: '', alvo: null })
        }}
      />
    </div>
  )
}

export default Dashboard
