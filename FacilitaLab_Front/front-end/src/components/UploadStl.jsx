import { useEffect, useRef, useState } from 'react';
import { Upload, FileBox, Download, Loader2, AlertCircle, X } from 'lucide-react';
import {
  listarArquivosPedido,
  enviarArquivoPedido,
  baixarArquivoPedido,
} from '../services/pedidoService';
import { ApiError } from '../services/api';
import { TIPOS_ARQUIVO, labelDe, badgeDe } from '../constants/enums';
import { formatarDataHora } from '../utils/formatadores';
import { useToast } from './Toast';

function formatarBytes(bytes) {
  if (!bytes) return '0 B';
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function validarArquivoStl(arquivo) {
  if (!arquivo) return 'Selecione um arquivo.';
  if (!arquivo.name.toLowerCase().endsWith('.stl')) return 'Somente arquivos .stl são aceitos.';
  if (arquivo.size > 100 * 1024 * 1024) return 'O arquivo excede o limite de 100 MB.';
  return '';
}

export function UploadStl({ pedidoId, modo = 'criar', podeEnviar = true, onArquivoEnviado }) {
  const toast = useToast();
  const inputRef = useRef(null);

  const [arquivo, setArquivo] = useState(null);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const [arquivos, setArquivos] = useState([]);
  const [carregando, setCarregando] = useState(modo !== 'criar');
  const [erroLista, setErroLista] = useState('');

  const ehLista = modo !== 'criar';

  useEffect(() => {
    if (!ehLista || !pedidoId) return;
    let cancelado = false;
    (async () => {
      try {
        const lista = await listarArquivosPedido(pedidoId);
        if (!cancelado) setArquivos(Array.isArray(lista) ? lista : []);
      } catch (err) {
        if (!cancelado) {
          setErroLista(err instanceof ApiError ? err.mensagens[0] : 'Erro ao carregar arquivos.');
        }
      } finally {
        if (!cancelado) setCarregando(false);
      }
    })();
    return () => { cancelado = true; };
  }, [ehLista, pedidoId]);

  async function recarregar() {
    if (!pedidoId) return;
    setCarregando(true);
    setErroLista('');
    try {
      const lista = await listarArquivosPedido(pedidoId);
      setArquivos(Array.isArray(lista) ? lista : []);
    } catch (err) {
      setErroLista(err instanceof ApiError ? err.mensagens[0] : 'Erro ao carregar arquivos.');
    } finally {
      setCarregando(false);
    }
  }

  function selecionar(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    const err = validarArquivoStl(f);
    if (err) {
      setErro(err);
      setArquivo(null);
      if (modo === 'criar') onArquivoEnviado?.(null);
      return;
    }
    setErro('');
    setArquivo(f);
    if (modo === 'criar') onArquivoEnviado?.(f);
  }

  function remover() {
    setArquivo(null);
    setErro('');
    if (inputRef.current) inputRef.current.value = '';
    if (modo === 'criar') onArquivoEnviado?.(null);
  }

  async function enviar() {
    if (!arquivo) return;
    setEnviando(true);
    setErro('');
    try {
      if (modo === 'criar') {
        onArquivoEnviado?.(arquivo);
      } else {
        await enviarArquivoPedido(pedidoId, arquivo);
        toast.sucesso('Arquivo enviado com sucesso.');
        remover();
        await recarregar();
        onArquivoEnviado?.();
      }
    } catch (err) {
      setErro(err instanceof ApiError ? err.mensagens[0] : 'Erro ao enviar arquivo.');
    } finally {
      setEnviando(false);
    }
  }

  async function baixar(arquivoId, nomeOriginal) {
    try {
      const blob = await baixarArquivoPedido(pedidoId, arquivoId);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = nomeOriginal;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.erro(err instanceof ApiError ? err.mensagens[0] : 'Erro ao baixar arquivo.');
    }
  }

  return (
    <div className="space-y-4">
      {podeEnviar && (
        <div className="border-2 border-dashed border-line rounded-xl p-6 bg-input text-center">
          <input
            ref={inputRef}
            type="file"
            accept=".stl"
            onChange={selecionar}
            className="hidden"
            id="upload-stl-input"
          />
          {!arquivo ? (
            <label htmlFor="upload-stl-input" className="cursor-pointer flex flex-col items-center gap-2">
              <Upload className="w-8 h-8 text-muted" />
              <p className="text-sm text-ink font-medium">Clique para selecionar um arquivo .stl</p>
              <p className="text-xs text-muted">Máximo 100 MB</p>
            </label>
          ) : (
            <div className="flex items-center justify-between gap-3 text-left">
              <div className="flex items-center gap-2 min-w-0">
                <FileBox className="w-5 h-5 text-accent shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm text-ink truncate">{arquivo.name}</p>
                  <p className="text-xs text-muted">{formatarBytes(arquivo.size)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {modo === 'criar' ? (
                  <button type="button" onClick={remover} className="rounded-lg p-1.5 text-muted hover:bg-canvas hover:text-danger">
                    <X className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={enviar}
                    disabled={enviando}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-accent hover:bg-accent-strong disabled:opacity-60 text-white rounded-lg text-xs font-medium"
                  >
                    {enviando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    Enviar
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {erro && (
        <p className="text-xs text-danger flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5" /> {erro}
        </p>
      )}

      {ehLista && (
        <div>
          <h4 className="text-sm font-semibold text-ink mb-2">Versões enviadas</h4>
          {carregando ? (
            <div className="flex items-center gap-2 py-4 text-muted text-sm">
              <Loader2 className="w-4 h-4 animate-spin" /> Carregando…
            </div>
          ) : erroLista ? (
            <p className="text-sm text-danger">{erroLista}</p>
          ) : arquivos.length === 0 ? (
            <p className="text-sm text-muted py-4">Nenhum arquivo enviado ainda.</p>
          ) : (
            <ul className="space-y-2">
              {arquivos.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 p-3 bg-card border border-line rounded-lg">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${badgeDe(TIPOS_ARQUIVO, a.tipo)}`}>
                        {labelDe(TIPOS_ARQUIVO, a.tipo)} v{a.versao}
                      </span>
                      <span className="text-sm text-ink truncate">{a.nomeOriginal}</span>
                    </div>
                    <p className="text-xs text-muted mt-0.5">
                      {formatarBytes(a.tamanhoBytes)} · {a.nomeAutor} · {formatarDataHora(a.dataEnvio)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => baixar(a.id, a.nomeOriginal)}
                    className="rounded-lg p-2 text-muted hover:bg-accent-soft hover:text-accent"
                    title="Baixar"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}