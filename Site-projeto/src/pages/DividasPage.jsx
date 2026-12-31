import { useMemo, useState } from 'react'
import EmptyState from '../components/ui/EmptyState.jsx'
import Skeleton from '../components/ui/Skeleton.jsx'
import ConfirmModal from '../components/ui/ConfirmModal.jsx'
import KpiCards from '../components/dividas/KpiCards.jsx'
import FiltrosDividas from '../components/dividas/FiltrosDividas.jsx'
import DividaCard from '../components/dividas/DividaCard.jsx'
import DividaFormModal from '../components/dividas/DividaFormModal.jsx'
import AbaterValorModal from '../components/dividas/AbaterValorModal.jsx'
import TelefoneRapidoModal from '../components/clientes/TelefoneRapidoModal.jsx'
import AvisoLimite from '../components/dividas/AvisoLimite.jsx'
import AdSenseBanner from '../components/ads/AdSenseBanner.jsx'
import { calcularKpis, contarPorStatus, filtrarDividas, saldoAberto } from '../utils/dividas.js'
import { formatarDataPagamento, formatarMoeda, parseValorMonetario } from '../utils/format.js'
import { montarLinkWhatsApp } from '../utils/whatsapp.js'
import { planoEfetivo, usoDoLimite } from '../utils/planos.js'
import { baixarCsvDividas, dividaAtrasada, linhaDoTempo, resumoFinanceiroVip } from '../utils/relatorio.js'

