import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { Bell, Check, Loader2, Menu } from 'lucide-react'
import { Sidebar } from './Sidebar'
import { usePolling } from '../hooks/usePolling'
import { listarNotificacoes, marcarNotificacaoComoLida } from '../services/pedidoService'
import { ApiError } from '../services/api'
import { useToast } from './Toast'
import { formatarDataHora } from '../utils/formatadores'

function extrairListaNotificacoes(resposta) {
  if (Array.isArray(resposta)) return resposta
  if (Array.isArray(resposta?.content)) return resposta.content
  if (Array.isArray(resposta?.notificacoes)) return resposta.notificacoes
  return []
}

function obterTextoNotificacao(item) {
  return item?.mensagem || item?.descricao || item?.titulo || 'Nova notificação'
}

function obterLinkPedido(item) {
  const pedidoId = item?.pedidoId ?? item?.idPedido ?? null
  return pedidoId ? `/app/pedidos/${pedidoId}` : null
}

export function Layout() {
  const [menuAberto, setMenuAberto] = useState(false)
  const [painelAberto, setPainelAberto] = useState(false)
  const [notificacoes, setNotificacoes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [marcandoId, setMarcandoId] = useState(null)

  const toast = useToast()
  const painelRef = useRef(null)

  const buscarNotificacoes = useCallback(async () => {
    try {
      const dados = await listarNotificacoes(true)
      setNotificacoes(extrairListaNotificacoes(dados))
      setErro('')
    } catch (e) {
      if (e instanceof ApiError) {
        setErro(e.mensagens[0] ?? 'Erro ao carregar notificações.')
      } else {
        setErro('Não foi possível conectar ao servidor.')
      }
    } finally {
      setCarregando(false)
    }
  }, [])

  const { atualizando, atualizarAgora } = usePolling(buscarNotificacoes, 30000)

  useEffect(() => {
    if (!painelAberto) return
    function aoClicarFora(evento) {
      if (painelRef.current && !painelRef.current.contains(evento.target)) {
        setPainelAberto(false)
      }
    }
    document.addEventListener('mousedown', aoClicarFora)
    return () => document.removeEventListener('mousedown', aoClicarFora)
  }, [painelAberto])

  async function handleMarcarComoLida(id) {
    if (id == null || marcandoId != null) return
    setMarcandoId(id)
    try {
      await marcarNotificacaoComoLida(id)
      setNotificacoes((atual) => atual.filter((item) => item.id !== id))
      toast.sucesso('Notificação marcada como lida.')
    } catch (e) {
      const msg = e instanceof ApiError
        ? (e.mensagens[0] ?? 'Não foi possível marcar a notificação como lida.')
        : 'Não foi possível conectar ao servidor.'
      toast.erro(msg)
    } finally {
      setMarcandoId(null)
    }
  }

  const naoLidasCount = notificacoes.length

  return (
    <div className="min-h-screen bg-canvas">
      <Sidebar aberto={menuAberto} onFechar={() => setMenuAberto(false)} />
      <div className="md:pl-60">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-card px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuAberto(true)}
              aria-label="Abrir menu"
              className="rounded-lg p-2 text-muted transition-colors hover:bg-accent-soft hover:text-accent md:hidden"
            >
              <Menu size={20} />
            </button>
            <span className="text-sm font-semibold text-ink md:hidden">Facilita Lab</span>
          </div>

          <div className="relative" ref={painelRef}>
            <button
              type="button"
              onClick={() => {
                setPainelAberto((aberto) => !aberto)
                atualizarAgora()
              }}
              aria-label="Notificações"
              className="relative inline-flex items-center justify-center rounded-lg border border-line bg-canvas p-2 text-ink transition-colors hover:bg-accent-soft hover:text-accent"
            >
              <Bell size={18} />
              {naoLidasCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-semibold text-white">
                  {naoLidasCount > 99 ? '99+' : naoLidasCount}
                </span>
              )}
            </button>

            {painelAberto && (
              <div className="fixed inset-x-4 top-16 z-40 rounded-xl border border-line bg-card shadow-card sm:absolute sm:inset-x-auto sm:right-0 sm:top-11 sm:w-96">
                <div className="flex items-center justify-between border-b border-line px-4 py-3">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-ink">Notificações</h2>
                    {atualizando && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted" />}
                  </div>
                  <button
                    type="button"
                    onClick={atualizarAgora}
                    className="text-xs font-medium text-accent hover:underline"
                  >
                    Atualizar
                  </button>
                </div>

                <div className="max-h-96 overflow-y-auto divide-y divide-line">
                  {carregando ? (
                    <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Carregando notificações…</span>
                    </div>
                  ) : erro ? (
                    <div className="space-y-2 p-4 text-center">
                      <p className="text-sm text-danger">{erro}</p>
                      <button
                        type="button"
                        onClick={atualizarAgora}
                        className="text-xs font-medium text-accent hover:underline"
                      >
                        Tentar novamente
                      </button>
                    </div>
                  ) : notificacoes.length === 0 ? (
                    <div className="py-8 px-4 text-center text-sm text-muted">
                      Nenhuma notificação não lida.
                    </div>
                  ) : (
                    notificacoes.map((item, idx) => {
                      const destino = obterLinkPedido(item)
                      const dataTexto = item?.dataCriacao || item?.criadoEm || item?.data || null
                      return (
                        <div key={item?.id ?? idx} className="flex items-start justify-between gap-3 p-3.5 hover:bg-canvas/70">
                          <div className="min-w-0 flex-1">
                            {destino ? (
                              <Link
                                to={destino}
                                onClick={() => setPainelAberto(false)}
                                className="text-sm font-medium text-ink hover:text-accent break-words"
                              >
                                {obterTextoNotificacao(item)}
                              </Link>
                            ) : (
                              <p className="text-sm font-medium text-ink break-words">
                                {obterTextoNotificacao(item)}
                              </p>
                            )}
                            {dataTexto && (
                              <p className="mt-1 text-xs text-muted">
                                {formatarDataHora(dataTexto)}
                              </p>
                            )}
                          </div>

                          {item?.id != null && (
                            <button
                              type="button"
                              onClick={() => handleMarcarComoLida(item.id)}
                              disabled={marcandoId === item.id}
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-line bg-card px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-accent-soft hover:text-accent disabled:opacity-60"
                              title="Marcar como lida"
                            >
                              {marcandoId === item.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Check className="h-3.5 w-3.5" />
                              )}
                              <span>Marcar lida</span>
                            </button>
                          )}
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}