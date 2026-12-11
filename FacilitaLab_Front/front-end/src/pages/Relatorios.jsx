import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Loader2, AlertCircle, Clock, Download, BarChart3 } from 'lucide-react';
import { listarPedidos } from '../services/pedidoService';
import { ApiError } from '../services/api';
import { ESTADOS, PRIORIDADES, labelDe } from '../constants/enums';
import { formatarDataHora } from '../utils/formatadores';
import { Card } from '../components/Card';
import { EstadoBadge } from '../components/EstadoBadge';
import { PrioridadeBadge } from '../components/PrioridadeBadge';
import { usePolling } from '../hooks/usePolling';

function escaparCsv(valor) {
  const texto = valor == null ? '' : String(valor);
  if (texto.includes('"') || texto.includes(';') || texto.includes('\n')) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
}

export function Relatorios() {
  const [pedidos, setPedidos] = useState([]);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [filtroEstado, setFiltroEstado] = useState('');
  const [filtroPrioridade, setFiltroPrioridade] = useState('');
  const carregouInicialRef = useRef(false);

  async function buscarDados() {
    if (!carregouInicialRef.current) {
      setCarregando(true);
    }
    try {
      const lista = await listarPedidos();
      setPedidos(Array.isArray(lista) ? lista : []);
      setErro('');
      carregouInicialRef.current = true;
    } catch (e) {
      if (!carregouInicialRef.current) {
        setErro(
          e instanceof ApiError
            ? (e.mensagens[0] ?? 'Erro ao carregar dados do relatório.')
            : 'Não foi possível conectar ao servidor. Tente novamente.'
        );
      }
    } finally {
      setCarregando(false);
    }
  }

  const { ultimaAtualizacao, atualizando, atualizarAgora } = usePolling(buscarDados, 30000);

  const pedidosFiltrados = useMemo(() => {
    return pedidos.filter((p) => {
      if (filtroEstado && p.estado !== filtroEstado) return false;
      if (filtroPrioridade && p.prioridade !== filtroPrioridade) return false;
      return true;
    });
  }, [pedidos, filtroEstado, filtroPrioridade]);

  const resumo = useMemo(() => {
    const total = pedidosFiltrados.length;
    const porEstado = {};
    const porMaterial = {};
    let semCadista = 0;
    let finalizados = 0;

    for (const p of pedidosFiltrados) {
      const estado = p.estado || 'SEM_ESTADO';
      porEstado[estado] = (porEstado[estado] || 0) + 1;

      const mat = p.material || 'Não informado';
      porMaterial[mat] = (porMaterial[mat] || 0) + 1;

      if (p.cadistaId == null) semCadista += 1;
      if (p.estado === 'FINALIZADO') finalizados += 1;
    }

    const rankingMateriais = Object.entries(porMaterial)
      .map(([material, quantidade]) => ({ material, quantidade }))
      .sort((a, b) => b.quantidade - a.quantidade);

    return {
      total,
      porEstado,
      rankingMateriais,
      semCadista,
      finalizados,
    };
  }, [pedidosFiltrados]);

  function exportarCsv() {
    const cabecalho = [
      'ID',
      'Paciente',
      'Tipo Protese',
      'Material',
      'Cor',
      'Estado',
      'Prioridade',
      'Prazo Entrega',
      'Cadista ID',
    ];
    const linhas = pedidosFiltrados.map((p) => [
      p.id ?? '',
      p.nomePaciente ?? '',
      p.tipoProtese ?? '',
      p.material ?? '',
      p.cor ?? '',
      p.estado ?? '',
      p.prioridade ?? '',
      p.prazoEntrega ?? '',
      p.cadistaId ?? '',
    ].map(escaparCsv).join(';'));

    const conteudo = [cabecalho.map(escaparCsv).join(';'), ...linhas].join('\n');
    const blob = new Blob([`\uFEFF${conteudo}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'relatorio-pedidos-facilitilab.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Relatórios</h1>
          <p className="text-sm text-muted mt-1">
            Indicadores consolidados de produção, estados e exportação CSV
          </p>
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
          >
            <RefreshCw className={`w-4 h-4 ${atualizando ? 'animate-spin' : ''}`} />
            <span>Atualizar</span>
          </button>
          <button
            type="button"
            onClick={exportarCsv}
            disabled={carregando || Boolean(erro) || pedidosFiltrados.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent-strong text-white font-medium rounded-lg text-sm transition shadow-card disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>Exportar CSV</span>
          </button>
        </div>
      </div>

      {carregando ? (
        <Card>
          <div className="flex items-center justify-center gap-2 py-12 text-muted">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm">Carregando dados do relatório…</span>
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
          <Card titulo="Filtros do relatório">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value)}
                aria-label="Filtrar por estado"
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg text-sm text-ink focus:outline-none focus:border-accent"
              >
                <option value="">Todos os estados</option>
                {Object.keys(ESTADOS).map((chave) => (
                  <option key={chave} value={chave}>
                    {labelDe(ESTADOS, chave)}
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
                {Object.keys(PRIORIDADES).map((chave) => (
                  <option key={chave} value={chave}>
                    {labelDe(PRIORIDADES, chave)}
                  </option>
                ))}
              </select>

              {(filtroEstado || filtroPrioridade) && (
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setFiltroEstado('');
                      setFiltroPrioridade('');
                    }}
                    className="text-xs font-medium text-accent hover:underline"
                  >
                    Limpar filtros
                  </button>
                </div>
              )}
            </div>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card>
              <p className="text-xs text-muted">Total de pedidos no recorte</p>
              <p className="text-2xl font-bold text-ink mt-1">{resumo.total}</p>
            </Card>
            <Card>
              <p className="text-xs text-muted">Finalizados</p>
              <p className="text-2xl font-bold text-ink mt-1">{resumo.finalizados}</p>
            </Card>
            <Card>
              <p className="text-xs text-muted">Sem cadista atribuído</p>
              <p className="text-2xl font-bold text-ink mt-1">{resumo.semCadista}</p>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card titulo="Distribuição por estado">
              {Object.keys(resumo.porEstado).length === 0 ? (
                <p className="text-sm text-muted py-4">Nenhum pedido no recorte atual.</p>
              ) : (
                <div className="space-y-2.5">
                  {Object.entries(resumo.porEstado).map(([estado, qtd]) => (
                    <div key={estado} className="flex items-center justify-between gap-3 py-1.5 border-b border-line last:border-b-0">
                      <EstadoBadge estado={estado} />
                      <span className="text-sm font-semibold text-ink">{qtd}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card titulo="Volume por material">
              {resumo.rankingMateriais.length === 0 ? (
                <p className="text-sm text-muted py-4">Nenhum material encontrado.</p>
              ) : (
                <div className="space-y-2.5">
                  {resumo.rankingMateriais.map((item) => (
                    <div key={item.material} className="flex items-center justify-between gap-3 py-1.5 border-b border-line last:border-b-0">
                      <span className="text-sm text-ink">{item.material}</span>
                      <span className="text-sm font-semibold text-ink">{item.quantidade}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <Card titulo="Detalhamento para conferência">
            {pedidosFiltrados.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted flex flex-col items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                <span>Nenhum registro disponível para o filtro selecionado.</span>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-line text-xs text-muted">
                      <th className="py-2 pr-3">Nº</th>
                      <th className="py-2 px-3">Paciente</th>
                      <th className="py-2 px-3">Material</th>
                      <th className="py-2 px-3">Estado</th>
                      <th className="py-2 px-3">Prioridade</th>
                      <th className="py-2 pl-3 text-right">Detalhe</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {pedidosFiltrados.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 pr-3 font-medium text-ink">#{p.id}</td>
                        <td className="py-2.5 px-3 text-ink">{p.nomePaciente || '—'}</td>
                        <td className="py-2.5 px-3 text-ink">{p.material || '—'}</td>
                        <td className="py-2.5 px-3"><EstadoBadge estado={p.estado} /></td>
                        <td className="py-2.5 px-3"><PrioridadeBadge prioridade={p.prioridade} /></td>
                        <td className="py-2.5 pl-3 text-right">
                          <Link to={`/app/pedidos/${p.id}`} className="text-accent font-medium hover:underline">
                            Abrir
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}