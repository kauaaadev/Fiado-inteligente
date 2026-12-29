import { useEffect, useState } from 'react'
import Modal from '../ui/Modal.jsx'
import Campo from '../ui/Campo.jsx'
import { limparNome, validarNome, validarSobrenome } from '../../utils/saudacao.js'

function NomeModal({ aberto, user, obrigatorio = false, salvando = false, onSalvar, onFechar }) {
  const [nome, setNome] = useState('')
  const [sobrenome, setSobrenome] = useState('')
  const [erros, setErros] = useState({})

  useEffect(() => {
    if (!aberto) return
    setNome(user?.user_metadata?.nome || '')
    setSobrenome(user?.user_metadata?.sobrenome || '')
    setErros({})
  }, [aberto, user])

  return (
    <Modal
      aberto={aberto}
      titulo={obrigatorio ? 'Como podemos te chamar?' : 'Editar nome'}
      descricao="Nome e sobrenome aparecem na saudação do topo."
      onFechar={onFechar}
      tamanho="sm"
    >
      <form
        onSubmit={async (event) => {
          event.preventDefault()
          const proximos = {
            nome: validarNome(nome),
            sobrenome: validarSobrenome(sobrenome),
          }
          setErros(proximos)
          if (proximos.nome || proximos.sobrenome) return
          await onSalvar(limparNome(nome), limparNome(sobrenome))
        }}
      >
        <Campo id="nome-conta" label="Nome" erro={erros.nome}>
          <input
            id="nome-conta"
            type="text"
            autoComplete="given-name"
            maxLength={80}
            value={nome}
            onChange={(event) => setNome(event.target.value)}
          />
        </Campo>
        <Campo id="sobrenome-conta" label="Sobrenome" erro={erros.sobrenome}>
          <input
            id="sobrenome-conta"
            type="text"
            autoComplete="family-name"
            maxLength={80}
            value={sobrenome}
            onChange={(event) => setSobrenome(event.target.value)}
          />
        </Campo>
        <div className="acoes-modal">
          {obrigatorio ? null : (
            <button type="button" className="botao botao-secundario" onClick={onFechar} disabled={salvando}>
              Cancelar
            </button>
          )}
          <button type="submit" className="botao botao-primario" disabled={salvando}>
            {salvando ? 'Salvando...' : 'Salvar nome'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default NomeModal
