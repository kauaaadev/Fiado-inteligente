import { useState } from 'react'
import Modal from '../components/ui/Modal.jsx'
import { DIREITOS_LGPD, TEXTO_CONFIRMACAO_EXCLUSAO } from '../utils/lgpd.js'
import {
  apagarRegistrosDaAplicacao,
  exportarDadosUsuario,
  limparCacheLocal,
  registrarPedidoExclusao,
} from '../services/lgpdService.js'

function LgpdPage({ user, preview, previewDados, billing, toast, onSair, onSalvarNome }) {
  const [exportando, setExportando] = useState(false)
  const [modalAberto, setModalAberto] = useState(false)
  const [confirmacao, setConfirmacao] = useState('')
  const [apagando, setApagando] = useState(false)
  const [nomeConta, setNomeConta] = useState(user?.user_metadata?.nome || '')
  const [sobrenomeConta, setSobrenomeConta] = useState(user?.user_metadata?.sobrenome || '')
  const [salvandoNome, setSalvandoNome] = useState(false)

  async function exportar() {
    if (!user) return
    setExportando(true)
    try {
      await exportarDadosUsuario({
        user,
        previewDados: preview ? previewDados : null,
        assinatura: billing?.assinatura,
        faturas: billing?.faturas,
      })
      toast.mostrar('Arquivo JSON com os seus dados foi baixado.', 'sucesso')
    } catch (error) {
      toast.mostrar(error.message || 'Não foi possível exportar os dados.', 'erro')
    } finally {
      setExportando(false)
    }
  }

  async function confirmarExclusao() {
    if (confirmacao !== TEXTO_CONFIRMACAO_EXCLUSAO) return
    setApagando(true)
    try {
      await registrarPedidoExclusao({
        user,
        motivo: 'Titular pediu exclusão pelo portal LGPD',
      })
      if (!preview) {
        await apagarRegistrosDaAplicacao(user.id)
      }
      limparCacheLocal(user.id)
      toast.mostrar('Conta e dados da aplicação foram excluídos.', 'sucesso')
      setModalAberto(false)
      if (onSair) await onSair()
    } catch (error) {
      toast.mostrar(error.message || 'Não foi possível concluir a exclusão.', 'erro')
    } finally {
      setApagando(false)
    }
  }

  return (
    <article className="documento-legal">
      <p className="plano-kicker">Lei nº 13.709/2018</p>
      <h1>Portal LGPD</h1>
      <p>
        Aqui você vê os direitos do titular e, se estiver logado, pode exportar ou pedir a exclusão
        dos dados da sua conta.
      </p>

      <section className="lgpd-direitos">
        {DIREITOS_LGPD.map((direito) => (
          <article key={direito.titulo}>
            <h2>{direito.titulo}</h2>
            <p>{direito.texto}</p>
          </article>
        ))}
      </section>

      {user ? (
        <section className="gestao-assinatura">
          <h2>Controles da sua conta</h2>
          <p>Essas ações valem só para os dados do usuário logado.</p>
          {onSalvarNome ? (
            <form
              className="nome-conta-form"
              onSubmit={async (event) => {
                event.preventDefault()
                setSalvandoNome(true)
                try {
                  await onSalvarNome(nomeConta, sobrenomeConta)
                  toast.mostrar('Nome atualizado.', 'sucesso')
                } catch (error) {
                  toast.mostrar(error.message || 'Não foi possível salvar o nome.', 'erro')
                } finally {
                  setSalvandoNome(false)
                }
              }}
            >
              <label className="campo">
                <span className="campo-label">Nome</span>
                <input
                  value={nomeConta}
                  maxLength={80}
                  autoComplete="given-name"
                  onChange={(event) => setNomeConta(event.target.value)}
                />
              </label>
              <label className="campo">
                <span className="campo-label">Sobrenome</span>
                <input
                  value={sobrenomeConta}
                  maxLength={80}
                  autoComplete="family-name"
                  onChange={(event) => setSobrenomeConta(event.target.value)}
                />
              </label>
              <button type="submit" className="botao botao-secundario" disabled={salvandoNome}>
                {salvandoNome ? 'Salvando...' : 'Salvar nome'}
              </button>
            </form>
          ) : null}
          <div className="acoes-modal">
            <button type="button" className="botao botao-primario" onClick={exportar} disabled={exportando}>
              {exportando ? 'Exportando...' : 'Exportar meus dados (JSON)'}
            </button>
            <button type="button" className="botao botao-perigo" onClick={() => setModalAberto(true)}>
              Excluir meus dados / Solicitar exclusão da conta
            </button>
          </div>
        </section>
      ) : (
        <section className="gestao-assinatura">
          <h2>Entre na conta para usar os controles</h2>
          <p>A exportação e a exclusão só aparecem depois do login, para proteger os dados da loja.</p>
        </section>
      )}

      <Modal
        aberto={modalAberto}
        titulo="Confirmar exclusão dos dados"
        descricao="Essa ação cancela a assinatura no Mercado Pago, apaga os registros da aplicação e a conta de login. Não dá para desfazer."
        onFechar={() => setModalAberto(false)}
        tamanho="sm"
      >
        <p className="confirm-texto">
          Digite <strong>{TEXTO_CONFIRMACAO_EXCLUSAO}</strong> para confirmar.
        </p>
        <label className="campo">
          <span className="campo-label">Confirmação</span>
          <input
            value={confirmacao}
            onChange={(event) => setConfirmacao(event.target.value)}
            placeholder={TEXTO_CONFIRMACAO_EXCLUSAO}
            maxLength={20}
          />
        </label>
        <div className="acoes-modal">
          <button type="button" className="botao botao-secundario" onClick={() => setModalAberto(false)}>
            Cancelar
          </button>
          <button
            type="button"
            className="botao botao-perigo"
            disabled={confirmacao !== TEXTO_CONFIRMACAO_EXCLUSAO || apagando}
            onClick={confirmarExclusao}
          >
            {apagando ? 'Excluindo...' : 'Confirmar exclusão'}
          </button>
        </div>
      </Modal>
    </article>
  )
}

export default LgpdPage
