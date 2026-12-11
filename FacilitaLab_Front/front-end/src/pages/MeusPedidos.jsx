import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { RefreshCw, Loader2, AlertCircle, Clock, Plus, Search } from 'lucide-react';
import { listarPedidosPorDentista } from '../services/pedidoService';
import { ApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ESTADOS, PRIORIDADES, labelDe } from '../constants/enums';
import { formatarDataHora } from '../utils/formatadores';
import { Card } from '../components/Card';
import { EstadoBadge } from '../components/EstadoBadge';
import { PrioridadeBadge } from '../components/PrioridadeBadge';
import { IndicadorPrazo } from '../components/IndicadorPrazo';
import { Tabela } from '../components/Tabela';
import { usePolling } from '../hooks/usePolling';

export function MeusPedidos() {
  const navigate = useNavigate();
  const { id: dentistaId } = useAuth();

  const [pedidos, setPedidos] = useState([]);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [filtroPrioridade, setFiltroPrioridade] = useState('');
  const ultimoDentistaRef = useRef(dentistaId);

  async function buscarPedidos() {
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

  const { ultimaAtualizacao, atualizando, atualizarAgora } = usePolling(buscarPedidos, 30000);

  const pedidosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return pedidos
      .filter((p) => {
        if (filtroEstado && p.estado !== filtroEstado) return false;
        if (filtroPrioridade && p.prioridade !== filtroPrioridade) return false;
        if (!termo) return true;
        const idStr = p.id != null ? String(p.id).toLowerCase() : '';
        const pacienteStr = (p.nomePaciente ?? '').toLowerCase();
        const tipoStr = (p.tipoProtese ?? '').toLowerCase();
        return idStr.includes(termo) || pacienteStr.includes(termo) || tipoStr.includes(termo);
      })
      .sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  }, [pedidos, busca, filtroEstado, filtroPrioridade]);

  function limparFiltros() {
    setBusca('');
    setFiltroEstado('');
    setFiltroPrioridade('');
  }

  const temFiltroAtivo = Boolean(busca.trim() || filtroEstado || filtroPrioridade);

  const colunas = [
    { chave: 'id', rotulo: 'Nº', render: (v) => <span className="font-medium">#{v}</span> },
    { chave: 'nomePaciente', rotulo: 'Paciente', render: (v) => v || '—' },
    { chave: 'tipoProtese', rotulo: 'Tipo', render: (v) => v || '—' },
    { chave: 'material', rotulo: 'Material', render: (v) => v || '—' },
    { chave: 'cor', rotulo: 'Cor', render: (v) => v || '—' },
    { chave: 'estado', rotulo: 'Estado', render: (v) => <EstadoBadge estado={v} /> },
    { chave: 'prioridade', rotulo: 'Prioridade', render: (v) => <PrioridadeBadge prioridade={v} /> },
    { chave: 'prazoEntrega', rotulo: 'Prazo', render: (v) => <IndicadorPrazo prazo={v} /> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Meus Pedidos</h1>
          <p className="text-sm text-muted mt-1">Consulte e filtre os pedidos enviados por você</p>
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
          <Link
            to="/app/pedidos/novo"
            className="inline-flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent-strong text-white font-medium rounded-lg text-sm transition shadow-card"
          >
            <Plus className="w-4 h-4" /> Novo pedido
          </Link>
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
          <Card titulo="Filtros">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="relative lg:col-span-2">
                <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar por número (#), paciente ou tipo…"
                  className="w-full pl-9 pr-3 py-2 bg-canvas border border-line rounded-lg text-sm text-ink placeholder:text-muted focus:outline-none focus:border-accent"
                />
              </div>

              <select
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value)}
                aria-label="Filtrar por estado"
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg text-sm text-ink focus:outline-none focus:border-accent"
              >
                <option value="">Todos os estados</option>
                {Object.keys(ESTADOS).map((chaveEstado) => (
                  <option key={chaveEstado} value={chaveEstado}>
                    {labelDe(ESTADOS, chaveEstado)}
                  </option>
                ))}
              </select>

              <select
                value={filtroPrioridade}
                onChange={(e) => setFiltroPrioridade(e.target.value)}
                aria-label="Filtrar por prioridade"
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg text-sm text-ink focus:outline-none focus:border-accent"
              >
                <option value="">Todas as prioridades</option>
                {Object.keys(PRIORIDADES).map((chavePrioridade) => (
                  <option key={chavePrioridade} value={chavePrioridade}>
                    {labelDe(PRIORIDADES, chavePrioridade)}
                  </option>
                ))}
              </select>
            </div>

            {temFiltroAtivo && (
              <div className="mt-3 flex items-center justify-between gap-3 pt-3 border-t border-line">
                <span className="text-xs text-muted">
                  Exibindo {pedidosFiltrados.length} de {pedidos.length} pedidos
                </span>
                <button
                  type="button"
                  onClick={limparFiltros}
                  className="text-xs font-medium text-accent hover:underline"
                >
                  Limpar filtros
                </button>
              </div>
            )}
          </Card>

          <Card titulo={`Seus pedidos (${pedidosFiltrados.length})`}>
            <Tabela
              colunas={colunas}
              dados={pedidosFiltrados}
              carregando={false}
              vazioTexto={
                temFiltroAtivo
                  ? 'Nenhum pedido corresponde aos filtros selecionados.'
                  : 'Você ainda não possui pedidos cadastrados.'
              }
              acoes={(linha) => (
                <button
                  type="button"
                  onClick={() => navigate(`/app/pedidos/${linha.id}`)}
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