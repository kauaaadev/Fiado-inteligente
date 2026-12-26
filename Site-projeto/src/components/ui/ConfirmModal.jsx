import Modal from './Modal.jsx'

function ConfirmModal({
  aberto,
  titulo,
  mensagem,
  confirmarTexto = 'Confirmar',
  cancelarTexto = 'Cancelar',
  perigo = false,
  carregando = false,
  onConfirmar,
  onFechar,
}) {
  return (
    <Modal aberto={aberto} titulo={titulo} onFechar={onFechar} tamanho="sm">
      <p className="confirm-texto">{mensagem}</p>
      <div className="acoes-modal">
        <button type="button" className="botao botao-secundario" onClick={onFechar} disabled={carregando}>
          {cancelarTexto}
        </button>
        <button
          type="button"
          className={`botao ${perigo ? 'botao-perigo' : 'botao-primario'}`}
          onClick={onConfirmar}
          disabled={carregando}
        >
          {carregando ? 'Aguarde...' : confirmarTexto}
        </button>
      </div>
    </Modal>
  )
}

export default ConfirmModal
