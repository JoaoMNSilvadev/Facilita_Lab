package com.facilitalab.models;

import java.time.LocalDateTime;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@Entity
@Table(name = "comentario_pedido")
public class ComentarioPedido {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "pedido_id", updatable = false)
    private Pedido pedido;

    @ManyToOne(optional = false)
    @JoinColumn(name = "autor_id", updatable = false)
    private Usuario autor;

    @Enumerated(EnumType.STRING)
    @Column(name = "perfil_autor", nullable = false, updatable = false)
    private PerfilEnum perfilAutor;

    @Column(name = "texto", nullable = false, length = 1000, updatable = false)
    private String texto;

    @Column(name = "data_hora", nullable = false, updatable = false)
    private LocalDateTime dataHora;

    public ComentarioPedido(Pedido pedido, Usuario autor, String texto) {
        this.pedido = pedido;
        this.autor = autor;
        this.perfilAutor = autor.getPerfil();
        this.texto = texto;
        this.dataHora = LocalDateTime.now();
    }
}