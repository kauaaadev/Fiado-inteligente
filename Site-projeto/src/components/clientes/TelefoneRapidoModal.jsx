import { useEffect, useState } from 'react'
import Modal from '../ui/Modal.jsx'
import Campo from '../ui/Campo.jsx'
import { formatarTelefone } from '../../utils/format.js'
import { validarTelefoneOpcional } from '../../utils/validacao.js'

function TelefoneRapidoModal({ aberto, alvo, salvando, onSalvar, onFechar }) {
  const [telefone, setTelefone] = useState('')
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (aberto) {
      setTelefone('')
      setErro('')
    }
  }, [aberto, alvo])

  async function enviar(event) {
    event.preventDefault()
    if (!telefone.trim()) {
      setErro('Informe o WhatsApp para enviar a cobrança.')
      return
    }
    const mensagem = validarTelefoneOpcional(telefone)
    setErro(mensagem)
    if (mensagem) return
    await onSalvar(telefone)
  }

  return (
    <Modal
      aberto={aberto}
      titulo="Adicionar WhatsApp"
      descricao={alvo ? `Cadastre o número de ${alvo.nome} para abrir a conversa.` : ''}
      onFechar={onFechar}
      tamanho="sm"
    >
      <form onSubmit={enviar} noValidate>
        <Campo id="telefone-rapido" label="WhatsApp" erro={erro}>
          <input
            id="telefone-rapido"
            value={telefone}
            onChange={(event) => setTelefone(formatarTelefone(event.target.value))}
            placeholder="(11) 98888-7777"
            inputMode="tel"
          />
        </Campo>
        <div className="acoes-modal">
          <button type="button" className="botao botao-secundario" onClick={onFechar} disabled={salvando}>
            Agora não
          </button>
          <button type="submit" className="botao botao-primario" disabled={salvando}>
            {salvando ? 'Salvando...' : 'Salvar e cobrar'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default TelefoneRapidoModal
