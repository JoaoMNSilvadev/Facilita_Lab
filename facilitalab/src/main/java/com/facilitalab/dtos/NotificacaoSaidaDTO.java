package com.facilitalab.dtos;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class NotificacaoSaidaDTO {
    private Long id;
    private Long pedidoId;
    private Long comentarioId;
    private String nomeAutor;
    private String trecho;
    private boolean lida;
    private LocalDateTime dataCriacao;
}