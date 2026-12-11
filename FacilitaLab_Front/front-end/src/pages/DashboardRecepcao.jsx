import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { RefreshCw, Loader2, AlertCircle, Clock, ClipboardCheck, AlertTriangle, Factory, CheckCircle2 } from 'lucide-react';
import { listarPedidos } from '../services/pedidoService';
import { ApiError } from '../services/api';
import { formatarDataHora } from '../utils/formatadores';
import { Card } from '../components/Card';
import { EstadoBadge } from '../components/EstadoBadge';
import { PrioridadeBadge } from '../components/PrioridadeBadge';
import { IndicadorPrazo } from '../components/IndicadorPrazo';
import { Tabela } from '../components/Tabela';
import { usePolling } from '../hooks/usePolling';

function diasAtePrazo(dataIso) {
  if (!dataIso) return null;
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const prazo = new Date(dataIso + 'T00:00:00');
  prazo.setHours(0, 0, 0, 0);
  return Math.round((prazo - hoje) / 86400000);
}

function ordenarFilaTriagem(lista) {
  return [...lista].sort((a, b) => {
    if (a.prioridade === 'URGENTE' && b.prioridade !== 'URGENTE') return -1;
    if (a.prioridade !== 'URGENTE' && b.prioridade === 'URGENTE') return 1;
    return new Date(a.prazoEntrega + 'T00:00:00') - new Date(b.prazoEntrega + 'T00:00:00');
  });
}

