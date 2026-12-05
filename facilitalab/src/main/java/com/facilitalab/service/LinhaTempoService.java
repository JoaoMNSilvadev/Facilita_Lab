package com.facilitalab.service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import com.facilitalab.dtos.EventoLinhaTempoDTO;
import com.facilitalab.exception.AcessoNegadoException;
import com.facilitalab.models.Pedido;
import com.facilitalab.models.PerfilEnum;
import com.facilitalab.models.TipoEventoEnum;
import com.facilitalab.models.Usuario;
import com.facilitalab.repository.ArquivoPedidoRepository;
import com.facilitalab.repository.ComentarioPedidoRepository;
import com.facilitalab.repository.EdicaoPedidoRepository;
import com.facilitalab.repository.HistoricoPedidoRepository;
import com.facilitalab.repository.PedidoRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class LinhaTempoService {

    private final PedidoRepository pedidoRepository;
    private final HistoricoPedidoRepository historicoRepository;
    private final ArquivoPedidoRepository arquivoRepository;
    private final ComentarioPedidoRepository comentarioRepository;
    private final EdicaoPedidoRepository edicaoRepository;

    private Usuario autenticado() {
        return (Usuario) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
    }

    private void verificarAcesso(Pedido pedido, Usuario usuario) {
        if (usuario.getPerfil() == PerfilEnum.DENTISTA
                && !pedido.getDentista().getId().equals(usuario.getId())) {
            throw new AcessoNegadoException();
        }
        if (usuario.getPerfil() == PerfilEnum.CADISTA
                && pedido.getCadista() != null
                && !pedido.getCadista().getId().equals(usuario.getId())) {
            throw new AcessoNegadoException();
        }
    }

    public List<EventoLinhaTempoDTO> montar(Long pedidoId) {
        Pedido pedido = pedidoRepository.findById(pedidoId)
                .orElseThrow(() -> new RuntimeException("Pedido não encontrado"));
        verificarAcesso(pedido, autenticado());

        List<EventoLinhaTempoDTO> eventos = new ArrayList<>();

        historicoRepository.findByPedidoIdOrderByDataHoraAsc(pedidoId).forEach(h -> {
            if (h.getEstadoAnterior() == null) {
                eventos.add(new EventoLinhaTempoDTO(h.getDataHora(), TipoEventoEnum.CRIACAO,
                        "Pedido criado (" + h.getEstadoNovo() + ")",
                        h.getUsuario().getNome(), h.getPerfil()));
            } else {
                String descricao = h.getEstadoAnterior() + " -> " + h.getEstadoNovo();
                if (h.getObservacao() != null) {
                    descricao += " | " + h.getObservacao();
                }
                eventos.add(new EventoLinhaTempoDTO(h.getDataHora(), TipoEventoEnum.MUDANCA_ESTADO,
                        descricao, h.getUsuario().getNome(), h.getPerfil()));
            }
        });

        arquivoRepository.findByPedidoIdOrderByDataEnvioAsc(pedidoId).forEach(a ->
                eventos.add(new EventoLinhaTempoDTO(a.getDataEnvio(), TipoEventoEnum.UPLOAD,
                        a.getTipo() + " v" + a.getVersao() + ": " + a.getNomeOriginal(),
                        a.getEnviadoPor().getNome(), a.getEnviadoPor().getPerfil())));

        comentarioRepository.findByPedidoIdOrderByDataHoraAsc(pedidoId).forEach(c ->
                eventos.add(new EventoLinhaTempoDTO(c.getDataHora(), TipoEventoEnum.COMENTARIO,
                        c.getTexto(), c.getAutor().getNome(), c.getPerfilAutor())));

        edicaoRepository.findByPedidoIdOrderByDataHoraAsc(pedidoId).forEach(e ->
                eventos.add(new EventoLinhaTempoDTO(e.getDataHora(), TipoEventoEnum.EDICAO,
                        e.getAlteracoes(), e.getUsuario().getNome(), e.getPerfil())));

        eventos.sort(Comparator.comparing(EventoLinhaTempoDTO::getDataHora)
                .thenComparing(EventoLinhaTempoDTO::getTipo));
        return eventos;
    }
}