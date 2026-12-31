export function estadoSenhaVisivel(visivel) {
  return {
    tipo: visivel ? 'text' : 'password',
    rotulo: visivel ? 'Ocultar senha' : 'Mostrar senha',
    pressionado: Boolean(visivel),
  }
}
