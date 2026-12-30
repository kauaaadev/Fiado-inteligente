import { useMemo, useState } from 'react'
import EmptyState from '../components/ui/EmptyState.jsx'
import Skeleton from '../components/ui/Skeleton.jsx'
import ConfirmModal from '../components/ui/ConfirmModal.jsx'
import ClienteCard from '../components/clientes/ClienteCard.jsx'
import ClienteFormModal from '../components/clientes/ClienteFormModal.jsx'
import TelefoneRapidoModal from '../components/clientes/TelefoneRapidoModal.jsx'
import { saldoAberto } from '../utils/dividas.js'
import { normalizarTexto } from '../utils/format.js'
import { montarLinkWhatsApp } from '../utils/whatsapp.js'
import { lojaProAtivo, montarLinkExtrato } from '../utils/lojaPro.js'
import AvisoLimite from '../components/dividas/AvisoLimite.jsx'
import AdSenseBanner from '../components/ads/AdSenseBanner.jsx'
import { planoEfetivo, usoDoLimite } from '../utils/planos.js'
import { mensagemExclusaoCliente } from '../utils/clientes.js'

function ClientesPage({ fiado, billing, toast, preview }) {
  const [buscaCliente, setBuscaCliente] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [clienteForm, setClienteForm] = useState({ aberto: false, atual: null })
  const [telefoneRapido, setTelefoneRapido] = useState({ aberto: false, alvo: null, acao: 'cobrar' })
  const [clienteExcluir, setClienteExcluir] = useState(null)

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

  const plano = planoEfetivo(billing.assinatura)
  const usoClientes = usoDoLimite(fiado.clientes.length, plano.limites.clientes)
  const nomeLoja = billing.beneficios.whatsappPersonalizado ? billing.assinatura.store_name : ''
  const podeExtrato = lojaProAtivo(billing.assinatura)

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

  function enviarExtrato(cliente) {
    const link = montarLinkExtrato({
      telefone: cliente.telefone,
      nome: cliente.nome,
      dividas: cliente.dividas || [],
      nomeLoja,
    })
    if (!link) {
      setTelefoneRapido({ aberto: true, alvo: cliente, acao: 'extrato' })
      return
    }
    window.open(link, '_blank', 'noopener,noreferrer')
  }

  function cobrarCliente(cliente) {
    const abertas = (cliente.dividas || []).filter((item) => saldoAberto(item) > 0)
    const link = montarLinkWhatsApp({
      telefone: cliente.telefone,
      nome: cliente.nome,
      itens: abertas,
      saldoTotal: cliente.saldoAberto,
      nomeLoja,
    })

    if (!link) {
      setTelefoneRapido({ aberto: true, alvo: cliente, acao: 'cobrar' })
      return
    }

    window.open(link, '_blank', 'noopener,noreferrer')
  }

  return (
    <>
      <div className="secao-topo">
        <div>
          <h1>Clientes</h1>
          <p>Veja quem está devendo, complete o WhatsApp e cobre com uma mensagem pronta.</p>
        </div>
        <button
          type="button"
          className="botao botao-primario"
          onClick={() => {
            if (usoClientes.cheio) {
              toast.mostrar('O plano Grátis permite até 15 clientes. Ative o VIP para cadastrar mais.', 'erro')
              return
            }
            setClienteForm({ aberto: true, atual: null })
          }}
        >
          Novo cliente
        </button>
      </div>

      {usoClientes.cheio || usoClientes.perto ? (
        <AvisoLimite
          preview={preview}
          texto={
            usoClientes.cheio
              ? 'Você chegou a 15 clientes no plano Grátis.'
              : 'Você está perto do limite de 15 clientes do plano Grátis.'
          }
        />
      ) : null}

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
              onExtrato={podeExtrato ? enviarExtrato : undefined}
              onExcluir={(item) => setClienteExcluir(item)}
            />
          ))}
        </section>
      )}

      <AdSenseBanner billing={billing} preview={preview} />

      <ClienteFormModal
        aberto={clienteForm.aberto}
        cliente={clienteForm.atual}
        salvando={salvando}
        onFechar={() => setClienteForm({ aberto: false, atual: null })}
        onSalvar={async (form) => {
          const ok = await executar(
            () => {
              if (!clienteForm.atual && usoClientes.cheio) {
                throw new Error('O plano Grátis permite até 15 clientes. Ative o VIP para cadastrar mais.')
              }
              return fiado.salvarCliente(form, clienteForm.atual)
            },
            clienteForm.atual ? 'Cliente atualizado.' : 'Cliente cadastrado.',
          )
          if (ok) setClienteForm({ aberto: false, atual: null })
        }}
      />

      <ConfirmModal
        aberto={Boolean(clienteExcluir)}
        titulo="Excluir cliente"
        mensagem={mensagemExclusaoCliente(clienteExcluir)}
        confirmarTexto="Excluir"
        perigo
        carregando={salvando}
        onFechar={() => setClienteExcluir(null)}
        onConfirmar={async () => {
          const ok = await executar(() => fiado.removerCliente(clienteExcluir), 'Cliente excluído.')
          if (ok) setClienteExcluir(null)
        }}
      />

      <TelefoneRapidoModal
        aberto={telefoneRapido.aberto}
        alvo={telefoneRapido.alvo}
        salvando={salvando}
        onFechar={() => setTelefoneRapido({ aberto: false, alvo: null, acao: 'cobrar' })}
        onSalvar={async (telefone) => {
          const alvo = telefoneRapido.alvo
          const acao = telefoneRapido.acao
          const ok = await executar(() => fiado.salvarTelefoneRapido(alvo, telefone), 'WhatsApp salvo.')
          if (!ok) return
          setTelefoneRapido({ aberto: false, alvo: null, acao: 'cobrar' })
          const link = acao === 'extrato'
            ? montarLinkExtrato({
              telefone,
              nome: alvo.nome,
              dividas: alvo.dividas || [],
              nomeLoja,
            })
            : montarLinkWhatsApp({
              telefone,
              nome: alvo.nome,
              itens: (alvo.dividas || []).filter((item) => saldoAberto(item) > 0),
              saldoTotal: alvo.saldoAberto,
              nomeLoja,
            })
          if (link) window.open(link, '_blank', 'noopener,noreferrer')
        }}
      />
    </>
  )
}

export default ClientesPage
