import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Banner from '../components/ui/Banner.jsx'
import Skeleton from '../components/ui/Skeleton.jsx'
import ConfirmModal from '../components/ui/ConfirmModal.jsx'
import PlanoAtualBanner from '../components/billing/PlanoAtualBanner.jsx'
import CicloToggle from '../components/billing/CicloToggle.jsx'
import PlanoCard from '../components/billing/PlanoCard.jsx'
import TrialModal from '../components/billing/TrialModal.jsx'
import FaturasTabela from '../components/billing/FaturasTabela.jsx'
import FaqCobranca from '../components/billing/FaqCobranca.jsx'
import UsoLimites from '../components/billing/UsoLimites.jsx'
import ComparativoPlanos from '../components/billing/ComparativoPlanos.jsx'
import { PLANOS, checkoutPendenteVisivel, planoEfetivo, testeGratisDisponivel } from '../utils/planos.js'
import { formatarMoeda } from '../utils/format.js'
import { saldoAberto } from '../utils/dividas.js'
import { comPreview } from '../utils/rotas.js'
import { cancelarUpgradeLojaPro, iniciarUpgradeLojaPro } from '../services/upgradeLojaPro.js'

function PaymentsPage({ fiado, billing, toast, preview }) {
  const [ciclo, setCiclo] = useState(billing.assinatura.ciclo || 'mensal')
  const [planoTrial, setPlanoTrial] = useState(null)
  const [modoTrial, setModoTrial] = useState('ativar')
  const [salvando, setSalvando] = useState(false)
  const [nomeLoja, setNomeLoja] = useState(billing.assinatura.store_name || '')
  const [cancelarAberto, setCancelarAberto] = useState(false)
  const [cancelando, setCancelando] = useState(false)
  const [voltarGratisAberto, setVoltarGratisAberto] = useState(false)
  const [voltandoGratis, setVoltandoGratis] = useState(false)
  const [upgradeAberto, setUpgradeAberto] = useState(false)
  const [upgradeOcupado, setUpgradeOcupado] = useState(false)
  const navigate = useNavigate()
  const checkoutNoSite = Boolean(import.meta.env.VITE_MP_PUBLIC_KEY)
  const [searchParams, setSearchParams] = useSearchParams()
  const recarregarAssinatura = useRef(billing.recarregar)
  const mostrarToast = useRef(toast.mostrar)
  recarregarAssinatura.current = billing.recarregar
  mostrarToast.current = toast.mostrar

  useEffect(() => {
    const retorno = searchParams.get('mp') || searchParams.get('status') || searchParams.get('collection_status')
    if (!retorno) return undefined

    const mapa = {
      retorno: 'Você voltou do Mercado Pago. O plano é atualizado assim que o pagamento for confirmado.',
      sucesso: 'Pagamento recebido. Estamos confirmando a assinatura.',
      approved: 'Pagamento aprovado. Estamos confirmando a assinatura.',
      success: 'Pagamento aprovado. Estamos confirmando a assinatura.',
      pendente: 'O pagamento ficou pendente. Assim que o Mercado Pago confirmar, o plano é atualizado.',
      pending: 'O pagamento ficou pendente. Assim que o Mercado Pago confirmar, o plano é atualizado.',
      falha: 'O checkout não foi concluído. Você pode tentar de novo quando quiser.',
      failure: 'O checkout não foi concluído. Você pode tentar de novo quando quiser.',
      rejected: 'O pagamento foi recusado. Tente outro meio no Mercado Pago.',
    }
    const chaveAviso = `fiado-mp-retorno-${retorno}`
    if (sessionStorage.getItem(chaveAviso) !== 'visto') {
      sessionStorage.setItem(chaveAviso, 'visto')
      mostrarToast.current(
        mapa[retorno] || 'Retorno do Mercado Pago recebido. Atualizando a assinatura.',
        retorno === 'falha' || retorno === 'failure' || retorno === 'rejected' ? 'erro' : 'sucesso',
      )
    }

    let tentativas = 0
    let timer = 0
    const atualizar = () => {
      recarregarAssinatura.current()
      tentativas += 1
      if (tentativas < 4) timer = window.setTimeout(atualizar, 2500)
    }
    atualizar()

    const proximos = new URLSearchParams(searchParams)
    ;['mp', 'status', 'collection_status', 'preapproval_id', 'payment_id', 'preference_id'].forEach((chave) => {
      proximos.delete(chave)
    })
    setSearchParams(proximos, { replace: true })
    return () => window.clearTimeout(timer)
  }, [searchParams, setSearchParams])

  const uso = useMemo(
    () => ({
      clientes: fiado.clientes.length,
      dividasAbertas: fiado.dividas.filter((divida) => saldoAberto(divida) > 0).length,
    }),
    [fiado.clientes.length, fiado.dividas],
  )

  const plano = planoEfetivo(billing.assinatura)
  const testeDisponivel = testeGratisDisponivel(billing.assinatura)
  const checkoutPendente = checkoutPendenteVisivel(billing.assinatura)
  const upgradePendente = Boolean(billing.assinatura.upgrade_preapproval_id)
  const vipPodeTrocar = plano.id === 'vip'
  const cobrancaPendente =
    !billing.capacidades.tabelaAssinaturas ||
    !billing.capacidades.tabelaFaturas ||
    !billing.capacidades.camposVip

  async function ativarTrial(metodo) {
    setSalvando(true)
    try {
      if (!preview) {
        await abrirCheckout(planoTrial?.id)
        return
      }
      if (modoTrial === 'trocar') {
        await billing.salvarMetodo(metodo)
        toast.mostrar('Método de pagamento atualizado.', 'sucesso')
      } else {
        await billing.ativarTrial({
          planoId: planoTrial.id,
          ciclo,
          metodo,
          storeName: nomeLoja,
        })
        toast.mostrar('Teste grátis ativado. Os benefícios VIP já estão liberados.', 'sucesso')
      }
      setPlanoTrial(null)
    } catch (error) {
      toast.mostrar(error.message || 'Não foi possível ativar o teste.', 'erro')
    } finally {
      setSalvando(false)
    }
  }

  async function abrirCheckout(planoId) {
    if (!planoId || planoId === 'gratis') return
    setSalvando(true)
    try {
      const checkout = await billing.pedirCheckout(planoId, ciclo)
      if (!checkout?.checkoutUrl) {
        throw new Error('O Mercado Pago não devolveu o endereço do checkout.')
      }
      window.location.assign(checkout.checkoutUrl)
    } catch (error) {
      toast.mostrar(error.message || 'Não foi possível abrir o checkout do Mercado Pago.', 'erro')
    } finally {
      setSalvando(false)
    }
  }

  function verRecibo(fatura) {
    if (fatura.recibo_url) {
      window.open(fatura.recibo_url, '_blank', 'noopener,noreferrer')
      return
    }
    toast.mostrar(
      `Recibo de ${formatarMoeda(fatura.valor)} em ${fatura.plano}. O arquivo oficial virá do provedor de pagamento.`,
      'sucesso',
    )
  }

  return (
    <>
      <div className="secao-topo">
        <div>
          <h1>Planos e pagamentos</h1>
          <p>
            {testeDisponivel
              ? 'Use o Grátis no dia a dia ou ative o Plano VIP com 30 dias grátis.'
              : 'Use o Grátis no dia a dia ou assine o Plano VIP.'}
          </p>
        </div>
      </div>

      {cobrancaPendente && !preview ? (
        <Banner titulo="A cobrança completa ainda não está no banco">
          Rode as migrations até <code>0005_launch_hardening.sql</code> no SQL Editor. Enquanto isso, o plano
          fica no Grátis e o checkout não grava a assinatura.
        </Banner>
      ) : null}

      {billing.erro ? <Banner titulo="Não foi possível carregar a assinatura">{billing.erro}</Banner> : null}

      {billing.carregando ? (
        <Skeleton linhas={2} />
      ) : (
        <>
          <PlanoAtualBanner
            assinatura={billing.assinatura}
            ocupado={salvando || voltandoGratis}
            onRetomarCheckout={() => {
              if (billing.assinatura.checkout_url) {
                window.location.assign(billing.assinatura.checkout_url)
                return
              }
              abrirCheckout(billing.assinatura.plan || billing.assinatura.plano)
            }}
            onVoltarGratis={() => setVoltarGratisAberto(true)}
          />
          <UsoLimites plano={plano} uso={uso} />

          {upgradePendente ? (
            <section className="gestao-assinatura">
              <h2>Troca para o Loja Pro em andamento</h2>
              <p>
                O Plano VIP continua ativo enquanto o checkout do Loja Pro não for autorizado.
                Se você sair agora, nada muda na cobrança atual.
              </p>
              <div className="acoes-modal">
                <button
                  type="button"
                  className="botao botao-primario"
                  onClick={async () => {
                    if (preview) {
                      const fim = billing.assinatura.trial_ends_at || billing.assinatura.next_billing_date
                      await billing.salvarUpgradePreview({
                        plan: 'loja_pro',
                        plano: 'loja_pro',
                        ciclo: billing.assinatura.upgrade_ciclo || ciclo,
                        status: billing.assinatura.status === 'trial' ? 'trial' : 'ativa',
                        trial_ends_at: billing.assinatura.status === 'trial' ? fim : billing.assinatura.trial_ends_at,
                        next_billing_date: fim,
                        upgrade_preapproval_id: null,
                        upgrade_checkout_url: null,
                        upgrade_ciclo: null,
                      })
                      toast.mostrar('Loja Pro liberado no preview. O período já liberado foi mantido.', 'sucesso')
                      return
                    }
                    if (billing.assinatura.upgrade_checkout_url) {
                      window.location.assign(billing.assinatura.upgrade_checkout_url)
                    }
                  }}
                >
                  {preview ? 'Confirmar Loja Pro no preview' : 'Retomar checkout do Loja Pro'}
                </button>
                <button
                  type="button"
                  className="botao botao-secundario"
                  disabled={upgradeOcupado}
                  onClick={async () => {
                    setUpgradeOcupado(true)
                    try {
                      if (preview) {
                        await billing.salvarUpgradePreview(null)
                      } else {
                        await cancelarUpgradeLojaPro()
                        await billing.recarregar()
                      }
                      toast.mostrar('A troca foi cancelada. O Plano VIP continua ativo.', 'sucesso')
                    } catch (error) {
                      toast.mostrar(error.message || 'Não foi possível cancelar a troca.', 'erro')
                    } finally {
                      setUpgradeOcupado(false)
                    }
                  }}
                >
                  Manter o VIP
                </button>
              </div>
            </section>
          ) : null}

          {(billing.assinatura.status === 'trial' || billing.assinatura.status === 'ativa') &&
          ['vip', 'loja_pro'].includes(billing.assinatura.plan || billing.assinatura.plano) ? (
            <section className="gestao-assinatura">
              <h2>Gerenciar teste e renovação</h2>
              <p>
                Método atual: {billing.assinatura.payment_method_label || 'não configurado'}. A cobrança automática
                acontece no vencimento, se a renovação continuar ligada.
              </p>
              <div className="acoes-modal">
                {billing.assinatura.auto_renew ? (
                  <button
                    type="button"
                    className="botao botao-fantasma perigo"
                    onClick={() => setCancelarAberto(true)}
                  >
                    Cancelar renovação automática
                  </button>
                ) : (
                  <p>A renovação automática está desligada. O plano segue até o fim do período já liberado.</p>
                )}
              </div>
            </section>
          ) : null}

          {billing.beneficios.whatsappPersonalizado ? (
            <section className="gestao-assinatura">
              <h2>Nome da loja no WhatsApp</h2>
              <label className="campo">
                <span className="campo-label">Como a loja aparece na cobrança</span>
                <input
                  value={nomeLoja}
                  onChange={(event) => setNomeLoja(event.target.value)}
                  placeholder="Ex.: Mercadinho da Maria"
                />
              </label>
              <button
                type="button"
                className="botao botao-primario"
                onClick={async () => {
                  await billing.salvarNomeLoja(nomeLoja.trim())
                  toast.mostrar('Nome da loja salvo para as cobranças.', 'sucesso')
                }}
              >
                Salvar nome da loja
              </button>
            </section>
          ) : null}

          <div className="planos-cabecalho">
            <div>
              <h2>Escolha o plano da loja</h2>
              <p>
            {testeDisponivel
              ? 'O plano Grátis não tem mensalidade. O VIP e o Loja Pro começam com 30 dias de teste.'
              : 'O plano Grátis não tem mensalidade. O VIP e o Loja Pro são cobrados na assinatura.'}
            {checkoutNoSite ? ' O cartão pode ser informado nesta página, nos campos seguros do Mercado Pago.' : ' Sem a chave pública, o cartão é informado no checkout do Mercado Pago.'}
          </p>
            </div>
            <CicloToggle ciclo={ciclo} onChange={setCiclo} />
          </div>

          <section className="planos-grid">
            {PLANOS.map((item) => (
              <PlanoCard
                key={item.id}
                plano={item}
                ciclo={ciclo}
                planoAtual={plano.id}
                pendente={checkoutPendente}
                testeDisponivel={testeDisponivel}
                onEscolher={(escolhido) => {
                  if (escolhido.id === 'gratis') {
                    if (checkoutPendente) setVoltarGratisAberto(true)
                    return
                  }
                  if (escolhido.id === 'loja_pro' && vipPodeTrocar) {
                    setUpgradeAberto(true)
                    return
                  }
                  if (preview || checkoutNoSite) {
                    navigate(comPreview(`/checkout?plano=${escolhido.id}&ciclo=${ciclo}`, preview))
                    return
                  }
                  abrirCheckout(escolhido.id)
                }}
              />
            ))}
          </section>

          <ComparativoPlanos />

          <section className="faturas-secao">
            <h2>Histórico de faturas</h2>
            <FaturasTabela faturas={billing.faturas} onRecibo={verRecibo} />
          </section>

          <FaqCobranca />

          <p className="aviso-reembolso">
            Cancelamento, teste de 30 dias e direito de arrependimento estão na{' '}
            <Link to={comPreview('/reembolso', preview)}>Política de Reembolso e Cancelamento</Link>.
          </p>
        </>
      )}

      <TrialModal
        aberto={Boolean(planoTrial)}
        planoId={planoTrial?.id}
        ciclo={ciclo}
        modo={modoTrial}
        carregando={salvando}
        onFechar={() => setPlanoTrial(null)}
        onAtivar={ativarTrial}
      />

      <ConfirmModal
        aberto={upgradeAberto}
        titulo="Trocar o VIP pelo Loja Pro"
        mensagem={
          billing.assinatura.status === 'trial'
            ? 'O restante do teste do VIP continua no Loja Pro, com a mesma data de fim. O VIP só é cancelado depois que o Mercado Pago autorizar o Loja Pro. Se você abandonar o checkout, o VIP segue igual.'
            : 'O Loja Pro começa agora. A primeira cobrança do Loja Pro fica para o fim do período VIP que você já pagou, para não cobrar duas vezes. O VIP só é cancelado depois que o Loja Pro for autorizado. Se abandonar o checkout, o VIP continua.'
        }
        confirmarTexto="Continuar para o Loja Pro"
        cancelarTexto="Manter o VIP"
        carregando={upgradeOcupado}
        onFechar={() => setUpgradeAberto(false)}
        onConfirmar={async () => {
          setUpgradeOcupado(true)
          try {
            if (preview) {
              navigate(comPreview(`/checkout?plano=loja_pro&ciclo=${ciclo}`, true))
              return
            }
            if (checkoutNoSite) {
              navigate(comPreview(`/checkout?plano=loja_pro&ciclo=${ciclo}`, preview))
              return
            }
            const checkout = await iniciarUpgradeLojaPro(ciclo)
            window.location.assign(checkout.checkoutUrl)
          } catch (error) {
            toast.mostrar(error.message || 'Não foi possível iniciar a troca.', 'erro')
          } finally {
            setUpgradeOcupado(false)
          }
        }}
      />

      <ConfirmModal
        aberto={voltarGratisAberto}
        titulo="Voltar ao plano Grátis"
        mensagem="A tentativa de pagamento no Mercado Pago será cancelada. O teste de 30 dias não é consumido se o cartão ainda não foi autorizado."
        confirmarTexto="Voltar ao Grátis"
        cancelarTexto="Continuar o checkout"
        carregando={voltandoGratis}
        onFechar={() => setVoltarGratisAberto(false)}
        onConfirmar={async () => {
          setVoltandoGratis(true)
          try {
            const resultado = await billing.abandonarCheckout()
            toast.mostrar(resultado?.mensagem || 'Você voltou ao plano Grátis.', 'sucesso')
            setVoltarGratisAberto(false)
          } catch (error) {
            toast.mostrar(error.message || 'Não foi possível voltar ao Grátis.', 'erro')
          } finally {
            setVoltandoGratis(false)
          }
        }}
      />

      <ConfirmModal
        aberto={cancelarAberto}
        titulo="Cancelar renovação automática"
        mensagem="A próxima cobrança deixa de acontecer. Se você estiver no teste, o plano pago segue até o fim dos 30 dias. Se já houver um ciclo pago, o acesso continua até essa data."
        confirmarTexto="Cancelar renovação"
        cancelarTexto="Manter renovação"
        perigo
        carregando={cancelando}
        onFechar={() => setCancelarAberto(false)}
        onConfirmar={async () => {
          setCancelando(true)
          try {
            const resultado = await billing.cancelarAutoRenew()
            toast.mostrar(
              resultado?.mensagem || 'Renovação automática cancelada.',
              'sucesso',
            )
            setCancelarAberto(false)
          } catch (error) {
            toast.mostrar(error.message || 'Não foi possível cancelar a renovação.', 'erro')
          } finally {
            setCancelando(false)
          }
        }}
      />
    </>
  )
}

export default PaymentsPage
