import { chamarFuncao } from './funcoes.js'

export async function iniciarUpgradeLojaPro(ciclo) {
  const dados = await chamarFuncao('mp-upgrade-subscription', {
    acao: 'iniciar',
    ciclo: ciclo === 'anual' ? 'anual' : 'mensal',
  })
  if (!dados?.checkoutUrl) {
    throw new Error('O Mercado Pago não devolveu o endereço do checkout do Loja Pro.')
  }
  return dados
}

export async function cancelarUpgradeLojaPro() {
  return chamarFuncao('mp-upgrade-subscription', { acao: 'cancelar' })
}
