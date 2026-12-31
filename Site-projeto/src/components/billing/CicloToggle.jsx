function CicloToggle({ ciclo, onChange }) {
  return (
    <div className="ciclo-toggle" role="group" aria-label="Ciclo de cobrança">
      <button
        type="button"
        className={ciclo === 'mensal' ? 'ativo' : ''}
        onClick={() => onChange('mensal')}
      >
        Mensal
      </button>
      <button
        type="button"
        className={ciclo === 'anual' ? 'ativo' : ''}
        onClick={() => onChange('anual')}
      >
        Anual
        <span>Economize até 17%</span>
      </button>
    </div>
  )
}

export default CicloToggle
