import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { RefreshCw, Loader2, AlertCircle, Clock, Search, Layers, RotateCcw, Send, ArrowRight } from 'lucide-react';
import { listarPedidosPorEstado, listarPedidosPorCadista } from '../services/pedidoService';
import { ApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatarDataHora } from '../utils/formatadores';
import { Card } from '../components/Card';
import { EstadoBadge } from '../components/EstadoBadge';
import { PrioridadeBadge } from '../components/PrioridadeBadge';
import { IndicadorPrazo } from '../components/IndicadorPrazo';
import { Tabela } from '../components/Tabela';
import { usePolling } from '../hooks/usePolling';

export function DashboardCadista() {
  const navigate = useNavigate();
  const { id: cadistaId } = useAuth();

  const [emAnalise, setEmAnalise] = useState([]);
  const [meusPedidos, setMeusPedidos] = useState([]);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const ultimoCadistaRef = useRef(cadistaId);

  async function buscar() {
    if (ultimoCadistaRef.current !== cadistaId) {
      ultimoCadistaRef.current = cadistaId;
      setCarregando(true);
    }
    try {
      const promessas = [listarPedidosPorEstado('EM_ANALISE')];
      if (cadistaId) {
        promessas.push(listarPedidosPorCadista(cadistaId));
      } else {
        promessas.push(Promise.resolve([]));
      }
      const [listaEmAnalise, listaMeus] = await Promise.all(promessas);
      setEmAnalise(Array.isArray(listaEmAnalise) ? listaEmAnalise : []);
      setMeusPedidos(Array.isArray(listaMeus) ? listaMeus : []);
      setErro('');
    } catch (e) {
      if (emAnalise.length === 0 && meusPedidos.length === 0) {
        if (e instanceof ApiError) {
          setErro(e.mensagens[0] ?? 'Erro ao carregar dashboard do cadista.');
        } else {
          setErro('Não foi possível conectar ao servidor. Tente novamente.');
        }
      }
    } finally {
      setCarregando(false);
    }
  }

  const { ultimaAtualizacao, atualizando, atualizarAgora } = usePolling(buscar, 30000);

  const emModelagem = meusPedidos.filter((p) => p.estado === 'EM_MODELAGEM');
  const emCorrecao = meusPedidos.filter((p) => p.estado === 'EM_CORRECAO');
  const enviadosAprovacao = meusPedidos.filter((p) => p.estado === 'AGUARDANDO_APROVACAO_DESIGN');

  const mapaPedidos = new Map();
  for (const item of [...emAnalise, ...meusPedidos]) {
    if (item && item.id != null) {
      mapaPedidos.set(item.id, item);
    }
  }

  const pedidosProximos = [...mapaPedidos.values()]
    .filter((p) => p.estado !== 'FINALIZADO' && p.estado !== 'CANCELADO')
    .sort((a, b) => {
      const dataA = a.prazoEntrega ? new Date(a.prazoEntrega + 'T00:00:00').getTime() : Number.MAX_SAFE_INTEGER;
      const dataB = b.prazoEntrega ? new Date(b.prazoEntrega + 'T00:00:00').getTime() : Number.MAX_SAFE_INTEGER;
      if (dataA !== dataB) return dataA - dataB;
      if (a.prioridade === 'URGENTE' && b.prioridade !== 'URGENTE') return -1;
      if (a.prioridade !== 'URGENTE' && b.prioridade === 'URGENTE') return 1;
      return 0;
    })
    .slice(0, 10);

  function ver(pedido) {
    navigate(`/app/pedidos/${pedido.id}`);
  }

  const colunasPrazo = [
    { chave: 'id', rotulo: 'Nº', render: (v) => <span className="font-medium">#{v}</span> },
    { chave: 'nomePaciente', rotulo: 'Paciente', render: (v) => v || '—' },
    { chave: 'nomeDentista', rotulo: 'Dentista', render: (v) => v || '—' },
    { chave: 'tipoProtese', rotulo: 'Tipo', render: (v) => v || '—' },
    { chave: 'estado', rotulo: 'Estado', render: (v) => <EstadoBadge estado={v} /> },
    { chave: 'prioridade', rotulo: 'Prioridade', render: (v) => <PrioridadeBadge prioridade={v} /> },
    { chave: 'prazoEntrega', rotulo: 'Prazo', render: (v) => <IndicadorPrazo prazo={v} /> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Dashboard do Cadista</h1>
          <p className="text-sm text-muted mt-1">Acompanhe análises, modelagens, correções e prazos</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {ultimaAtualizacao && (
            <span className="text-xs text-muted flex items-center gap-1 whitespace-nowrap">
              <Clock className="w-3.5 h-3.5" />
              Atualizado às {formatarDataHora(ultimaAtualizacao)}
            </span>
          )}
          <button
            type="button"
            onClick={atualizarAgora}
            disabled={atualizando || carregando}
            className="inline-flex items-center justify-center gap-2 px-3 py-2 border border-line rounded-lg text-ink hover:bg-canvas text-sm transition disabled:opacity-60"
            title="Atualizar agora"
          >
            <RefreshCw className={`w-4 h-4 ${atualizando ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Atualizar</span>
          </button>
        </div>
      </div>

      {carregando ? (
        <Card>
          <div className="flex items-center justify-center gap-2 py-12 text-muted">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm">Carregando dashboard do cadista…</span>
          </div>
        </Card>
      ) : erro ? (
        <Card>
          <div className="flex flex-col items-center justify-center gap-3 py-12 text-danger">
            <AlertCircle className="w-6 h-6" />
            <p className="text-sm text-center">{erro}</p>
            <button
              type="button"
              onClick={atualizarAgora}
              disabled={atualizando}
              className="inline-flex items-center gap-2 text-accent-strong text-sm font-medium hover:underline disabled:opacity-60"
            >
              {atualizando && <Loader2 className="w-4 h-4 animate-spin" />}
              {atualizando ? 'Tentando novamente…' : 'Tentar novamente'}
            </button>
          </div>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-card border border-line rounded-2xl shadow-card p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted">Em análise</p>
                <Search className="w-5 h-5 text-muted" />
              </div>
              <p className="text-3xl font-bold text-ink mt-2">{emAnalise.length}</p>
            </div>
            <div className="bg-card border border-line rounded-2xl shadow-card p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted">Em modelagem</p>
                <Layers className="w-5 h-5 text-muted" />
              </div>
              <p className="text-3xl font-bold text-ink mt-2">{emModelagem.length}</p>
            </div>
            <div className="bg-card border border-line rounded-2xl shadow-card p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted">Em correção</p>
                <RotateCcw className="w-5 h-5 text-muted" />
              </div>
              <p className="text-3xl font-bold text-ink mt-2">{emCorrecao.length}</p>
            </div>
            <div className="bg-card border border-line rounded-2xl shadow-card p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted">Enviados p/ aprovação</p>
                <Send className="w-5 h-5 text-muted" />
              </div>
              <p className="text-3xl font-bold text-ink mt-2">{enviadosAprovacao.length}</p>
            </div>
          </div>

          <Card titulo="Atalhos">
            <div className="flex flex-wrap gap-3">
              <Link
                to="/app/fila-modelagem"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-accent hover:bg-accent-strong text-white font-medium rounded-lg text-sm transition shadow-card"
              >
                <Layers className="w-4 h-4" /> Ir para fila de modelagem
              </Link>
              <Link
                to="/app/pedidos"
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-line text-ink hover:bg-canvas font-medium rounded-lg text-sm transition"
              >
                Ver todos os pedidos
              </Link>
            </div>
          </Card>

          <Card
            titulo={`Pedidos com prazo mais próximo (${pedidosProximos.length})`}
            acoes={
              <Link
                to="/app/fila-modelagem"
                className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
              >
                Abrir fila <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            }
          >
            <Tabela
              colunas={colunasPrazo}
              dados={pedidosProximos}
              carregando={false}
              vazioTexto="Nenhum pedido ativo com prazo pendente no momento."
              acoes={(linha) => (
                <button
                  type="button"
                  onClick={() => ver(linha)}
                  className="text-accent text-sm font-medium hover:underline"
                >
                  Ver
                </button>
              )}
            />
          </Card>
        </>
      )}
    </div>
  );
}