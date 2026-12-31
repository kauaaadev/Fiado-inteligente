import { apenasDigitos, parseValorMonetario } from './format.js'

export function validarEmail(email) {
  const valor = String(email || '').trim()
  if (!valor) return 'Informe o e-mail.'
  if (valor.length > 120) return 'O e-mail está longo demais.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)) return 'Digite um e-mail válido.'
  return ''
}

export function validarSenha(senha) {
  const valor = String(senha || '')
  if (!valor) return 'Informe a senha.'
  if (valor.length < 6) return 'A senha precisa ter pelo menos 6 caracteres.'
  if (valor.length > 72) return 'A senha está longa demais.'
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
  else if (nome.length > 80) erros.nome = 'O nome pode ter no máximo 80 caracteres.'

  if (!produto) erros.produto = 'Informe o produto ou a descrição.'
  else if (produto.length > 120) erros.produto = 'A descrição pode ter no máximo 120 caracteres.'

  if (String(form.observacao || '').length > 500) {
    erros.observacao = 'A observação pode ter no máximo 500 caracteres.'
  }

  if (!Number.isFinite(valor) || valor <= 0) {
    erros.valor = 'Informe um valor maior que zero.'
  }

  if (!form.data) erros.data = 'Informe a data da compra.'

  if (form.vencimento && form.data && String(form.vencimento) < String(form.data)) {
    erros.vencimento = 'O vencimento não pode ser antes da data da compra.'
  }

  const telefoneErro = validarTelefoneOpcional(form.telefone)
  if (telefoneErro) erros.telefone = telefoneErro

  return erros
}

export function validarCliente(form) {
  const erros = {}
  const nome = String(form.nome || '').trim()

  if (!nome) erros.nome = 'Informe o nome do cliente.'
  else if (nome.length < 2) erros.nome = 'O nome precisa ter pelo menos 2 letras.'
  else if (nome.length > 80) erros.nome = 'O nome pode ter no máximo 80 caracteres.'

  if (String(form.observacao || '').length > 500) {
    erros.observacao = 'A observação pode ter no máximo 500 caracteres.'
  }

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
  return Object.values(erros || {}).some((mensagem) => Boolean(String(mensagem || '').trim()))
}
