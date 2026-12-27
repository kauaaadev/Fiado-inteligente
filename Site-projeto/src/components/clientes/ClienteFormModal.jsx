import { useEffect, useState } from 'react'
import Modal from '../ui/Modal.jsx'
import Campo from '../ui/Campo.jsx'
import { formatarTelefone } from '../../utils/format.js'
import { temErros, validarCliente } from '../../utils/validacao.js'

const vazio = { nome: '', telefone: '', observacao: '' }

function ClienteFormModal({ aberto, cliente, salvando, onSalvar, onFechar }) {
  const [form, setForm] = useState(vazio)
  const [erros, setErros] = useState({})

  useEffect(() => {
    if (!aberto) return
    setForm({
      nome: cliente?.nome || '',
      telefone: formatarTelefone(cliente?.telefone || ''),
      observacao: cliente?.observacao || '',
    })
    setErros({})
  }, [aberto, cliente])

  async function enviar(event) {
    event.preventDefault()
    const proximos = validarCliente(form)
    setErros(proximos)
    if (temErros(proximos)) return
    await onSalvar(form)
  }

  return (
    <Modal
      aberto={aberto}
      titulo={cliente ? 'Editar cliente' : 'Novo cliente'}
      descricao="Guarde o nome e o WhatsApp para cobrar depois com facilidade."
      onFechar={onFechar}
      tamanho="sm"
    >
      <form onSubmit={enviar} noValidate>
        <Campo id="cliente-nome" label="Nome" erro={erros.nome}>
          <input
            id="cliente-nome"
            value={form.nome}
            maxLength={80}
            onChange={(event) => setForm((atual) => ({ ...atual, nome: event.target.value }))}
            placeholder="Nome do cliente"
          />
        </Campo>
        <Campo id="cliente-telefone" label="WhatsApp (opcional)" erro={erros.telefone}>
          <input
            id="cliente-telefone"
            value={form.telefone}
            maxLength={16}
            onChange={(event) => setForm((atual) => ({ ...atual, telefone: formatarTelefone(event.target.value) }))}
            placeholder="(11) 98888-7777"
            inputMode="tel"
          />
        </Campo>
        <Campo id="cliente-obs" label="Observação (opcional)">
          <textarea
            id="cliente-obs"
            rows="3"
            value={form.observacao}
            maxLength={500}
            onChange={(event) => setForm((atual) => ({ ...atual, observacao: event.target.value }))}
          />
        </Campo>
        <div className="acoes-modal">
          <button type="button" className="botao botao-secundario" onClick={onFechar} disabled={salvando}>
            Cancelar
          </button>
          <button type="submit" className="botao botao-primario" disabled={salvando}>
            {salvando ? 'Salvando...' : 'Salvar cliente'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default ClienteFormModal
