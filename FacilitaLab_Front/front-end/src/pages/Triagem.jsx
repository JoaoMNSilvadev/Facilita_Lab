import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, Loader2, AlertCircle, CheckCircle2, Undo2, Eye } from 'lucide-react';
import { listarPedidosPorEstado, alterarEstadoPedido, devolverPedido } from '../services/pedidoService';
import { ApiError } from '../services/api';
import { formatarData } from '../utils/formatadores';
import { Card } from '../components/Card';
import { PrioridadeBadge } from '../components/PrioridadeBadge';
import { IndicadorPrazo } from '../components/IndicadorPrazo';
import { AprovarTriagemDialog } from '../components/AprovarTriagemDialog';
import { MotivoDialog } from '../components/MotivoDialog';
import { useToast } from '../components/Toast';

function ordenarFila(lista) {
  return [...lista].sort((a, b) => {
    if (a.prioridade === 'URGENTE' && b.prioridade !== 'URGENTE') return -1;
    if (a.prioridade !== 'URGENTE' && b.prioridade === 'URGENTE') return 1;
    return new Date(a.prazoEntrega + 'T00:00:00') - new Date(b.prazoEntrega + 'T00:00:00');
  });
}

export function Triagem() {
  const navigate = useNavigate();
  const toast = useToast();

  const [fila, setFila] = useState([]);
  const [aguardandoInfo, setAguardandoInfo] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const [alvoAprovar, setAlvoAprovar] = useState(null);
  const [aprovando, setAprovando] = useState(false);
  const [alvoDevolver, setAlvoDevolver] = useState(null);
  const [devolvendo, setDevolvendo] = useState(false);

  async function carregar() {
    setCarregando(true);
    setErro('');
    try {
      const [triagem, info] = await Promise.all([
        listarPedidosPorEstado('AGUARDANDO_TRIAGEM'),
        listarPedidosPorEstado('AGUARDANDO_INFORMACOES'),
      ]);
      setFila(ordenarFila(Array.isArray(triagem) ? triagem : []));
      setAguardandoInfo(Array.isArray(info) ? info : []);
    } catch (e) {
      if (e instanceof ApiError) {
        setErro(e.mensagens[0] ?? 'Erro ao carregar triagem.');
      } else {
        setErro('Não foi possível conectar ao servidor. Tente novamente.');
      }
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    let cancelado = false;
    (async () => {
      try {
        const [triagem, info] = await Promise.all([
          listarPedidosPorEstado('AGUARDANDO_TRIAGEM'),
          listarPedidosPorEstado('AGUARDANDO_INFORMACOES'),
        ]);
        if (!cancelado) {
          setFila(ordenarFila(Array.isArray(triagem) ? triagem : []));
          setAguardandoInfo(Array.isArray(info) ? info : []);
        }
      } catch (e) {
        if (!cancelado) {
          setErro(
            e instanceof ApiError
              ? (e.mensagens[0] ?? 'Erro ao carregar triagem.')
              : 'Não foi possível conectar ao servidor. Tente novamente.'
          );
        }
      } finally {
        if (!cancelado) setCarregando(false);
      }
    })();
    return () => { cancelado = true; };
  }, []);

  function removerDaFila(id) {
    setFila((lista) => lista.filter((p) => p.id !== id));
  }

  async function confirmarAprovacao(cadistaId) {
    if (!alvoAprovar) return;
    setAprovando(true);
    try {
      await alterarEstadoPedido(alvoAprovar.id, 'EM_ANALISE', cadistaId);
      toast.sucesso(`Pedido #${alvoAprovar.id} aprovado e enviado para análise.`);
      removerDaFila(alvoAprovar.id);
      setAlvoAprovar(null);
    } catch (e) {
      toast.erro(e instanceof ApiError ? e.mensagens[0] : 'Erro ao aprovar pedido.');
    } finally {
      setAprovando(false);
    }
  }

  async function confirmarDevolucao(motivo) {
    if (!alvoDevolver) return;
    setDevolvendo(true);
    try {
      await devolverPedido(alvoDevolver.id, motivo);
      toast.sucesso(`Pedido #${alvoDevolver.id} devolvido ao dentista.`);
      removerDaFila(alvoDevolver.id);
      setAguardandoInfo((lista) => [lista.find((p) => p.id === alvoDevolver.id) || { ...alvoDevolver, estado: 'AGUARDANDO_INFORMACOES', motivoDevolucao: motivo }, ...lista].filter((p) => p));
      setAlvoDevolver(null);
    } catch (e) {
      toast.erro(e instanceof ApiError ? e.mensagens[0] : 'Erro ao devolver pedido.');
    } finally {
      setDevolvendo(false);
    }
  }

  function ver(p) {
    navigate(`/app/pedidos/${p.id}`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Triagem</h1>
          <p className="text-sm text-muted mt-1">Aprove ou devolva os pedidos recebidos</p>
        </div>
        <button
          type="button"
          onClick={carregar}
          disabled={carregando}
          className="inline-flex items-center justify-center gap-2 px-3 py-2.5 border border-line rounded-lg text-ink hover:bg-canvas text-sm transition disabled:opacity-60"
          title="Recarregar"
        >
          <RefreshCw className={`w-4 h-4 ${carregando ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Atualizar</span>
        </button>
      </div>

      {carregando ? (
        <Card>
          <div className="flex items-center justify-center gap-2 py-12 text-muted">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm">Carregando triagem…</span>
          </div>
        </Card>
      ) : erro ? (
        <Card>
          <div className="flex flex-col items-center justify-center gap-3 py-12 text-danger">
            <AlertCircle className="w-6 h-6" />
            <p className="text-sm text-center">{erro}</p>
            <button
              type="button"
              onClick={carregar}
              className="text-accent-strong text-sm font-medium hover:underline"
            >
              Tentar novamente
            </button>
          </div>
        </Card>
      ) : (
        <>
          <Card titulo={`Fila de triagem (${fila.length})`}>
            {fila.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-12 text-muted">
                <CheckCircle2 className="w-6 h-6 text-success" />
                <p className="text-sm">Nenhum pedido aguardando triagem.</p>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {fila.map((p) => (
                  <li key={p.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-ink">#{p.id}</span>
                        <span className="text-muted">·</span>
                        <span className="text-sm text-ink">{p.nomeDentista || '—'}</span>
                        <PrioridadeBadge prioridade={p.prioridade} />
                      </div>
                      <p className="text-xs text-muted mt-1">
                        Paciente: <span className="text-ink">{p.nomePaciente || '—'}</span>
                      </p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted flex-wrap">
                        <IndicadorPrazo prazo={p.prazoEntrega} />
                        <span>·</span>
                        <span>Criado em {formatarData(p.dataCriacao)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => ver(p)}
                        className="rounded-lg p-2 text-muted hover:bg-accent-soft hover:text-accent transition-colors"
                        aria-label={`Ver pedido ${p.id}`}
                        title="Ver"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setAlvoDevolver(p)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg text-xs font-medium transition-colors"
                      >
                        <Undo2 className="w-3.5 h-3.5" /> Devolver
                      </button>
                      <button
                        type="button"
                        onClick={() => setAlvoAprovar(p)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-success hover:brightness-95 text-white rounded-lg text-xs font-medium transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Aprovar
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {aguardandoInfo.length > 0 && (
            <Card titulo={`Devolvidos ao dentista (${aguardandoInfo.length})`}>
              <ul className="divide-y divide-line">
                {aguardandoInfo.map((p) => (
                  <li key={p.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-ink">#{p.id}</span>
                          <span className="text-muted">·</span>
                          <span className="text-sm text-ink">{p.nomeDentista || '—'}</span>
                        </div>
                        <p className="text-xs text-muted mt-1">
                          Paciente: <span className="text-ink">{p.nomePaciente || '—'}</span>
                        </p>
                        {p.motivoDevolucao && (
                          <p className="text-xs text-muted mt-1 whitespace-pre-line">
                            Motivo: {p.motivoDevolucao}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => ver(p)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-accent hover:bg-accent-soft rounded-lg text-xs font-medium transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" /> Ver pedido
                      </button>
                    </div>
                    <p className="text-xs text-muted mt-2 italic">
                      O dentista reenvia o pedido pela tela de detalhe após corrigir as informações.
                    </p>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}

      <AprovarTriagemDialog
        aberto={!!alvoAprovar}
        carregando={aprovando}
        onConfirmar={confirmarAprovacao}
        onCancelar={() => setAlvoAprovar(null)}
      />

      <MotivoDialog
        aberto={!!alvoDevolver}
        carregando={devolvendo}
        titulo="Devolver pedido"
        label="Motivo da devolução"
        placeholder="Descreva o que o dentista precisa corrigir…"
        textoConfirmar="Devolver"
        onConfirmar={confirmarDevolucao}
        onCancelar={() => setAlvoDevolver(null)}
      />
    </div>
  );
}