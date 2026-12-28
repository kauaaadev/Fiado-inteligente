import { DADOS_EMPRESA } from '../config/dadosEmpresa.js'

export const VERSAO_CONSENTIMENTO = '2026-12-27'
export const DATA_DOCUMENTOS = '27/12/2026'
export const CONTATO_PRIVACIDADE = DADOS_EMPRESA.emailPrivacidade
export const CONTATO_REEMBOLSO = DADOS_EMPRESA.emailReembolso
export const RAZAO_SOCIAL = DADOS_EMPRESA.razaoSocial
export const DOCUMENTO_EMPRESA = DADOS_EMPRESA.documento
export const ENDERECO_EMPRESA = DADOS_EMPRESA.endereco
export const TEXTO_CONFIRMACAO_EXCLUSAO = 'EXCLUIR'

export const DIREITOS_LGPD = [
  {
    titulo: 'Confirmação e acesso',
    texto: 'Você pode confirmar se tratamos seus dados e acessar o que está guardado na sua conta.',
  },
  {
    titulo: 'Correção',
    texto: 'Você pode corrigir dados incompletos, inexatos ou desatualizados no cadastro da loja.',
  },
  {
    titulo: 'Portabilidade',
    texto: 'Você pode exportar seus dados em JSON para levar a outro serviço.',
  },
  {
    titulo: 'Eliminação',
    texto: 'Você pode pedir a exclusão dos dados da conta e dos registros da aplicação.',
  },
  {
    titulo: 'Revogação do consentimento',
    texto: 'Você pode revogar o consentimento dado no cadastro, ciente de que o uso da conta pode ficar inviável.',
  },
]
