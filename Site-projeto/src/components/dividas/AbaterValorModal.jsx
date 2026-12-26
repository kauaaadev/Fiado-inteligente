import { useEffect, useState } from 'react'
import Modal from '../ui/Modal.jsx'
import Campo from '../ui/Campo.jsx'
import { formatarMoeda } from '../../utils/format.js'
import { percentualPago, saldoAberto } from '../../utils/dividas.js'
import { validarAbatimento } from '../../utils/validacao.js'

function AbaterValorModal({ aberto, divida, salvando, onSalvar, onFechar }) {
  const [valor, setValor] = useState('')
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (aberto) {
      setValor('')
      setErro('')
    }
  }, [aberto, divida])

  if (!divida) return null

  const saldo = saldoAberto(divida)
  const progresso = percentualPago(divida)

  async function enviar(event) {
    event.preventDefault()
    const mensagem = validarAbatimento(valor, saldo)
    setErro(mensagem)
    if (mensagem) return
    await onSalvar(valor)
  }

  return (
    <Modal
      aberto={aberto}
      titulo="Abater valor"
      descricao={`${divida.nome} · ${divida.produto}`}
      onFechar={onFechar}
      tamanho="sm"
    >
      <div className="resumo-abate">
        <p>Saldo em aberto: <strong>{formatarMoeda(saldo)}</strong></p>
        <div className="progresso">
          <div className="progresso-trilho">
            <div className="progresso-barra" style={{ width: `${progresso}%` }} />
          </div>
          <span>{progresso}% já pago</span>
        </div>
      </div>
      <form onSubmit={enviar} noValidate>
        <Campo id="abate" label="Valor recebido agora" erro={erro}>
          <input
            id="abate"
            value={valor}
            onChange={(event) => setValor(event.target.value)}
            placeholder="0,00"
            inputMode="decimal"
          />
        </Campo>
        <div className="acoes-modal">
          <button type="button" className="botao botao-secundario" onClick={onFechar} disabled={salvando}>
            Cancelar
          </button>
          <button type="submit" className="botao botao-primario" disabled={salvando}>
            {salvando ? 'Salvando...' : 'Registrar pagamento'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default AbaterValorModal
