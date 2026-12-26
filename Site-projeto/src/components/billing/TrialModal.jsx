import { useMemo, useState } from 'react'
import Modal from '../ui/Modal.jsx'
import { formatarData, formatarMoeda } from '../../utils/format.js'
import { adicionarDias, obterPlano, precoDoCiclo } from '../../utils/planos.js'

const METODOS = [
  {
    tipo: 'cartao_gateway',
    titulo: 'Cartão via checkout',
    texto: 'O cartão é informado só no Mercado Pago, Stripe ou Asaas. Aqui não pedimos número nem CVV.',
    label: 'Cartão configurado no gateway',
  },
  {
    tipo: 'pix_automatico',
    titulo: 'Pix Automático',
    texto: 'A cobrança do vencimento sai no Pix recorrente, depois dos 30 dias.',
    label: 'Pix Automático',
  },
  {
    tipo: 'boleto_recorrente',
    titulo: 'Boleto recorrente',
    texto: 'O boleto do vencimento é gerado na data da renovação.',
    label: 'Boleto recorrente',
  },
]

function TrialModal({ aberto, planoId, ciclo, carregando, modo = 'ativar', onAtivar, onFechar }) {
  const [metodo, setMetodo] = useState(null)
  const [confirmado, setConfirmado] = useState(false)
  const plano = obterPlano(planoId || 'vip')
  const fim = useMemo(() => adicionarDias(new Date(), 30), [aberto])

  if (!aberto) return null

  return (
    <Modal
      aberto={aberto}
      titulo={modo === 'trocar' ? 'Trocar método de pagamento' : `Ativar ${plano.nome} com 30 dias grátis`}
      descricao={
        modo === 'trocar'
          ? 'Escolha o novo método. Nenhum cartão é digitado nesta tela.'
          : 'O teste só começa depois de configurar um método de pagamento. Nenhum cartão é digitado nesta tela.'
      }
      onFechar={onFechar}
    >
      <div className="trial-fluxo">
        {modo === 'trocar' ? (
          <p>O novo método vale para a próxima cobrança. Continuamos sem guardar número de cartão ou CVV.</p>
        ) : (
          <>
            <p>
              O teste termina em <strong>{formatarData(fim)}</strong> (hoje + 30 dias). Nessa data, se a renovação
              automática estiver ligada, cobramos <strong>{formatarMoeda(precoDoCiclo(plano, ciclo))}</strong>.
            </p>
            <p>Cancele quando quiser antes do vencimento.</p>
          </>
        )}

        <div className="metodos-pagamento">
          {METODOS.map((item) => (
            <button
              key={item.tipo}
              type="button"
              className={`metodo-card ${metodo?.tipo === item.tipo ? 'ativo' : ''}`}
              onClick={() => {
                setMetodo(item)
                setConfirmado(false)
              }}
            >
              <strong>{item.titulo}</strong>
              <span>{item.texto}</span>
            </button>
          ))}
        </div>

        {metodo?.tipo === 'cartao_gateway' ? (
          <p className="checkout-nota">
            Próximo passo: o checkout do gateway. Depois de configurar lá, confirme abaixo. Não armazenamos número
            completo de cartão nem CVV.
          </p>
        ) : null}

        {metodo ? (
          <label className="trial-confirma">
            <input
              type="checkbox"
              checked={confirmado}
              onChange={(event) => setConfirmado(event.target.checked)}
            />
            Confirmo que o método <strong>{metodo.label}</strong> ficou configurado para a cobrança em{' '}
            {formatarData(fim)}.
          </label>
        ) : null}
      </div>

      <div className="acoes-modal">
        <button type="button" className="botao botao-secundario" onClick={onFechar} disabled={carregando}>
          Agora não
        </button>
        <button
          type="button"
          className="botao botao-primario"
          disabled={!metodo || !confirmado || carregando}
          onClick={() => onAtivar({ tipo: metodo.tipo, label: metodo.label })}
        >
          {carregando ? 'Salvando...' : modo === 'trocar' ? 'Salvar método' : 'Ativar 30 dias grátis'}
        </button>
      </div>
    </Modal>
  )
}

export default TrialModal
