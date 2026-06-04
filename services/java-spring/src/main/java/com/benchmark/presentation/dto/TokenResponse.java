package com.benchmark.presentation.dto;

public record TokenResponse(
        String accessToken,
        String refreshToken,
        int expiresIn
) {}
