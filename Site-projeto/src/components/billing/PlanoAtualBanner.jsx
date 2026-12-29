import { formatarData, formatarMoeda } from '../../utils/format.js'
import {
  assinaturaVipAtiva,
  checkoutPendenteVisivel,
  diasRestantesTrial,
  pendenciaExpirada,
  planoDaAssinatura,
  precoDoCiclo,
  rotuloAssinatura,
} from '../../utils/planos.js'

function statusRotulo(assinatura) {
  if (assinatura.status === 'trial' && assinaturaVipAtiva(assinatura)) return 'Teste grátis'
  if (checkoutPendenteVisivel(assinatura)) return 'Pagamento pendente'
  if (pendenciaExpirada(assinatura)) return 'Ativa'
  if (assinatura.status === 'cancelada') return 'Cancelada'
  if (assinatura.status === 'atrasada') return 'Em atraso'
  return 'Ativa'
}

function PlanoAtualBanner({ assinatura, onRetomarCheckout, onVoltarGratis, ocupado = false }) {
  const pendente = checkoutPendenteVisivel(assinatura)
  const plano = pendenciaExpirada(assinatura) ? planoDaAssinatura({ plan: 'gratis' }) : planoDaAssinatura(assinatura)
  const preco = precoDoCiclo(plano, assinatura.ciclo)
  const vencimento = assinatura.next_billing_date || assinatura.trial_ends_at || assinatura.renovacao_em

  return (
    <section className="plano-atual">
      <div>
        <p className="plano-kicker">Plano atual</p>
        <h2>{rotuloAssinatura(assinatura)}</h2>
        <p>
          {plano.id === 'gratis'
            ? 'Sem mensalidade'
            : `${assinatura.ciclo === 'anual' ? 'Cobrança anual' : 'Cobrança mensal'} · ${formatarMoeda(preco)}`}
        </p>
        {assinatura.payment_method_configured ? (
          <p>Método: {assinatura.payment_method_label}</p>
        ) : (
          <p>Nenhum método de pagamento configurado.</p>
        )}
      </div>
      <div className="plano-atual-meta">
        <span className={`selo ${assinaturaVipAtiva(assinatura) || plano.id === 'gratis' ? 'selo-pago' : 'selo-aberto'}`}>
          {statusRotulo(assinatura)}
        </span>
        {assinatura.status === 'trial' ? (
          <p>{diasRestantesTrial(assinatura)} dias restantes no teste</p>
        ) : null}
        <p>
          {vencimento
            ? assinatura.auto_renew
              ? `Próxima cobrança em ${formatarData(vencimento)}`
              : `Acesso até ${formatarData(vencimento)}`
            : 'Sem cobrança agendada'}
        </p>
        <p>{assinatura.auto_renew ? 'Renovação automática ligada' : 'Renovação automática desligada'}</p>
      </div>
      {pendente ? (
        <div className="plano-pendente">
          <p>Termine o cadastro do cartão no Mercado Pago ou volte ao Grátis.</p>
          <div className="acoes-modal">
            <button
              type="button"
              className="botao botao-primario"
              onClick={onRetomarCheckout}
              disabled={ocupado || !assinatura.checkout_url}
            >
              Retomar checkout
            </button>
            <button type="button" className="botao botao-secundario" onClick={onVoltarGratis} disabled={ocupado}>
              Voltar ao Grátis
            </button>
          </div>
        </div>
      ) : null}
    </section>
  )
}

export default PlanoAtualBanner
