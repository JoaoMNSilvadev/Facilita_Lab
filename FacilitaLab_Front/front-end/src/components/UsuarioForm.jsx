import { forwardRef, useImperativeHandle, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import { PERFIS, listaDe } from '../constants/enums';
import { mascaraCPF, mascaraTelefone } from '../utils/formatadores';
import { Card } from './Card';
import { Campo } from './Campo';

const SENHA_MIN = 6;
const SENHA_MAX = 100;
const NOME_MIN = 3;
const NOME_MAX = 100;
const CRO_MAX = 20;

function apenasDigitos(s) {
  return String(s ?? '').replace(/\D/g, '');
}

function validarNome(v) {
  if (!v.trim()) return 'Nome é obrigatório.';
  if (v.trim().length < NOME_MIN) return `Nome deve ter no mínimo ${NOME_MIN} caracteres.`;
  if (v.length > NOME_MAX) return `Nome deve ter no máximo ${NOME_MAX} caracteres.`;
  return '';
}

function validarEmail(v) {
  if (!v.trim()) return 'E-mail é obrigatório.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'E-mail inválido.';
  return '';
}

function validarSenha(v, modo) {
  if (modo === 'editar' && !v) return '';
  if (!v) return 'Senha é obrigatória.';
  if (v.length < SENHA_MIN) return `Senha deve ter no mínimo ${SENHA_MIN} caracteres.`;
  if (v.length > SENHA_MAX) return `Senha deve ter no máximo ${SENHA_MAX} caracteres.`;
  return '';
}

function validarPerfil(v) {
  if (!v) return 'Selecione um perfil.';
  return '';
}

function validarCPF(v) {
  const d = apenasDigitos(v);
  if (!d) return 'CPF é obrigatório.';
  if (d.length !== 11) return 'CPF deve ter 11 dígitos.';
  return '';
}

function validarTelefone(v) {
  if (!v.trim()) return 'Telefone é obrigatório.';
  if (!/^[\d\s()\-+]{8,20}$/.test(v)) return 'Telefone inválido.';
  return '';
}

function validarCRO(v, perfil) {
  if (perfil !== 'DENTISTA') return '';
  if (!v.trim()) return 'CRO é obrigatório para dentista.';
  if (v.length > CRO_MAX) return `CRO deve ter no máximo ${CRO_MAX} caracteres.`;
  return '';
}

export const UsuarioForm = forwardRef(function UsuarioForm({
  modo,
  valoresIniciais,
  enviando,
  erroGeral,
  onSubmit,
  titulo,
  subtitulo,
  voltarPara,
  textoBotao,
  textoEnviando,
}, ref) {
  const [form, setForm] = useState(valoresIniciais);
  const [erros, setErros] = useState({});

  useImperativeHandle(ref, () => ({
    setErros: (novos) => setErros(novos || {}),
    limparErros: () => setErros({}),
  }), []);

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

  function handleCpf(e) {
    setCampo('cpf', mascaraCPF(e.target.value));
  }

  function handleTelefone(e) {
    setCampo('telefone', mascaraTelefone(e.target.value));
  }

  function handlePerfil(e) {
    const perfil = e.target.value;
    setForm((f) => ({ ...f, perfil, cro: perfil === 'DENTISTA' ? f.cro : '' }));
    setErros((er) => {
      const copia = { ...er };
      delete copia.perfil;
      delete copia.cro;
      return copia;
    });
  }

  function validarTudo() {
    const validacoes = {
      nome: validarNome(form.nome),
      email: validarEmail(form.email),
      senha: validarSenha(form.senha, modo),
      perfil: validarPerfil(form.perfil),
      cpf: validarCPF(form.cpf),
      telefone: validarTelefone(form.telefone),
      cro: validarCRO(form.cro, form.perfil),
    };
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
      nome: form.nome.trim(),
      email: form.email.trim(),
      senha: form.senha,
      perfil: form.perfil,
      cpf: form.cpf,
      telefone: form.telefone,
    };
    if (form.perfil === 'DENTISTA') body.cro = form.cro.trim();
    if (modo === 'editar' && !body.senha) delete body.senha;
    await onSubmit(body);
  }

  const ehDentista = form.perfil === 'DENTISTA';
  const opcoesPerfil = listaDe(PERFIS).map((p) => ({ valor: p.valor, rotulo: p.label }));
  const senhaLabel = modo === 'criar' ? 'Senha' : 'Nova senha';
  const senhaObrigatoria = modo === 'criar';
  const senhaPlaceholder = modo === 'criar' ? 'Mínimo 6 caracteres' : 'Deixe vazio para manter a atual';

  return (
    <div className="space-y-6">
      <div>
        <Link to={voltarPara} className="inline-flex items-center gap-1 text-sm text-muted hover:text-accent transition-colors mb-2">
          <ArrowLeft className="w-4 h-4" /> Voltar para usuários
        </Link>
        <h1 className="text-2xl font-bold text-ink">{titulo}</h1>
        <p className="text-sm text-muted mt-1">{subtitulo}</p>
      </div>

      <Card>
        {erroGeral && (
          <div className="mb-4 px-4 py-2.5 rounded-lg bg-danger-soft border border-danger-line text-danger text-sm">
            {erroGeral}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <Campo
            label="Nome completo"
            obrigatorio
            value={form.nome}
            onChange={handleChange('nome')}
            erro={erros.nome}
            placeholder="Ex.: Maria Santos"
            maxLength={NOME_MAX}
            autoFocus
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <Campo
              label="E-mail"
              tipo="email"
              obrigatorio
              value={form.email}
              onChange={handleChange('email')}
              erro={erros.email}
              placeholder="seu@email.com"
            />
            <Campo
              label={senhaLabel}
              tipo="password"
              obrigatorio={senhaObrigatoria}
              value={form.senha}
              onChange={handleChange('senha')}
              erro={erros.senha}
              placeholder={senhaPlaceholder}
              maxLength={SENHA_MAX}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Campo
              label="Perfil"
              tipo="select"
              obrigatorio
              value={form.perfil}
              onChange={handlePerfil}
              erro={erros.perfil}
              placeholder="Selecione um perfil"
              opcoes={opcoesPerfil}
            />
            {ehDentista && (
              <Campo
                label="CRO"
                obrigatorio
                value={form.cro}
                onChange={handleChange('cro')}
                erro={erros.cro}
                placeholder="Ex.: 12345"
                maxLength={CRO_MAX}
              />
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Campo
              label="CPF"
              obrigatorio
              value={form.cpf}
              onChange={handleCpf}
              erro={erros.cpf}
              placeholder="000.000.000-00"
              maxLength={14}
            />
            <Campo
              label="Telefone"
              obrigatorio
              value={form.telefone}
              onChange={handleTelefone}
              erro={erros.telefone}
              placeholder="(00) 00000-0000"
              maxLength={15}
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-4 border-t border-line">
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
              {enviando ? (textoEnviando ?? 'Salvando…') : (textoBotao ?? 'Salvar')}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
});