export function DashboardRecepcao() {
  const navigate = useNavigate();
  const [pedidos, setPedidos] = useState([]);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);

  async function buscar() {
    try {
      const lista = await listarPedidos();
      setPedidos(Array.isArray(lista) ? lista : []);
      setErro('');
    } catch (e) {
      if (pedidos.length === 0) {
        if (e instanceof ApiError) {
          setErro(e.mensagens[0] ?? 'Erro ao carregar pedidos.');
        } else {
          setErro('Não foi possível conectar ao servidor. Tente novamente.');
        }
      }
    } finally {
      setCarregando(false);
    }
  }

  const { ultimaAtualizacao, atualizando, atualizarAgora } = usePolling(buscar, 30000);

  const emTriagem = pedidos.filter((p) => p.estado === 'AGUARDANDO_TRIAGEM');
  const urgentesAtivos = pedidos.filter((p) => p.prioridade === 'URGENTE' && p.estado !== 'FINALIZADO' && p.estado !== 'CANCELADO');
  const emProducao = pedidos.filter((p) => ['EM_ANALISE', 'EM_MODELAGEM', 'EM_CORRECAO', 'USINAGEM'].includes(p.estado));
  const finalizados = pedidos.filter((p) => p.estado === 'FINALIZADO');

  const vencidos = pedidos.filter((p) => {
    if (p.estado === 'FINALIZADO' || p.estado === 'CANCELADO') return false;
    const d = diasAtePrazo(p.prazoEntrega);
    return d !== null && d < 0;
  });
  const vencemEm2Dias = pedidos.filter((p) => {
    if (p.estado === 'FINALIZADO' || p.estado === 'CANCELADO') return false;
    const d = diasAtePrazo(p.prazoEntrega);
    return d !== null && d >= 0 && d <= 2;
  });

  const filaTriagem = ordenarFilaTriagem(emTriagem).slice(0, 10);
  const topUrgentes = [...urgentesAtivos]
    .sort((a, b) => new Date(a.prazoEntrega + 'T00:00:00') - new Date(b.prazoEntrega + 'T00:00:00'))
    .slice(0, 10);

  function ver(p) { navigate(`/app/pedidos/${p.id}`); }

  const colunasTriagem = [
    { chave: 'id', rotulo: 'Nº', render: (v) => <span className="font-medium">#{v}</span> },
    { chave: 'nomePaciente', rotulo: 'Paciente', render: (v) => v || '—' },
    { chave: 'nomeDentista', rotulo: 'Dentista', render: (v) => v || '—' },
    { chave: 'prioridade', rotulo: 'Prioridade', render: (v) => <PrioridadeBadge prioridade={v} /> },
    { chave: 'prazoEntrega', rotulo: 'Prazo', render: (v) => <IndicadorPrazo prazo={v} /> },
  ];

  const colunasUrgentes = [
    { chave: 'id', rotulo: 'Nº', render: (v) => <span className="font-medium">#{v}</span> },
    { chave: 'nomePaciente', rotulo: 'Paciente', render: (v) => v || '—' },
    { chave: 'nomeDentista', rotulo: 'Dentista', render: (v) => v || '—' },
    { chave: 'estado', rotulo: 'Estado', render: (v) => <EstadoBadge estado={v} /> },
    { chave: 'prazoEntrega', rotulo: 'Prazo', render: (v) => <IndicadorPrazo prazo={v} /> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Dashboard</h1>
          <p className="text-sm text-muted mt-1">Acompanhe os pedidos do laboratório</p>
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
            <span className="text-sm">Carregando dashboard…</span>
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
                <p className="text-sm text-muted">Em triagem</p>
                <ClipboardCheck className="w-5 h-5 text-muted" />
              </div>
              <p className="text-3xl font-bold text-ink mt-2">{emTriagem.length}</p>
            </div>
            <div className="bg-card border border-line rounded-2xl shadow-card p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted">Urgentes ativos</p>
                <AlertTriangle className="w-5 h-5 text-danger" />
              </div>
              <p className="text-3xl font-bold text-ink mt-2">{urgentesAtivos.length}</p>
            </div>
            <div className="bg-card border border-line rounded-2xl shadow-card p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted">Em produção</p>
                <Factory className="w-5 h-5 text-muted" />
              </div>
              <p className="text-3xl font-bold text-ink mt-2">{emProducao.length}</p>
            </div>
            <div className="bg-card border border-line rounded-2xl shadow-card p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted">Finalizados</p>
                <CheckCircle2 className="w-5 h-5 text-success" />
              </div>
              <p className="text-3xl font-bold text-ink mt-2">{finalizados.length}</p>
            </div>
          </div>

          {(vencidos.length > 0 || vencemEm2Dias.length > 0) && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="bg-danger-soft border border-danger-line rounded-2xl p-5">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-danger" />
                  <h3 className="text-sm font-semibold text-danger">Prazos vencidos</h3>
                </div>
                <p className="text-3xl font-bold text-danger mt-2">{vencidos.length}</p>
                <p className="text-xs text-muted mt-1">pedidos atrasados em andamento</p>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-700" />
                  <h3 className="text-sm font-semibold text-amber-700">Vencem em até 2 dias</h3>
                </div>
                <p className="text-3xl font-bold text-amber-700 mt-2">{vencemEm2Dias.length}</p>
                <p className="text-xs text-muted mt-1">atenção redobrada a estes pedidos</p>
              </div>
            </div>
          )}

          <Card titulo="Atalhos">
            <div className="flex flex-wrap gap-3">
              <Link
                to="/app/triagem"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-accent hover:bg-accent-strong text-white font-medium rounded-lg text-sm transition shadow-card"
              >
                <ClipboardCheck className="w-4 h-4" /> Ir para triagem
              </Link>
              <Link
                to="/app/pedidos"
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-line text-ink hover:bg-canvas font-medium rounded-lg text-sm transition"
              >
                Ver todos os pedidos
              </Link>
              <Link
                to="/app/producao"
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-line text-ink hover:bg-canvas font-medium rounded-lg text-sm transition"
              >
                <Factory className="w-4 h-4" /> Produção
              </Link>
            </div>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card titulo={`Urgentes ativos (${topUrgentes.length})`}>
              <Tabela
                colunas={colunasUrgentes}
                dados={topUrgentes}
                carregando={false}
                vazioTexto="Nenhum pedido urgente ativo."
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

            <Card titulo={`Aguardando triagem (${emTriagem.length})`}>
              <Tabela
                colunas={colunasTriagem}
                dados={filaTriagem}
                carregando={false}
                vazioTexto="Nenhum pedido aguardando triagem."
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
          </div>
        </>
      )}
    </div>
  );
}