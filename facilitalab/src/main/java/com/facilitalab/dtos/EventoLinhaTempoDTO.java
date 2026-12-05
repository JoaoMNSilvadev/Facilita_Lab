package com.facilitalab.dtos;

import java.time.LocalDateTime;

import com.facilitalab.models.PerfilEnum;
import com.facilitalab.models.TipoEventoEnum;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class EventoLinhaTempoDTO {
    private LocalDateTime dataHora;
    private TipoEventoEnum tipo;
    private String descricao;
    private String nomeAutor;
    private PerfilEnum perfilAutor;
}