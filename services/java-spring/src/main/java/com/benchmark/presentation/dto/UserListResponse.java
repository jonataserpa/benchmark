package com.benchmark.presentation.dto;

import java.util.List;

public record UserListResponse(
        List<UserResponse> data,
        PaginationResponse pagination
) {
    public record PaginationResponse(int page, int limit, long total, int totalPages) {}
}
