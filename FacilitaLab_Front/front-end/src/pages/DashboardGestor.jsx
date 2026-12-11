import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { RefreshCw, Loader2, AlertCircle, Clock, Users, ClipboardList, Factory, CheckCircle2, ArrowRight } from 'lucide-react';
import { listarPedidos } from '../services/pedidoService';
import { listarUsuarios } from '../services/usuarioService';
import { ApiError } from '../services/api';
import { ESTADOS, labelDe, badgeDe } from '../constants/enums';
import { formatarDataHora } from '../utils/formatadores';
import { Card } from '../components/Card';
import { EstadoBadge } from '../components/EstadoBadge';
import { PrioridadeBadge } from '../components/PrioridadeBadge';
import { IndicadorPrazo } from '../components/IndicadorPrazo';
import { Tabela } from '../components/Tabela';
import { usePolling } from '../hooks/usePolling';

const ESTADOS_PRODUCAO = ['EM_ANALISE', 'EM_MODELAGEM', 'EM_CORRECAO', 'USINAGEM'];

function diasAtePrazo(dataIso) {
  if (!dataIso) return null;
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const prazo = new Date(dataIso + 'T00:00:00');
  prazo.setHours(0, 0, 0, 0);
  return Math.round((prazo - hoje) / 86400000);
}

function pedidosAtencaoGestor(lista) {
  return lista
    .filter((p) => {
      if (p.estado === 'FINALIZADO' || p.estado === 'CANCELADO') return false;
      const d = diasAtePrazo(p.prazoEntrega);
      const vencidoOuProximo = d !== null && d <= 2;
      return p.prioridade === 'URGENTE' || vencidoOuProximo;
    })
    .sort((a, b) => {
      if (a.prioridade === 'URGENTE' && b.prioridade !== 'URGENTE') return -1;
      if (a.prioridade !== 'URGENTE' && b.prioridade === 'URGENTE') return 1;
      return new Date(a.prazoEntrega + 'T00:00:00') - new Date(b.prazoEntrega + 'T00:00:00');
    })
    .slice(0, 10);
}

export function DashboardGestor() {
  const navigate = useNavigate();
  const [pedidos, setPedidos] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);

  async function buscar() {
    try {
      const [listaPedidos, listaUsuarios] = await Promise.all([
        listarPedidos(),
        listarUsuarios(),
      ]);
      setPedidos(Array.isArray(listaPedidos) ? listaPedidos : []);
      setUsuarios(Array.isArray(listaUsuarios) ? listaUsuarios : []);
      setErro('');
    } catch (e) {
      if (pedidos.length === 0 && usuarios.length === 0) {
        if (e instanceof ApiError) {
          setErro(e.mensagens[0] ?? 'Erro ao carregar dados do gestor.');
        } else {
          setErro('Não foi possível conectar ao servidor. Tente novamente.');
        }
      }
    } finally {
      setCarregando(false);
    }
  }

  const { ultimaAtualizacao, atualizando, atualizarAgora } = usePolling(buscar, 30000);

  const emProducao = pedidos.filter((p) => ESTADOS_PRODUCAO.includes(p.estado));
  const concluidos = pedidos.filter((p) => p.estado === 'FINALIZADO');
  const listaAtencao = pedidosAtencaoGestor(pedidos);

  const distribuicaoEstados = Object.keys(ESTADOS).map((chaveEstado) => ({
    estado: chaveEstado,
    rotulo: labelDe(ESTADOS, chaveEstado),
    badge: badgeDe(ESTADOS, chaveEstado),
    quantidade: pedidos.filter((p) => p.estado === chaveEstado).length,
  }));

  function ver(p) {
    navigate(`/app/pedidos/${p.id}`);
  }

  const colunasAtencao = [
    { chave: 'id', rotulo: 'Nº', render: (v) => <span className="font-medium">#{v}</span> },
    { chave: 'nomePaciente', rotulo: 'Paciente', render: (v) => v || '—' },
    { chave: 'nomeDentista', rotulo: 'Dentista', render: (v) => v || '—' },
    { chave: 'estado', rotulo: 'Estado', render: (v) => <EstadoBadge estado={v} /> },
    { chave: 'prioridade', rotulo: 'Prioridade', render: (v) => <PrioridadeBadge prioridade={v} /> },
    { chave: 'prazoEntrega', rotulo: 'Prazo', render: (v) => <IndicadorPrazo prazo={v} /> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Dashboard do Gestor</h1>
          <p className="text-sm text-muted mt-1">Visão geral de usuários, produção e prazos do laboratório</p>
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
                <p className="text-sm text-muted">Usuários cadastrados</p>
                <Users className="w-5 h-5 text-muted" />
              </div>
              <p className="text-3xl font-bold text-ink mt-2">{usuarios.length}</p>
            </div>
            <div className="bg-card border border-line rounded-2xl shadow-card p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted">Total de pedidos</p>
                <ClipboardList className="w-5 h-5 text-muted" />
              </div>
              <p className="text-3xl font-bold text-ink mt-2">{pedidos.length}</p>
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
                <p className="text-sm text-muted">Concluídos</p>
                <CheckCircle2 className="w-5 h-5 text-success" />
              </div>
              <p className="text-3xl font-bold text-ink mt-2">{concluidos.length}</p>
            </div>
          </div>

          <Card titulo="Atalhos">
            <div className="flex flex-wrap gap-3">
              <Link
                to="/app/usuarios"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-accent hover:bg-accent-strong text-white font-medium rounded-lg text-sm transition shadow-card"
              >
                <Users className="w-4 h-4" /> Usuários
              </Link>
              <Link
                to="/app/pedidos"
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-line text-ink hover:bg-canvas font-medium rounded-lg text-sm transition"
              >
                <ClipboardList className="w-4 h-4" /> Pedidos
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
            <Card titulo="Distribuição por estado">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {distribuicaoEstados.map((item) => (
                  <div
                    key={item.estado}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-line bg-canvas/60"
                  >
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${item.badge}`}>
                      {item.rotulo}
                    </span>
                    <span className="text-base font-bold text-ink">{item.quantidade}</span>
                  </div>
                ))}
              </div>
            </Card>

            <Card
              titulo={`Urgentes ou prazos críticos (${listaAtencao.length})`}
              acoes={
                <Link
                  to="/app/pedidos"
                  className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                >
                  Ver todos <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              }
            >
              <Tabela
                colunas={colunasAtencao}
                dados={listaAtencao}
                carregando={false}
                vazioTexto="Nenhum pedido urgente ou com prazo crítico em aberto."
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