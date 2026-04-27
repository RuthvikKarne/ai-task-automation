package com.taskflow.taskpro.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Scanner;

@Service
public class OpenAIService {

    private static final Logger log = LoggerFactory.getLogger(OpenAIService.class);

    @Value("${openai.api-key}")
    private String apiKey;

    private final ObjectMapper mapper = new ObjectMapper();

    public Map<String, Integer> getRanking(String task, String users) {

        try {
            URI uri = URI.create("https://api.openai.com/v1/chat/completions");
            HttpURLConnection conn = (HttpURLConnection) uri.toURL().openConnection();

            conn.setRequestMethod("POST");
            conn.setRequestProperty("Content-Type", "application/json");
            conn.setRequestProperty("Authorization", "Bearer " + apiKey);

            conn.setConnectTimeout(5000);
            conn.setReadTimeout(5000);
            conn.setDoOutput(true);

            String prompt = """
You are an AI system that assigns tasks.

Task:
%s

Users:
%s

Return ONLY JSON:
{
  "ranking": [
    {"username": "alice", "score": 90},
    {"username": "rahul", "score": 70}
  ]
}
""".formatted(task, users);

            Map<String, Object> body = new HashMap<>();
            body.put("model", "gpt-4o-mini");
            body.put("messages", List.of(Map.of("role", "user", "content", prompt)));
            body.put("temperature", 0.1);

            String json = mapper.writeValueAsString(body);

            try (OutputStream os = conn.getOutputStream()) {
                os.write(json.getBytes());
            }

            int responseCode = conn.getResponseCode();
            if (responseCode != 200) {
                log.error("OpenAI returned error code: {}", responseCode);
                return null;
            }

            Scanner scanner = new Scanner(conn.getInputStream());
            String response = scanner.useDelimiter("\\A").next();
            scanner.close();

            log.info("AI raw response: {}", response);

            return extractRanking(response);

        } catch (Exception e) {
            log.error("OpenAI call failed", e);
            return null;
        }
    }

    private Map<String, Integer> extractRanking(String response) {

        try {
            JsonNode root = mapper.readTree(response);

            String content = root
                    .path("choices")
                    .get(0)
                    .path("message")
                    .path("content")
                    .asText();

            JsonNode parsed = mapper.readTree(content);

            Map<String, Integer> ranking = new HashMap<>();

            for (JsonNode node : parsed.get("ranking")) {
                ranking.put(
                        node.get("username").asText(),
                        node.get("score").asInt()
                );
            }

            return ranking;

        } catch (Exception e) {
            log.error("AI parsing failed", e);
            return null;
        }
    }
}