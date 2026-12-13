package com.taskflow.taskpro.dto;

import java.util.List;

public record ExcludedCandidate(Long userId, String username, List<String> reasons) {}
