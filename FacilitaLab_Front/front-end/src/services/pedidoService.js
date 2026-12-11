import { api, ApiError } from './api'
import { obterSessao } from './sessao'

const BASE_URL = import.meta.env.VITE_API_URL ?? ''

export async function criarPedido(dados, arquivoStl) {
  const formData = new FormData()
  formData.append('dados', new Blob([JSON.stringify(dados)], { type: 'application/json' }))
  formData.append('arquivo', arquivoStl)
  return api('/pedidos', { metodo: 'POST', body: formData, multipart: true })
}

export async function listarPedidos() {
  return api('/pedidos')
}

export async function obterPedido(id) {
  return api(`/pedidos/id/${id}`)
}

export async function listarPedidosPorDentista(dentistaId) {
  return api(`/pedidos/dentista/${dentistaId}`)
}

export async function listarPedidosPorCadista(cadistaId) {
  return api(`/pedidos/cadista/${cadistaId}`)
}

export async function listarPedidosPorEstado(estado) {
  return api('/pedidos/estado', { params: { estado } })
}

export async function listarPedidosPorPrioridade(prioridade) {
  return api('/pedidos/prioridade', { params: { prioridade } })
}

export async function atualizarPedido(id, dados) {
  return api(`/pedidos/${id}`, { metodo: 'PUT', body: dados })
}

export async function alterarEstadoPedido(id, novoEstado, cadistaId) {
  return api(`/pedidos/${id}/estado`, {
    metodo: 'PUT',
    params: cadistaId ? { novoEstado, cadistaId } : { novoEstado },
  })
}

export async function devolverPedido(id, motivo) {
  return api(`/pedidos/${id}/devolver`, { metodo: 'PUT', body: { motivo } })
}

export async function rejeitarDesign(id, observacao) {
  return api(`/pedidos/${id}/rejeitar-design`, { metodo: 'PUT', body: { observacao } })
}

export async function excluirPedido(id) {
  return api(`/pedidos/${id}`, { metodo: 'DELETE' })
}

export async function enviarArquivoPedido(id, arquivoStl) {
  const formData = new FormData()
  formData.append('arquivo', arquivoStl)
  return api(`/pedidos/${id}/arquivos`, { metodo: 'POST', body: formData, multipart: true })
}

export async function listarArquivosPedido(id) {
  return api(`/pedidos/${id}/arquivos`)
}

export async function baixarArquivoPedido(pedidoId, arquivoId) {
  const sessao = obterSessao()
  const headers = {}
  if (sessao?.token) headers.Authorization = `Bearer ${sessao.token}`
  let resposta
  try {
    resposta = await fetch(`${BASE_URL}/pedidos/${pedidoId}/arquivos/${arquivoId}/download`, { headers })
  } catch {
    throw new ApiError(0, ['Não foi possível conectar ao servidor. Verifique sua conexão.'])
  }
  if (!resposta.ok) {
    let msg = 'Erro ao baixar arquivo.'
    try {
      const dados = await resposta.json()
      if (Array.isArray(dados?.errors) && dados.errors.length) msg = dados.errors[0]
    } catch (e) {
      void e
    }
    throw new ApiError(resposta.status, [msg])
  }
  return resposta.blob()
}

export async function listarComentariosPedido(id) {
  return api(`/pedidos/${id}/comentarios`)
}

export async function comentarPedido(id, texto) {
  return api(`/pedidos/${id}/comentarios`, { metodo: 'POST', body: { texto } })
}

export async function buscarHistoricoPedido(id) {
  return api(`/pedidos/${id}/historico`)
}

export async function buscarLinhaDoTempo(id) {
  return api(`/pedidos/${id}/linha-do-tempo`)
}

export async function listarNotificacoes(apenasNaoLidas = true) {
  return api('/notificacoes', { params: { apenasNaoLidas } })
}

export async function marcarNotificacaoComoLida(id) {
  return api(`/notificacoes/${id}/lida`, { metodo: 'PUT' })
}