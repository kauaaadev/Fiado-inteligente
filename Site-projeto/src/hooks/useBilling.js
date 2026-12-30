import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ativarTrialVip,
  atualizarNomeLoja,
  cancelarRenovacao,
  voltarAoGratis,
  carregarFaturas,
  configurarMetodoPagamento,
  detectarCobranca,
  garantirAssinatura,
  iniciarCheckout,
} from '../services/billingService.js'
import { assinaturaPadrao, beneficiosDaAssinatura, planoDaAssinatura } from '../utils/planos.js'

export function useBilling(user, preview, previewCobranca) {
  const [assinatura, setAssinatura] = useState(previewCobranca?.assinatura || assinaturaPadrao())
  const [faturas, setFaturas] = useState(previewCobranca?.faturas || [])
  const [capacidades, setCapacidades] = useState({
    tabelaAssinaturas: Boolean(preview),
    tabelaFaturas: Boolean(preview),
    camposVip: Boolean(preview),
  })
  const [carregando, setCarregando] = useState(!preview)
  const [erro, setErro] = useState('')

  const recarregar = useCallback(async () => {
    if (preview) {
      const salvo = sessionStorage.getItem('fiado-preview-assinatura')
      setAssinatura(salvo ? JSON.parse(salvo) : (previewCobranca?.assinatura || assinaturaPadrao()))
      setFaturas(previewCobranca?.faturas || [])
      setCapacidades({ tabelaAssinaturas: true, tabelaFaturas: true, camposVip: true })
      setCarregando(false)
      return
    }

    if (!user) {
      setCarregando(false)
      return
    }

    setCarregando(true)
    setErro('')
    try {
      const caps = await detectarCobranca()
      setCapacidades(caps)
      const atual = await garantirAssinatura(user.id, caps)
      setAssinatura(atual)
      setFaturas(await carregarFaturas(user.id, caps))
    } catch (error) {
      setErro(error.message || 'Não foi possível carregar a assinatura.')
      setAssinatura(assinaturaPadrao())
      setFaturas([])
    } finally {
      setCarregando(false)
    }
  }, [preview, previewCobranca, user])

  useEffect(() => {
    recarregar()
  }, [recarregar])

  const beneficios = useMemo(() => beneficiosDaAssinatura(assinatura), [assinatura])
  const plano = useMemo(() => planoDaAssinatura(assinatura), [assinatura])

  async function aplicarPreview(proxima) {
    const salva = { ...proxima, origem: 'preview-local' }
    sessionStorage.setItem('fiado-preview-assinatura', JSON.stringify(salva))
    setAssinatura(salva)
    return salva
  }

  async function salvarMetodo(metodo) {
    if (preview) {
      return aplicarPreview({
        ...assinatura,
        payment_method_type: metodo.tipo,
        payment_method_label: metodo.label,
        payment_method_configured: true,
      })
    }
    const salva = await configurarMetodoPagamento(user.id, metodo, capacidades)
    setAssinatura(salva)
    return salva
  }

  async function ativarTrial({ planoId, ciclo, metodo, storeName }) {
    if (preview) {
      const inicio = new Date()
      const fim = new Date()
      fim.setDate(fim.getDate() + 30)
      return aplicarPreview({
        ...assinatura,
        plano: planoId,
        plan: planoId,
        ciclo,
        status: 'trial',
        trial_started_at: inicio.toISOString(),
        trial_ends_at: fim.toISOString(),
        next_billing_date: fim.toISOString(),
        renovacao_em: fim.toISOString(),
        payment_method_type: metodo.tipo,
        payment_method_label: metodo.label,
        payment_method_configured: true,
        auto_renew: true,
        store_name: storeName || assinatura.store_name || '',
      })
    }

    const salva = await ativarTrialVip({
      userId: user.id,
      planoId,
      ciclo,
      metodo,
      storeName,
      capacidades,
    })
    setAssinatura(salva)
    return salva
  }

  async function cancelarAutoRenew() {
    if (preview) return aplicarPreview({ ...assinatura, auto_renew: false })
    const resultado = await cancelarRenovacao()
    await recarregar()
    return resultado
  }

  async function abandonarCheckout() {
    if (preview) {
      return aplicarPreview({
        ...assinaturaPadrao(),
        store_name: assinatura.store_name || '',
        trial_used_at: assinatura.trial_used_at || null,
      })
    }
    const resultado = await voltarAoGratis()
    await recarregar()
    return resultado
  }

  async function salvarNomeLoja(storeName) {
    if (preview) return aplicarPreview({ ...assinatura, store_name: storeName })
    const salva = await atualizarNomeLoja(user.id, storeName)
    setAssinatura(salva)
    return salva
  }

  async function salvarUpgradePreview(dados) {
    if (!preview) return assinatura
    if (!dados) {
      return aplicarPreview({
        ...assinatura,
        upgrade_preapproval_id: null,
        upgrade_checkout_url: null,
        upgrade_ciclo: null,
      })
    }
    return aplicarPreview({ ...assinatura, ...dados })
  }

  async function pedirCheckout(planoId, ciclo) {
    if (preview) {
      return {
        provedoresPreparados: ['mercado_pago', 'stripe', 'asaas'],
        planoId,
        ciclo,
        checkoutUrl: null,
        coletaCartaoNoFrontend: false,
      }
    }

    return iniciarCheckout({
      planoId,
      ciclo,
    })
  }

  return {
    assinatura,
    faturas,
    capacidades,
    carregando,
    erro,
    beneficios,
    plano,
    recarregar,
    pedirCheckout,
    salvarMetodo,
    ativarTrial,
    cancelarAutoRenew,
    abandonarCheckout,
    salvarNomeLoja,
    salvarUpgradePreview,
  }
}
