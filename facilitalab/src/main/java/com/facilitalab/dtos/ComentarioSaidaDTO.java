package com.facilitalab.dtos;

import java.time.LocalDateTime;

import com.facilitalab.models.PerfilEnum;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ComentarioSaidaDTO {
    private Long id;
    private String nomeAutor;
    private PerfilEnum perfilAutor;
    private String texto;
    private LocalDateTime dataHora;
}