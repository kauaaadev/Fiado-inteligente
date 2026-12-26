import { apenasDigitos, parseValorMonetario } from './format.js'

export function validarEmail(email) {
  const valor = String(email || '').trim()
  if (!valor) return 'Informe o e-mail.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)) return 'Digite um e-mail válido.'
  return ''
}

export function validarSenha(senha) {
  const valor = String(senha || '')
  if (!valor) return 'Informe a senha.'
  if (valor.length < 6) return 'A senha precisa ter pelo menos 6 caracteres.'
  return ''
}

export function validarTelefoneOpcional(telefone) {
  const digitos = apenasDigitos(telefone)
  if (!digitos) return ''
  if (digitos.length < 10 || digitos.length > 13) {
    return 'Informe um WhatsApp com DDD, por exemplo (11) 98888-7777.'
  }
  return ''
}

export function validarDivida(form) {
  const erros = {}
  const nome = String(form.nome || '').trim()
  const produto = String(form.produto || '').trim()
  const valor = parseValorMonetario(form.valor)

  if (!nome) erros.nome = 'Informe o nome do cliente.'
  else if (nome.length < 2) erros.nome = 'O nome precisa ter pelo menos 2 letras.'

  if (!produto) erros.produto = 'Informe o produto ou a descrição.'

  if (!Number.isFinite(valor) || valor <= 0) {
    erros.valor = 'Informe um valor maior que zero.'
  }

  if (!form.data) erros.data = 'Informe a data da compra.'

  const telefoneErro = validarTelefoneOpcional(form.telefone)
  if (telefoneErro) erros.telefone = telefoneErro

  return erros
}

export function validarCliente(form) {
  const erros = {}
  const nome = String(form.nome || '').trim()

  if (!nome) erros.nome = 'Informe o nome do cliente.'
  else if (nome.length < 2) erros.nome = 'O nome precisa ter pelo menos 2 letras.'

  const telefoneErro = validarTelefoneOpcional(form.telefone)
  if (telefoneErro) erros.telefone = telefoneErro

  return erros
}

export function validarAbatimento(valorInformado, saldoRestante) {
  const valor = parseValorMonetario(valorInformado)
  if (!Number.isFinite(valor) || valor <= 0) {
    return 'Informe um valor maior que zero.'
  }
  if (valor - saldoRestante > 0.009) {
    return 'O valor não pode ser maior que o saldo em aberto.'
  }
  return ''
}

export function temErros(erros) {
  return Object.keys(erros || {}).length > 0
}
