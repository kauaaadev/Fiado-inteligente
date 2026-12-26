import Modal from '../ui/Modal.jsx'
import { formatarMoeda } from '../../utils/format.js'
import { obterPlano, precoDoCiclo } from '../../utils/planos.js'

function CheckoutModal({ aberto, planoId, ciclo, planoAtual, carregando, onConfirmar, onFechar }) {
  if (!planoId) return null

  const plano = obterPlano(planoId)
  const atual = obterPlano(planoAtual)
  const preco = precoDoCiclo(plano, ciclo)
  const upgrade = precoDoCiclo(plano, ciclo) >= precoDoCiclo(atual, ciclo)

  return (
    <Modal
      aberto={aberto}
      titulo={upgrade ? 'Confirmar upgrade' : 'Confirmar mudança de plano'}
      descricao="O pagamento será feito no checkout do provedor. Esta tela não pede número de cartão."
      onFechar={onFechar}
      tamanho="sm"
    >
      <div className="checkout-resumo">
        <p>
          Plano escolhido: <strong>{plano.nome}</strong>
        </p>
        <p>
          Ciclo: <strong>{ciclo === 'anual' ? 'Anual' : 'Mensal'}</strong>
        </p>
        <p>
          Valor: <strong>{formatarMoeda(preco)}</strong>
        </p>
        <p className="checkout-nota">
          Pronto para plugar Mercado Pago, Stripe ou Asaas. Nenhum dado de cartão é coletado aqui.
        </p>
      </div>
      <div className="acoes-modal">
        <button type="button" className="botao botao-secundario" onClick={onFechar} disabled={carregando}>
          Cancelar
        </button>
        <button type="button" className="botao botao-primario" onClick={onConfirmar} disabled={carregando}>
          {carregando ? 'Preparando...' : 'Continuar para o checkout'}
        </button>
      </div>
    </Modal>
  )
}

export default CheckoutModal
