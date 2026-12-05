package com.facilitalab.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.facilitalab.dtos.NotificacaoSaidaDTO;
import com.facilitalab.exception.AcessoNegadoException;
import com.facilitalab.service.NotificacaoService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/notificacoes")
@RequiredArgsConstructor
public class NotificacaoController {

    private final NotificacaoService notificacaoService;

    // GET /notificacoes  (padrão: só as não lidas; ?apenasNaoLidas=false traz todas)
    @GetMapping
    public ResponseEntity<List<NotificacaoSaidaDTO>> listar(
            @RequestParam(defaultValue = "true") boolean apenasNaoLidas) {
        return ResponseEntity.ok(notificacaoService.listarMinhas(apenasNaoLidas));
    }

    // PUT /notificacoes/{id}/lida
    @PutMapping("/{id}/lida")
    public ResponseEntity<NotificacaoSaidaDTO> marcarComoLida(@PathVariable Long id) {
        return ResponseEntity.ok(notificacaoService.marcarComoLida(id));
    }

    @ExceptionHandler(AcessoNegadoException.class)
    public ResponseEntity<Map<String, List<String>>> handleAcessoNegado(AcessoNegadoException ex) {
        return ResponseEntity.status(403).body(Map.of("errors", List.of("Acesso negado.")));
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<Map<String, List<String>>> handleNaoEncontrado(RuntimeException ex) {
        return ResponseEntity.status(404).body(Map.of("errors", List.of(ex.getMessage())));
    }
}