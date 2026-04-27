package com.taskflow.taskpro.service;

import com.taskflow.taskpro.model.User;
import com.taskflow.taskpro.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class AIAssignmentService {

    private final UserRepository userRepository;
    private final OpenAIService openAIService;

    private final Map<String, User> cache = new HashMap<>();

    public AIAssignmentService(UserRepository userRepository,
                               OpenAIService openAIService) {
        this.userRepository = userRepository;
        this.openAIService = openAIService;
    }

    public Map<String, Object> findBestUser(String requiredSkills) {

        Map<String, Object> result = new HashMap<>();

        if (requiredSkills == null || requiredSkills.isBlank()) {
            result.put("assignedUser", null);
            result.put("confidence", 0);
            result.put("reason", "No skills provided");
            return result;
        }

        String key = requiredSkills.toLowerCase().trim();

        // 🔹 Cache
        if (cache.containsKey(key)) {
            User cached = cache.get(key);
            result.put("assignedUser", cached.getUsername());
            result.put("confidence", 95);
            result.put("reason", "Cached result");
            return result;
        }

        List<User> users = userRepository.findAll();
        if (users.isEmpty()) return result;

        // 🔹 Build AI input
        String userList = users.stream()
                .filter(u -> u.getSkills() != null && !u.getSkills().isBlank())
                .map(u -> u.getUsername()
                        + " | skills: " + u.getSkills()
                        + " | currentTasks: " + u.getCurrentTasks())
                .reduce("", (a, b) -> a + "\n" + b);

        // 🔹 AI ranking
        Map<String, Integer> aiRanking =
                openAIService.getRanking(requiredSkills, userList);

        User finalUser = null;
        int bestFinalScore = Integer.MIN_VALUE;

        for (User user : users) {

            if (user.getSkills() == null || user.getSkills().isBlank()) continue;

            int ruleScore = calculateMatch(user.getSkills(), requiredSkills);
            int workloadPenalty = user.getCurrentTasks();

            int aiScore = (aiRanking != null && aiRanking.containsKey(user.getUsername()))
                    ? aiRanking.get(user.getUsername())
                    : 0;

            int finalScore = (ruleScore * 4) + aiScore - (workloadPenalty * 3);

            if (finalScore > bestFinalScore) {
                bestFinalScore = finalScore;
                finalUser = user;
            }
        }

        if (finalUser == null) {
            result.put("assignedUser", null);
            result.put("confidence", 0);
            result.put("reason", "No suitable user found");
            return result;
        }

        int confidence = Math.min(100, Math.max(10, bestFinalScore * 2));

        cache.put(key, finalUser);

        result.put("assignedUser", finalUser.getUsername());
        result.put("confidence", confidence);
        result.put("reason", "Hybrid AI + rule-based scoring");

        return result;
    }

    private int calculateMatch(String userSkills, String requiredSkills) {

        String[] u = userSkills.toLowerCase().replace(" ", "").split(",");
        String[] r = requiredSkills.toLowerCase().replace(" ", "").split(",");

        int score = 0;

        for (String req : r) {
            for (String user : u) {
                if (req.equals(user)) score += 3;
                else if (user.contains(req) || req.contains(user)) score += 2;
                else if (isSimilar(req, user)) score += 1;
            }
        }

        return score;
    }

    private boolean isSimilar(String a, String b) {
        return (a.contains("spring") && b.contains("java")) ||
                (a.contains("backend") && b.contains("java")) ||
                (a.contains("ml") && b.contains("python"));
    }
}