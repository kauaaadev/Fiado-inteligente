import { useCallback, useEffect, useState } from 'react'
import {
  carregarAssinatura,
  carregarFaturas,
  detectarCobranca,
  garantirAssinatura,
  iniciarCheckout,
} from '../services/billingService.js'
import { assinaturaPadrao } from '../utils/planos.js'

export function useBilling(user, preview, previewCobranca) {
  const [assinatura, setAssinatura] = useState(previewCobranca?.assinatura || assinaturaPadrao())
  const [faturas, setFaturas] = useState(previewCobranca?.faturas || [])
  const [capacidades, setCapacidades] = useState({
    tabelaAssinaturas: Boolean(preview),
    tabelaFaturas: Boolean(preview),
  })
  const [carregando, setCarregando] = useState(!preview)
  const [erro, setErro] = useState('')

  const recarregar = useCallback(async () => {
    if (preview) {
      setAssinatura(previewCobranca?.assinatura || assinaturaPadrao())
      setFaturas(previewCobranca?.faturas || [])
      setCapacidades({ tabelaAssinaturas: true, tabelaFaturas: true })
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
      if (caps.tabelaAssinaturas) {
        const atual = await garantirAssinatura(user.id, caps)
        setAssinatura(atual)
      } else {
        setAssinatura(await carregarAssinatura(user.id, caps))
      }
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
      userId: user.id,
      planoId,
      ciclo,
      capacidades,
    })
  }

  return {
    assinatura,
    faturas,
    capacidades,
    carregando,
    erro,
    recarregar,
    pedirCheckout,
  }
}
