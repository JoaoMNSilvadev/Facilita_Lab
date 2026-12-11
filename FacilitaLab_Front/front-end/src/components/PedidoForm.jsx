import { forwardRef, useImperativeHandle, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import { TIPOS_PROTESE, MATERIAIS, PRIORIDADES, listaDe } from '../constants/enums';
import { Card } from './Card';
import { Campo } from './Campo';

const PACIENTE_MAX = 100;
const COR_MAX = 50;
const OBS_MAX = 500;

function amanha() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dia}`;
}

function validarNomePaciente(v) {
  if (v && v.length > PACIENTE_MAX) {
    return `Nome do paciente deve ter no máximo ${PACIENTE_MAX} caracteres.`;
  }
  return '';
}

function validarCor(v) {
  if (!v.trim()) return 'Informe a cor/shade.';
  if (v.length > COR_MAX) return `Cor deve ter no máximo ${COR_MAX} caracteres.`;
  return '';
}

function validarTipo(v) {
  if (!v) return 'Selecione o tipo de prótese.';
  return '';
}

function validarMaterial(v) {
  if (!v) return 'Selecione o material.';
  return '';
}

function validarPrazo(v) {
  if (!v) return 'Informe o prazo de entrega.';
  const data = new Date(v + 'T00:00:00');
  if (Number.isNaN(data.getTime())) return 'Data inválida.';
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  if (data.getTime() <= hoje.getTime()) return 'O prazo deve ser uma data futura (a partir de amanhã).';
  return '';
}

function validarObservacoes(v) {
  if (v && v.length > OBS_MAX) return `Observações devem ter no máximo ${OBS_MAX} caracteres.`;
  return '';
}

function validarPrioridade(v) {
  if (!v) return 'Selecione a prioridade.';
  return '';
}

function validarDentista(v) {
  if (!v) return 'Selecione o dentista.';
  return '';
}

export const PedidoForm = forwardRef(function PedidoForm({
  modo,
  valoresIniciais,
  perfilLogado,
  dentistas,
  enviando,
  erroGeral,
  arquivoSlot,
  arquivoErro,
  onSubmit,
  titulo,
  subtitulo,
  voltarPara,
  textoVoltar,
  textoBotao,
  textoEnviando,
}, ref) {
  const [form, setForm] = useState({
    nomePaciente: '',
    ...valoresIniciais,
  });
  const [erros, setErros] = useState({});

  useImperativeHandle(ref, () => ({
    setErros: (novos) => setErros(novos || {}),
    limparErros: () => setErros({}),
  }), []);

  const podeEditarPrioridade = perfilLogado === 'RECEPCAO' || perfilLogado === 'GESTOR';
  const podeTrocarDentista = perfilLogado === 'RECEPCAO' || perfilLogado === 'GESTOR';

  function setCampo(chave, valor) {
    setForm((f) => ({ ...f, [chave]: valor }));
    if (erros[chave]) {
      setErros((e) => {
        const copia = { ...e };
        delete copia[chave];
        return copia;
      });
    }
  }

  function handleChange(chave) {
    return (e) => setCampo(chave, e.target.value);
  }

  function validarTudo() {
    const validacoes = {
      nomePaciente: validarNomePaciente(form.nomePaciente),
      cor: validarCor(form.cor),
      tipoProtese: validarTipo(form.tipoProtese),
      material: validarMaterial(form.material),
      prazoEntrega: validarPrazo(form.prazoEntrega),
      observacoes: validarObservacoes(form.observacoes),
    };
    if (podeEditarPrioridade) validacoes.prioridade = validarPrioridade(form.prioridade);
    if (podeTrocarDentista) validacoes.dentistaId = validarDentista(form.dentistaId);
    const novos = {};
    for (const [k, v] of Object.entries(validacoes)) {
      if (v) novos[k] = v;
    }
    setErros(novos);
    return Object.keys(novos).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validarTudo()) return;
    const body = {
      nomePaciente: (form.nomePaciente || '').trim() || null,
      cor: form.cor.trim(),
      tipoProtese: form.tipoProtese,
      material: form.material,
      prioridade: form.prioridade || 'NORMAL',
      prazoEntrega: form.prazoEntrega,
      observacoes: (form.observacoes || '').trim() || null,
      dentistaId: Number(form.dentistaId),
    };
    await onSubmit(body);
  }

  const opcoesTipo = listaDe(TIPOS_PROTESE).map((t) => ({ valor: t.valor, rotulo: t.label }));
  const opcoesMaterial = listaDe(MATERIAIS).map((m) => ({ valor: m.valor, rotulo: m.label }));
  const opcoesPrioridade = listaDe(PRIORIDADES).map((p) => ({ valor: p.valor, rotulo: p.label }));
  const opcoesDentista = (dentistas || []).map((d) => ({ valor: String(d.id), rotulo: d.nome }));

  return (
    <div className="space-y-6">
      <div>
        <Link to={voltarPara} className="inline-flex items-center gap-1 text-sm text-muted hover:text-accent transition-colors mb-2">
          <ArrowLeft className="w-4 h-4" /> {textoVoltar || 'Voltar'}
        </Link>
        <h1 className="text-2xl font-bold text-ink">{titulo}</h1>
        <p className="text-sm text-muted mt-1">{subtitulo}</p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <h2 className="text-base font-semibold text-ink mb-4">Dados do pedido</h2>

            {erroGeral && (
              <div className="mb-4 px-4 py-2.5 rounded-lg bg-danger-soft border border-danger-line text-danger text-sm">
                {erroGeral}
              </div>
            )}

            <div className="space-y-5">
              <Campo
                label="Nome do paciente"
                value={form.nomePaciente || ''}
                onChange={handleChange('nomePaciente')}
                erro={erros.nomePaciente}
                placeholder="Ex.: Maria Silva"
                maxLength={PACIENTE_MAX}
                autoFocus
              />

              <div className="grid gap-5 sm:grid-cols-2">
                <Campo
                  label="Cor / Shade"
                  obrigatorio
                  value={form.cor}
                  onChange={handleChange('cor')}
                  erro={erros.cor}
                  placeholder="Ex.: A2"
                  maxLength={COR_MAX}
                />
                <Campo
                  label="Prazo de entrega"
                  tipo="date"
                  obrigatorio
                  value={form.prazoEntrega}
                  onChange={handleChange('prazoEntrega')}
                  erro={erros.prazoEntrega}
                  min={amanha()}
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Campo
                  label="Tipo de prótese"
                  tipo="select"
                  obrigatorio
                  value={form.tipoProtese}
                  onChange={handleChange('tipoProtese')}
                  erro={erros.tipoProtese}
                  placeholder="Selecione um tipo"
                  opcoes={opcoesTipo}
                />
                <Campo
                  label="Material"
                  tipo="select"
                  obrigatorio
                  value={form.material}
                  onChange={handleChange('material')}
                  erro={erros.material}
                  placeholder="Selecione um material"
                  opcoes={opcoesMaterial}
                />
              </div>

              {podeEditarPrioridade && (
                <Campo
                  label="Prioridade"
                  tipo="select"
                  obrigatorio
                  value={form.prioridade}
                  onChange={handleChange('prioridade')}
                  erro={erros.prioridade}
                  placeholder="Selecione a prioridade"
                  opcoes={opcoesPrioridade}
                />
              )}

              {podeTrocarDentista && (
                <Campo
                  label="Dentista"
                  tipo="select"
                  obrigatorio
                  value={String(form.dentistaId || '')}
                  onChange={handleChange('dentistaId')}
                  erro={erros.dentistaId}
                  placeholder="Selecione o dentista"
                  opcoes={opcoesDentista}
                />
              )}

              <Campo
                label="Observações"
                tipo="textarea"
                value={form.observacoes}
                onChange={handleChange('observacoes')}
                erro={erros.observacoes}
                placeholder="Detalhes adicionais sobre o pedido (opcional)"
                maxLength={OBS_MAX}
                linhas={4}
              />
            </div>

            {modo === 'editar' && (
              <p className="text-xs text-muted mt-4 pt-4 border-t border-line">
                A edição não altera o estado do pedido.
              </p>
            )}
          </Card>

          {arquivoSlot && (
            <Card>
              <h2 className="text-base font-semibold text-ink mb-4">Arquivo STL</h2>
              {arquivoSlot}
              {arquivoErro && (
                <p className="text-xs text-danger mt-2">{arquivoErro}</p>
              )}
              <p className="text-xs text-muted mt-3">
                {modo === 'criar'
                  ? 'O scan é obrigatório para enviar o pedido à triagem. Formato aceito: .stl (até 100 MB).'
                  : 'Envie uma nova versão do arquivo .stl quando necessário (máx 100 MB).'}
              </p>
            </Card>
          )}
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 mt-6">
          <Link
            to={voltarPara}
            className="px-4 py-2.5 rounded-lg text-ink border border-line hover:bg-canvas text-sm font-medium text-center"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={enviando}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-accent hover:bg-accent-strong disabled:opacity-60 disabled:cursor-not-allowed text-white font-medium rounded-lg text-sm transition shadow-card"
          >
            {enviando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {enviando ? (textoEnviando || 'Salvando…') : (textoBotao || 'Salvar')}
          </button>
        </div>
      </form>
    </div>
  );
});