function DividasPage({ fiado, billing, toast, preview }) {
  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState('todas')
  const [ordenacao, setOrdenacao] = useState('recentes')
  const [salvando, setSalvando] = useState(false)
  const [dividaForm, setDividaForm] = useState({ aberto: false, atual: null })
  const [abate, setAbate] = useState({ aberto: false, atual: null })
  const [telefoneRapido, setTelefoneRapido] = useState({ aberto: false, alvo: null })
  const [confirmar, setConfirmar] = useState({ aberto: false, tipo: '', alvo: null })

  const kpis = useMemo(() => calcularKpis(fiado.dividas), [fiado.dividas])
  const contagens = useMemo(() => contarPorStatus(fiado.dividas), [fiado.dividas])
  const dividasFiltradas = useMemo(
    () => filtrarDividas(fiado.dividas, { busca, status, ordenacao }),
    [fiado.dividas, busca, status, ordenacao],
  )
  const plano = planoEfetivo(billing.assinatura)
  const beneficios = billing.beneficios
  const usoDividas = usoDoLimite(
    fiado.dividas.filter((divida) => saldoAberto(divida) > 0).length,
    plano.limites.dividasAbertas,
  )
  const resumoVip = useMemo(
    () => resumoFinanceiroVip(fiado.dividas, fiado.pagamentos),
    [fiado.dividas, fiado.pagamentos],
  )
  const historico = useMemo(
    () => linhaDoTempo(fiado.dividas, fiado.pagamentos),
    [fiado.dividas, fiado.pagamentos],
  )
  const nomeLoja = beneficios.whatsappPersonalizado ? billing.assinatura.store_name : ''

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

  function cobrarDivida(divida) {
    const link = montarLinkWhatsApp({
      telefone: divida.telefone,
      nome: divida.nome,
      itens: [divida],
      saldoTotal: saldoAberto(divida),
      nomeLoja,
    })

    if (!link) {
      setTelefoneRapido({ aberto: true, alvo: divida })
      return
    }

    window.open(link, '_blank', 'noopener,noreferrer')
  }

  return (
    <>
      <div className="secao-topo">
        <div>
          <h1>Dívidas da loja</h1>
          <p>Acompanhe o que está em aberto, o que foi abatido e o histórico do que já foi pago.</p>
        </div>
        <div className="acoes-topo">
          {beneficios.exportacaoCsv ? (
            <button
              type="button"
              className="botao botao-secundario"
              onClick={() => {
                baixarCsvDividas(fiado.dividas)
                toast.mostrar('Relatório CSV baixado.', 'sucesso')
              }}
            >
              Exportar CSV
            </button>
          ) : null}
          <button
            type="button"
            className="botao botao-primario"
            onClick={() => {
              if (usoDividas.cheio) {
                toast.mostrar('O plano Grátis permite até 30 dívidas em aberto. Ative o VIP para continuar.', 'erro')
                return
              }
              setDividaForm({ aberto: true, atual: null })
            }}
          >
            Nova dívida
          </button>
        </div>
      </div>

      {usoDividas.cheio || usoDividas.perto ? (
        <AvisoLimite
          preview={preview}
          texto={
            usoDividas.cheio
              ? 'Você chegou a 30 dívidas em aberto no plano Grátis.'
              : 'Você está perto do limite de 30 dívidas em aberto do plano Grátis.'
          }
        />
      ) : null}

      <KpiCards kpis={kpis} />
      {beneficios.resumoAvancado ? (
        <section className="resumo-avancado" aria-label="Resumo financeiro do VIP">
          <article>
            <span>Total a receber</span>
            <strong>{formatarMoeda(resumoVip.totalReceber)}</strong>
            <small>Saldo que ainda falta receber</small>
          </article>
          <article className="resumo-vencido">
            <span>Total vencido</span>
            <strong>{formatarMoeda(resumoVip.totalVencido)}</strong>
            <small>Saldo de dívidas em atraso</small>
          </article>
          <article>
            <span>Recebido neste mês</span>
            <strong>{formatarMoeda(resumoVip.recebidoMes)}</strong>
            <small>Pagamentos do mês, no dia local</small>
          </article>
        </section>
      ) : null}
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
              permiteParcial={beneficios.pagamentosParciais}
              atrasada={beneficios.alertasAtraso && dividaAtrasada(divida)}
              onAbater={(item) => {
                if (!beneficios.pagamentosParciais) {
                  toast.mostrar('Abater valor faz parte do Plano VIP.', 'erro')
                  return
                }
                setAbate({ aberto: true, atual: item })
              }}
              onQuitar={(item) => setConfirmar({ aberto: true, tipo: 'quitar', alvo: item })}
              onEditar={(item) => setDividaForm({ aberto: true, atual: item })}
              onReabrir={(item) => setConfirmar({ aberto: true, tipo: 'reabrir', alvo: item })}
              onExcluir={(item) => setConfirmar({ aberto: true, tipo: 'excluir', alvo: item })}
              onCobrar={cobrarDivida}
            />
          ))}
        </section>
      )}

      <DividaFormModal
        aberto={dividaForm.aberto}
        divida={dividaForm.atual}
        clientes={fiado.clientes}
        salvando={salvando}
        onFechar={() => setDividaForm({ aberto: false, atual: null })}
        onSalvar={async (form) => {
          const ok = await executar(
            () => {
              if (!dividaForm.atual && usoDividas.cheio) {
                throw new Error('O plano Grátis permite até 30 dívidas em aberto. Ative o VIP para continuar.')
              }
              return fiado.salvarDivida(form, dividaForm.atual)
            },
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

      <TelefoneRapidoModal
        aberto={telefoneRapido.aberto}
        alvo={telefoneRapido.alvo}
        salvando={salvando}
        onFechar={() => setTelefoneRapido({ aberto: false, alvo: null })}
        onSalvar={async (telefone) => {
          const alvo = telefoneRapido.alvo
          const ok = await executar(() => fiado.salvarTelefoneRapido(alvo, telefone), 'WhatsApp salvo.')
          if (!ok) return
          setTelefoneRapido({ aberto: false, alvo: null })
          const link = montarLinkWhatsApp({
            telefone,
            nome: alvo.nome,
            itens: [alvo],
            saldoTotal: saldoAberto(alvo),
            nomeLoja,
          })
          if (link) window.open(link, '_blank', 'noopener,noreferrer')
        }}
      />

      {beneficios.historicoCompleto && historico.length > 0 ? (
        <section className="linha-tempo">
          <h2>Histórico de pagamentos</h2>
          <ol>
            {historico.map((item) => (
              <li key={`hist-${item.id}`}>
                <strong>{item.nome}</strong> pagou {formatarMoeda(item.valor)} de {item.produto}
                <span>{formatarDataPagamento(item.pago_em)}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <AdSenseBanner billing={billing} preview={preview} />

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
    </>
  )
}

export default DividasPage
