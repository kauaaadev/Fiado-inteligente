import { useCallback, useEffect, useMemo, useState } from 'react'
import { detectarCapacidades } from '../services/schema.js'
import {
  atualizarDivida,
  atualizarTelefoneDividas,
  criarDivida,
  excluirDivida,
  listarDividas,
  quitarDivida,
  reabrirDivida,
  registrarPagamento,
} from '../services/dividas.js'
import { listarPagamentos } from '../services/pagamentos.js'
import {
  atualizarCliente,
  criarCliente,
  excluirCliente,
  garantirCliente,
  listarClientes,
  montarClientesDerivados,
} from '../services/clientes.js'
import { parseValorMonetario } from '../utils/format.js'
import { STATUS } from '../utils/dividas.js'

const capacidadesIniciais = {
  colunasCompletas: false,
  tabelaClientes: false,
  colunaVencimento: false,
  tabelaPagamentos: false,
}

export function useFiado(user, previewDados) {
  const [dividas, setDividas] = useState(previewDados?.dividas || [])
  const [pagamentos, setPagamentos] = useState(previewDados?.pagamentos || [])
  const [clientesSalvos, setClientesSalvos] = useState(previewDados?.clientes || [])
  const [capacidades, setCapacidades] = useState(
    previewDados
      ? { colunasCompletas: true, tabelaClientes: true, colunaVencimento: true, tabelaPagamentos: true }
      : capacidadesIniciais,
  )
  const [carregando, setCarregando] = useState(!previewDados)
  const [erroCarga, setErroCarga] = useState('')

  const clientes = useMemo(
    () => montarClientesDerivados(dividas, clientesSalvos),
    [dividas, clientesSalvos],
  )

  const recarregar = useCallback(async () => {
    if (previewDados) {
      setDividas(previewDados.dividas)
      setPagamentos(previewDados.pagamentos || [])
      setClientesSalvos(previewDados.clientes)
      setCapacidades({ colunasCompletas: true, tabelaClientes: true, colunaVencimento: true, tabelaPagamentos: true })
      setCarregando(false)
      return
    }

    if (!user) {
      setDividas([])
      setPagamentos([])
      setClientesSalvos([])
      setCarregando(false)
      return
    }

    setCarregando(true)
    setErroCarga('')

    try {
      const caps = await detectarCapacidades()
      setCapacidades(caps)

      const listaDividas = await listarDividas(user.id)
      setDividas(listaDividas)

      if (caps.tabelaPagamentos) {
        setPagamentos(await listarPagamentos(user.id))
      } else {
        setPagamentos([])
      }

      if (caps.tabelaClientes) {
        const listaClientes = await listarClientes(user.id)
        setClientesSalvos(listaClientes)
      } else {
        setClientesSalvos([])
      }
    } catch (error) {
      setErroCarga(error.message || 'Não foi possível carregar os dados.')
    } finally {
      setCarregando(false)
    }
  }, [previewDados, user])

  useEffect(() => {
    recarregar()
  }, [recarregar])

  async function salvarDivida(form, dividaAtual) {
    const valor = parseValorMonetario(form.valor)
    let clienteId = form.cliente_id || null

    if (!previewDados && capacidades.tabelaClientes) {
      const cliente = await garantirCliente(
        {
          nome: form.nome,
          telefone: form.telefone,
          observacao: '',
          clienteId: form.cliente_id,
        },
        user.id,
        clientesSalvos,
      )
      clienteId = cliente.id
      setClientesSalvos((atuais) => {
        const semAtual = atuais.filter((item) => item.id !== cliente.id)
        return [...semAtual, cliente]
      })
    }

    const payload = {
      ...form,
      nome: form.nome.trim(),
      produto: form.produto.trim(),
      valor,
      cliente_id: clienteId,
    }

    if (previewDados) {
      if (dividaAtual) {
        setDividas((atuais) =>
          atuais.map((item) =>
            item.id === dividaAtual.id
              ? { ...item, ...payload, valor_pago: Math.min(item.valor_pago || 0, valor) }
              : item,
          ),
        )
      } else {
        setDividas((atuais) => [
          {
            id: Date.now(),
            user_id: user.id,
            status: STATUS.ABERTO,
            valor_pago: 0,
            pago_em: null,
            created_at: new Date().toISOString(),
            ...payload,
          },
          ...atuais,
        ])
      }
      return
    }

    if (dividaAtual) {
      await atualizarDivida(dividaAtual.id, payload, user.id, capacidades)
    } else {
      await criarDivida(payload, user.id, capacidades)
    }
    await recarregar()
  }

  async function abaterValor(divida, valorAbatido) {
    const novoPago = (Number(divida.valor_pago) || 0) + Number(valorAbatido)

    if (previewDados) {
      const agora = new Date().toISOString()
      setDividas((atuais) =>
        atuais.map((item) => {
          if (item.id !== divida.id) return item
          const quitada = novoPago >= Number(item.valor)
          return {
            ...item,
            valor_pago: Math.min(Number(item.valor), novoPago),
            status: quitada ? STATUS.PAGO : STATUS.PARCIAL,
            pago_em: quitada ? agora : null,
          }
        }),
      )
      setPagamentos((atuais) => [
        {
          id: Date.now(),
          user_id: user.id,
          divida_id: divida.id,
          valor: Number(valorAbatido) || 0,
          pago_em: agora,
          created_at: agora,
        },
        ...atuais,
      ])
      return
    }

    await registrarPagamento(divida, novoPago, user.id, capacidades)
    await recarregar()
  }

  async function marcarComoPaga(divida) {
    if (previewDados) {
      const agora = new Date().toISOString()
      const restante = Math.max(0, Number(divida.valor) - (Number(divida.valor_pago) || 0))
      setDividas((atuais) =>
        atuais.map((item) =>
          item.id === divida.id
            ? {
                ...item,
                status: STATUS.PAGO,
                valor_pago: item.valor,
                pago_em: agora,
              }
            : item,
        ),
      )
      if (restante > 0) {
        setPagamentos((atuais) => [
          {
            id: Date.now(),
            user_id: user.id,
            divida_id: divida.id,
            valor: restante,
            pago_em: agora,
            created_at: agora,
          },
          ...atuais,
        ])
      }
      return
    }

    await quitarDivida(divida, user.id, capacidades)
    await recarregar()
  }

  async function reabrir(divida) {
    if (previewDados) {
      setDividas((atuais) =>
        atuais.map((item) =>
          item.id === divida.id
            ? { ...item, status: STATUS.ABERTO, valor_pago: 0, pago_em: null }
            : item,
        ),
      )
      setPagamentos((atuais) => atuais.filter((item) => String(item.divida_id) !== String(divida.id)))
      return
    }

    await reabrirDivida(divida, user.id, capacidades)
    await recarregar()
  }

  async function removerCliente(cliente) {
    if (previewDados) {
      const ids = new Set((cliente.dividas || []).map((divida) => divida.id))
      setDividas((atuais) => atuais.filter((divida) => !ids.has(divida.id)))
      setClientesSalvos((atuais) =>
        atuais.filter(
          (item) =>
            String(item.id) !== String(cliente.id) &&
            String(item.nome || '').trim().toLowerCase() !== String(cliente.nome || '').trim().toLowerCase(),
        ),
      )
      return
    }

    await excluirCliente(cliente, user.id)
    await recarregar()
  }

  async function removerDivida(divida) {
    if (previewDados) {
      setDividas((atuais) => atuais.filter((item) => item.id !== divida.id))
      setPagamentos((atuais) => atuais.filter((item) => String(item.divida_id) !== String(divida.id)))
      return
    }

    await excluirDivida(divida.id, user.id)
    await recarregar()
  }

  async function salvarCliente(form, clienteAtual) {
    if (previewDados) {
      if (clienteAtual && String(clienteAtual.id).startsWith('tmp-') === false && clienteAtual.origem !== 'divida') {
        setClientesSalvos((atuais) =>
          atuais.map((item) => (item.id === clienteAtual.id ? { ...item, ...form } : item)),
        )
      } else {
        setClientesSalvos((atuais) => [
          ...atuais,
          { id: Date.now(), user_id: user.id, created_at: new Date().toISOString(), ...form },
        ])
      }
      setDividas((atuais) =>
        atuais.map((item) =>
          item.nome === (clienteAtual?.nome || form.nome)
            ? { ...item, nome: form.nome, telefone: form.telefone }
            : item,
        ),
      )
      return
    }

    if (!capacidades.tabelaClientes) {
      const erro = new Error('MIGRACAO_PENDENTE')
      erro.code = 'MIGRACAO_PENDENTE'
      throw erro
    }

    if (clienteAtual?.origem === 'cadastro' || (clienteAtual?.id && !String(clienteAtual.id).startsWith('tmp-'))) {
      await atualizarCliente(clienteAtual.id, form, user.id)
    } else {
      await criarCliente(form, user.id)
    }

    if (form.telefone) {
      await atualizarTelefoneDividas(form.nome, form.telefone, user.id, capacidades)
    }

    await recarregar()
  }

  async function salvarTelefoneRapido(alvo, telefone) {
    if (previewDados) {
      setDividas((atuais) =>
        atuais.map((item) =>
          item.nome === alvo.nome || item.id === alvo.id ? { ...item, telefone } : item,
        ),
      )
      setClientesSalvos((atuais) =>
        atuais.map((item) => (item.nome === alvo.nome ? { ...item, telefone } : item)),
      )
      return
    }

    if (capacidades.tabelaClientes) {
      await garantirCliente(
        {
          nome: alvo.nome,
          telefone,
          observacao: alvo.observacao || '',
          clienteId: alvo.cliente_id || (alvo.origem === 'cadastro' ? alvo.id : null),
        },
        user.id,
        clientesSalvos,
      )
    }

    if (alvo.produto) {
      await atualizarDivida(
        alvo.id,
        { ...alvo, telefone },
        user.id,
        capacidades,
      )
    } else {
      await atualizarTelefoneDividas(alvo.nome, telefone, user.id, capacidades)
    }

    await recarregar()
  }

  return {
    dividas,
    pagamentos,
    clientes,
    clientesSalvos,
    capacidades,
    carregando,
    erroCarga,
    recarregar,
    salvarDivida,
    abaterValor,
    marcarComoPaga,
    reabrir,
    removerDivida,
    removerCliente,
    salvarCliente,
    salvarTelefoneRapido,
  }
}
