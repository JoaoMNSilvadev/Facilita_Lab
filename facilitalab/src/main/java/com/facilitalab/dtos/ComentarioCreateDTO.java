package com.facilitalab.dtos;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class ComentarioCreateDTO {

    @NotBlank(message = "O comentário não pode ser vazio")
    @Size(max = 1000, message = "O comentário deve ter no máximo 1000 caracteres")
    private String texto;
}