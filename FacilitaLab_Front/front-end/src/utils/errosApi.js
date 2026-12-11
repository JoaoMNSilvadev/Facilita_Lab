import { ApiError } from '../services/api';

export function tratarErroDeFormulario(err, mapeador) {
  const mensagens = err instanceof ApiError
    ? err.mensagens
    : ['Não foi possível conectar ao servidor. Tente novamente.'];
  const status = err instanceof ApiError ? err.status : 0;
  const falhaDeRedeOuServidor = status === 0 || (status >= 500 && status <= 599);
  if (falhaDeRedeOuServidor) {
    return { errosPorCampo: null, erroGeral: mensagens[0] };
  }
  const errosPorCampo = {};
  const naoMapeados = [];
  mensagens.forEach((msg) => {
    const campo = mapeador(msg);
    if (campo) errosPorCampo[campo] = msg;
    else naoMapeados.push(msg);
  });
  return {
    errosPorCampo: Object.keys(errosPorCampo).length ? errosPorCampo : null,
    erroGeral: naoMapeados.join(' ') || '',
  };
}