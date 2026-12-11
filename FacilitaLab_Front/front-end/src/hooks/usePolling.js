import { useCallback, useEffect, useRef, useState } from 'react';

export function usePolling(buscar, intervaloMs = 30000) {
  const [ultimaAtualizacao, setUltimaAtualizacao] = useState(null);
  const [atualizando, setAtualizando] = useState(false);
  const buscarRef = useRef(buscar);

  useEffect(() => {
    buscarRef.current = buscar;
  }, [buscar]);

  useEffect(() => {
    let ativo = true;
    let timeoutId;

    async function rodar() {
      try {
        await buscarRef.current();
        if (ativo) setUltimaAtualizacao(new Date());
      } catch (e) {
        void e;
      } finally {
        if (ativo) timeoutId = setTimeout(rodar, intervaloMs);
      }
    }

    function onVisibility() {
      if (document.hidden) {
        clearTimeout(timeoutId);
      } else {
        clearTimeout(timeoutId);
        rodar();
      }
    }

    rodar();
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      ativo = false;
      clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [intervaloMs]);

  const atualizarAgora = useCallback(async () => {
    setAtualizando(true);
    try {
      await buscarRef.current();
      setUltimaAtualizacao(new Date());
    } finally {
      setAtualizando(false);
    }
  }, []);

  return { ultimaAtualizacao, atualizando, atualizarAgora };
}