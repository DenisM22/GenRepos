package backend.controllers;

import backend.dto.AiTranscriptionResponse;
import backend.services.AiTranscriptionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/document/ai")
@RequiredArgsConstructor
@Slf4j
public class DocumentAiController {

    private final AiTranscriptionService aiTranscriptionService;

    @PostMapping(value = "/transcribe", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AiTranscriptionResponse> transcribeDocument(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "type", defaultValue = "metric") String type) throws IOException {

        if (file.isEmpty()) {
            return ResponseEntity.badRequest().body(AiTranscriptionResponse.builder()
                    .text("Файл не был загружен")
                    .documentType(type)
                    .build());
        }

        String transcribedText = aiTranscriptionService.transcribe(file.getBytes(), type);

        return ResponseEntity.ok(AiTranscriptionResponse.builder()
                .text(transcribedText)
                .documentType(type)
                .build());
    }

    @PostMapping(value = "/stream", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<StreamingResponseBody> streamTranscribeDocument(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "type", defaultValue = "metric") String type) throws IOException {

        if (file.isEmpty()) {
            return ResponseEntity.badRequest().body(outputStream -> {
                outputStream.write("Ошибка: Файл не был загружен".getBytes(StandardCharsets.UTF_8));
                outputStream.flush();
            });
        }

        byte[] imageBytes = file.getBytes();

        StreamingResponseBody responseBody = outputStream -> {
            try {
                aiTranscriptionService.streamTranscribe(imageBytes, type)
                        .doOnNext(chunk -> {
                            try {
                                outputStream.write(chunk.getBytes(StandardCharsets.UTF_8));
                                outputStream.flush(); // Принудительно выталкиваем чанк в сокет сразу
                            } catch (IOException e) {
                                log.debug("Client closed stream connection: {}", e.getMessage());
                            }
                        })
                        .blockLast();
            } catch (Exception e) {
                log.error("Streaming error: {}", e.getMessage(), e);
                try {
                    outputStream.write(("\nОшибка при генерации: " + e.getMessage()).getBytes(StandardCharsets.UTF_8));
                    outputStream.flush();
                } catch (IOException ignored) {}
            }
        };

        return ResponseEntity.ok()
                .contentType(MediaType.TEXT_PLAIN)
                .header("Cache-Control", "no-cache, no-transform")
                .header("Connection", "keep-alive")
                .header("X-Accel-Buffering", "no")
                .body(responseBody);
    }
}
