package com.taskflow.taskpro.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.taskflow.taskpro.model.Task;
import com.taskflow.taskpro.model.User;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;

/** Sends only skills and task text, never employee usernames, names, designations, or email addresses. */
@Component
public class SemanticRankingClient {
    public record Ranking(Map<Long, Double> scores, String model, boolean degraded) {}
    private final String serviceUrl;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public SemanticRankingClient(@Value("${assignment.semantic-service-url:}") String serviceUrl,
                                 ObjectMapper objectMapper) {
        this.serviceUrl = serviceUrl == null ? "" : serviceUrl.trim();
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofMillis(500)).build();
    }

    public Optional<Ranking> rank(Task task, List<User> eligibleUsers) {
        if (serviceUrl.isBlank() || eligibleUsers.isEmpty()) return Optional.empty();
        try {
            String taskText = String.join(". ", nonBlank(task.getTitle(), task.getDescription(), task.getRequiredSkills()));
            List<Map<String, Object>> candidates = new ArrayList<>();
            for (User user : eligibleUsers) {
                Map<String, Object> candidate = new LinkedHashMap<>();
                candidate.put("id", String.valueOf(user.getId()));
                candidate.put("skills", splitSkills(user.getSkills()));
                candidates.add(candidate);
            }
            byte[] payload = objectMapper.writeValueAsBytes(Map.of("task", taskText, "candidates", candidates));
            HttpRequest request = HttpRequest.newBuilder(URI.create(serviceUrl + "/rank"))
                    .timeout(Duration.ofSeconds(2)).header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofByteArray(payload)).build();
            HttpResponse<byte[]> response = httpClient.send(request, HttpResponse.BodyHandlers.ofByteArray());
            if (response.statusCode() != 200) return Optional.empty();
            Map<?, ?> body = objectMapper.readValue(response.body(), Map.class);
            Object rankings = body.get("rankings");
            if (!(rankings instanceof List<?> rows)) return Optional.empty();
            Map<Long, Double> scores = new HashMap<>();
            for (Object row : rows) {
                if (row instanceof Map<?, ?> values && values.get("id") != null && values.get("score") instanceof Number score) {
                    scores.put(Long.parseLong(values.get("id").toString()), score.doubleValue());
                }
            }
            if (scores.size() != eligibleUsers.size()) return Optional.empty();
            return Optional.of(new Ranking(scores, Objects.toString(body.get("model"), "unknown"),
                    Boolean.TRUE.equals(body.get("degraded"))));
        } catch (Exception ignored) {
            return Optional.empty();
        }
    }

    private List<String> splitSkills(String value) {
        if (value == null || value.isBlank()) return List.of();
        return Arrays.stream(value.split("[,;]")).map(String::trim).filter(s -> !s.isBlank()).toList();
    }

    private List<String> nonBlank(String... values) {
        return Arrays.stream(values).filter(v -> v != null && !v.isBlank()).toList();
    }
}
