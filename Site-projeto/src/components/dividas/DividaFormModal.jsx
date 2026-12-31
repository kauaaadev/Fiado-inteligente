import { useEffect, useState } from 'react'
import Modal from '../ui/Modal.jsx'
import Campo from '../ui/Campo.jsx'
import { dataHojeIso, dataParaInput, formatarTelefone } from '../../utils/format.js'
import { temErros, validarDivida } from '../../utils/validacao.js'

const formVazio = {
  cliente_id: '',
  nome: '',
  telefone: '',
  produto: '',
  valor: '',
  data: dataHojeIso(),
  vencimento: '',
  observacao: '',
}

function DividaFormModal({ aberto, divida, clientes, salvando, onSalvar, onFechar }) {
  const [form, setForm] = useState(formVazio)
  const [erros, setErros] = useState({})
  const [modoNovo, setModoNovo] = useState(true)

  useEffect(() => {
    if (!aberto) return
    if (divida) {
      setForm({
        cliente_id: divida.cliente_id || '',
        nome: divida.nome || '',
        telefone: formatarTelefone(divida.telefone || ''),
        produto: divida.produto || '',
        valor: String(divida.valor ?? ''),
        data: dataParaInput(divida.data),
        vencimento: divida.vencimento ? dataParaInput(divida.vencimento) : '',
        observacao: divida.observacao || '',
      })
      setModoNovo(!divida.cliente_id)
    } else {
      setForm({ ...formVazio, data: dataHojeIso(), vencimento: '' })
      setModoNovo(true)
    }
    setErros({})
  }, [aberto, divida])

  function atualizar(campo, valor) {
    setForm((atual) => ({ ...atual, [campo]: valor }))
  }

  function escolherCliente(id) {
    if (id === 'novo') {
      setModoNovo(true)
      setForm((atual) => ({ ...atual, cliente_id: '', nome: '', telefone: '' }))
      return
    }
    const cliente = clientes.find((item) => String(item.id) === String(id))
    setModoNovo(false)
    setForm((atual) => ({
      ...atual,
      cliente_id: cliente?.id || '',
      nome: cliente?.nome || '',
      telefone: formatarTelefone(cliente?.telefone || ''),
    }))
  }

  async function enviar(event) {
    event.preventDefault()
    const proximos = validarDivida(form)
    setErros(proximos)
    if (temErros(proximos)) return
    await onSalvar(form)
  }

  return (
    <Modal
      aberto={aberto}
      titulo={divida ? 'Editar dívida' : 'Nova dívida'}
      descricao="Anote o cliente, o que foi levado e o valor combinado."
      onFechar={onFechar}
    >
      <form onSubmit={enviar} className="form-grid" noValidate>
        <Campo id="cliente-select" label="Cliente">
          <select
            id="cliente-select"
            value={modoNovo ? 'novo' : String(form.cliente_id || 'novo')}
            onChange={(event) => escolherCliente(event.target.value)}
          >
            <option value="novo">Novo cliente</option>
            {clientes
              .filter((cliente) => cliente.origem === 'cadastro' || !String(cliente.id).startsWith('tmp-'))
              .map((cliente) => (
                <option key={cliente.id} value={cliente.id}>
                  {cliente.nome}
                </option>
              ))}
          </select>
        </Campo>

        <Campo id="nome" label="Nome do cliente" erro={erros.nome}>
          <input
            id="nome"
            value={form.nome}
            maxLength={80}
            onChange={(event) => atualizar('nome', event.target.value)}
            placeholder="Ex.: Ana Souza"
          />
        </Campo>

        <Campo id="telefone" label="WhatsApp (opcional)" erro={erros.telefone}>
          <input
            id="telefone"
            value={form.telefone}
            maxLength={16}
            onChange={(event) => atualizar('telefone', formatarTelefone(event.target.value))}
            placeholder="(11) 98888-7777"
            inputMode="tel"
          />
        </Campo>

        <Campo id="produto" label="Produto ou descrição" erro={erros.produto}>
          <input
            id="produto"
            value={form.produto}
            maxLength={120}
            onChange={(event) => atualizar('produto', event.target.value)}
            placeholder="Ex.: Cesta básica"
          />
        </Campo>

        <div className="form-duplo">
          <Campo id="valor" label="Valor (R$)" erro={erros.valor}>
            <input
              id="valor"
              value={form.valor}
              onChange={(event) => atualizar('valor', event.target.value)}
              placeholder="0,00"
              inputMode="decimal"
            />
          </Campo>
          <Campo id="data" label="Data" erro={erros.data}>
            <input
              id="data"
              type="date"
              value={form.data}
              onChange={(event) => atualizar('data', event.target.value)}
            />
          </Campo>
        </div>

        <Campo id="vencimento" label="Vencimento (opcional)" erro={erros.vencimento} dica="Se ficar em branco, o atraso continua contando 30 dias a partir do cadastro.">
          <input
            id="vencimento"
            type="date"
            value={form.vencimento}
            onChange={(event) => atualizar('vencimento', event.target.value)}
          />
        </Campo>

        <Campo id="observacao" label="Observação (opcional)">
          <textarea
            id="observacao"
            rows="3"
            value={form.observacao}
            maxLength={500}
            onChange={(event) => atualizar('observacao', event.target.value)}
            placeholder="Ex.: combinou de pagar na sexta"
          />
        </Campo>

        <div className="acoes-modal">
          <button type="button" className="botao botao-secundario" onClick={onFechar} disabled={salvando}>
            Cancelar
          </button>
          <button type="submit" className="botao botao-primario" disabled={salvando}>
            {salvando ? 'Salvando...' : divida ? 'Salvar alterações' : 'Cadastrar dívida'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default DividaFormModal
