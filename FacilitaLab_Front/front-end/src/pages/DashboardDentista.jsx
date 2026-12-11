import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { RefreshCw, Loader2, AlertCircle, Clock, ClipboardList, Layers, CheckCircle2, XCircle, Plus, ArrowRight } from 'lucide-react';
import { listarPedidosPorDentista } from '../services/pedidoService';
import { ApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatarDataHora } from '../utils/formatadores';
import { Card } from '../components/Card';
import { EstadoBadge } from '../components/EstadoBadge';
import { PrioridadeBadge } from '../components/PrioridadeBadge';
import { IndicadorPrazo } from '../components/IndicadorPrazo';
import { Tabela } from '../components/Tabela';
import { usePolling } from '../hooks/usePolling';

const ESTADOS_EM_ANDAMENTO = [
  'AGUARDANDO_TRIAGEM',
  'EM_ANALISE',
  'EM_MODELAGEM',
  'AGUARDANDO_APROVACAO_DESIGN',
  'EM_CORRECAO',
  'USINAGEM',
];

export function DashboardDentista() {
  const navigate = useNavigate();
  const { id: dentistaId } = useAuth();

  const [pedidos, setPedidos] = useState([]);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const ultimoDentistaRef = useRef(dentistaId);

  async function buscar() {
    if (ultimoDentistaRef.current !== dentistaId) {
      ultimoDentistaRef.current = dentistaId;
      setCarregando(true);
    }
    try {
      if (!dentistaId) {
        setPedidos([]);
        setErro('');
        return;
      }
      const lista = await listarPedidosPorDentista(dentistaId);
      setPedidos(Array.isArray(lista) ? lista : []);
      setErro('');
    } catch (e) {
      if (pedidos.length === 0) {
        if (e instanceof ApiError) {
          setErro(e.mensagens[0] ?? 'Erro ao carregar seus pedidos.');
        } else {
          setErro('Não foi possível conectar ao servidor. Tente novamente.');
        }
      }
    } finally {
      setCarregando(false);
    }
  }

  const { ultimaAtualizacao, atualizando, atualizarAgora } = usePolling(buscar, 30000);

  const totalPedidos = pedidos.length;
  const emAndamento = pedidos.filter((p) => ESTADOS_EM_ANDAMENTO.includes(p.estado));
  const aguardandoAprovacao = pedidos.filter((p) => p.estado === 'AGUARDANDO_APROVACAO_DESIGN');
  const finalizados = pedidos.filter((p) => p.estado === 'FINALIZADO');
  const cancelados = pedidos.filter((p) => p.estado === 'CANCELADO');

  const pedidosRecentes = [...pedidos]
    .sort((a, b) => {
      const idA = Number(a.id) || 0;
      const idB = Number(b.id) || 0;
      if (idB !== idA) return idB - idA;
      const prazoA = a.prazoEntrega ? new Date(a.prazoEntrega + 'T00:00:00').getTime() : 0;
      const prazoB = b.prazoEntrega ? new Date(b.prazoEntrega + 'T00:00:00').getTime() : 0;
      return prazoB - prazoA;
    })
    .slice(0, 10);

  function ver(pedido) {
    navigate(`/app/pedidos/${pedido.id}`);
  }

  const colunasRecentes = [
    { chave: 'id', rotulo: 'Nº', render: (v) => <span className="font-medium">#{v}</span> },
    { chave: 'nomePaciente', rotulo: 'Paciente', render: (v) => v || '—' },
    { chave: 'tipoProtese', rotulo: 'Tipo', render: (v) => v || '—' },
    { chave: 'estado', rotulo: 'Estado', render: (v) => <EstadoBadge estado={v} /> },
    { chave: 'prioridade', rotulo: 'Prioridade', render: (v) => <PrioridadeBadge prioridade={v} /> },
    { chave: 'prazoEntrega', rotulo: 'Prazo', render: (v) => <IndicadorPrazo prazo={v} /> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Dashboard do Dentista</h1>
          <p className="text-sm text-muted mt-1">Acompanhe seus pedidos, aprovações de design e prazos</p>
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
            <span className="text-sm">Carregando seus pedidos…</span>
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
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-card border border-line rounded-2xl shadow-card p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted">Total de pedidos</p>
                <ClipboardList className="w-5 h-5 text-muted" />
              </div>
              <p className="text-3xl font-bold text-ink mt-2">{totalPedidos}</p>
            </div>
            <div className="bg-card border border-line rounded-2xl shadow-card p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted">Em andamento</p>
                <Layers className="w-5 h-5 text-muted" />
              </div>
              <p className="text-3xl font-bold text-ink mt-2">{emAndamento.length}</p>
            </div>
            <div className="bg-card border border-line rounded-2xl shadow-card p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted">Aguardando aprovação</p>
                <Clock className="w-5 h-5 text-accent" />
              </div>
              <p className="text-3xl font-bold text-ink mt-2">{aguardandoAprovacao.length}</p>
            </div>
            <div className="bg-card border border-line rounded-2xl shadow-card p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted">Finalizados</p>
                <CheckCircle2 className="w-5 h-5 text-success" />
              </div>
              <p className="text-3xl font-bold text-ink mt-2">{finalizados.length}</p>
            </div>
            <div className="bg-card border border-line rounded-2xl shadow-card p-5 col-span-2 lg:col-span-1">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted">Cancelados</p>
                <XCircle className="w-5 h-5 text-danger" />
              </div>
              <p className="text-3xl font-bold text-ink mt-2">{cancelados.length}</p>
            </div>
          </div>

          <Card titulo="Atalhos">
            <div className="flex flex-wrap gap-3">
              <Link
                to="/app/pedidos/novo"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-accent hover:bg-accent-strong text-white font-medium rounded-lg text-sm transition shadow-card"
              >
                <Plus className="w-4 h-4" /> Novo pedido
              </Link>
              <Link
                to="/app/meus-pedidos"
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-line text-ink hover:bg-canvas font-medium rounded-lg text-sm transition"
              >
                Ver meus pedidos
              </Link>
            </div>
          </Card>

          <Card
            titulo={`Pedidos recentes (${pedidosRecentes.length})`}
            acoes={
              <Link
                to="/app/meus-pedidos"
                className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
              >
                Ver todos <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            }
          >
            <Tabela
              colunas={colunasRecentes}
              dados={pedidosRecentes}
              carregando={false}
              vazioTexto="Você ainda não possui pedidos cadastrados."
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