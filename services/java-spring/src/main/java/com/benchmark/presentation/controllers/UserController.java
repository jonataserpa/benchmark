package com.benchmark.presentation.controllers;

import com.benchmark.application.usecases.CreateUserUseCase;
import com.benchmark.application.usecases.DeleteUserUseCase;
import com.benchmark.application.usecases.GetUserUseCase;
import com.benchmark.application.usecases.ListUsersUseCase;
import com.benchmark.application.usecases.UpdateUserUseCase;
import com.benchmark.domain.entities.User;
import com.benchmark.domain.repositories.UserRepository;
import com.benchmark.infrastructure.config.AppProperties;
import com.benchmark.infrastructure.logging.RequestLoggingFilter;
import com.benchmark.infrastructure.security.AuthUser;
import com.benchmark.presentation.dto.CreateUserRequest;
import com.benchmark.presentation.dto.UpdateUserRequest;
import com.benchmark.presentation.dto.UserListResponse;
import com.benchmark.presentation.dto.UserMapper;
import com.benchmark.presentation.dto.UserResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/users")
@Validated
public class UserController {

    private static final Logger log = LoggerFactory.getLogger(UserController.class);

    private final CreateUserUseCase createUserUseCase;
    private final GetUserUseCase getUserUseCase;
    private final ListUsersUseCase listUsersUseCase;
    private final UpdateUserUseCase updateUserUseCase;
    private final DeleteUserUseCase deleteUserUseCase;
    private final String serviceName;
    private final ObjectMapper objectMapper;

    public UserController(
            CreateUserUseCase createUserUseCase,
            GetUserUseCase getUserUseCase,
            ListUsersUseCase listUsersUseCase,
            UpdateUserUseCase updateUserUseCase,
            DeleteUserUseCase deleteUserUseCase,
            AppProperties properties,
            ObjectMapper objectMapper
    ) {
        this.createUserUseCase = createUserUseCase;
        this.getUserUseCase = getUserUseCase;
        this.listUsersUseCase = listUsersUseCase;
        this.updateUserUseCase = updateUserUseCase;
        this.deleteUserUseCase = deleteUserUseCase;
        this.serviceName = properties.serviceName();
        this.objectMapper = objectMapper;
    }

    @PostMapping
    public ResponseEntity<UserResponse> create(
            @Valid @RequestBody CreateUserRequest request,
            HttpServletRequest httpRequest
    ) {
        User user = createUserUseCase.execute(new CreateUserUseCase.CreateUserInput(
                request.name(),
                request.cpf(),
                request.birthDate(),
                request.gender(),
                request.maritalStatus(),
                request.email(),
                request.phone(),
                request.password(),
                request.role()
        ));
        logAudit("user_created", RequestLoggingFilter.getTraceId(httpRequest), user.getId().toString());
        return ResponseEntity.status(HttpStatus.CREATED).body(UserMapper.toResponse(user));
    }

    @GetMapping
    public ResponseEntity<UserListResponse> list(
            @RequestParam(defaultValue = "1") @Min(1) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int limit
    ) {
        UserRepository.PaginatedResult<User> result = listUsersUseCase.execute(page, limit);
        UserListResponse response = new UserListResponse(
                result.data().stream().map(UserMapper::toResponse).toList(),
                new UserListResponse.PaginationResponse(
                        result.pagination().page(),
                        result.pagination().limit(),
                        result.pagination().total(),
                        result.pagination().totalPages()
                )
        );
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<UserResponse> getById(
            @PathVariable UUID id,
            @AuthenticationPrincipal AuthUser authUser
    ) {
        User user = getUserUseCase.execute(id, authUser.sub(), authUser.role());
        return ResponseEntity.ok(UserMapper.toResponse(user));
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserResponse> update(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateUserRequest request,
            @AuthenticationPrincipal AuthUser authUser,
            HttpServletRequest httpRequest
    ) {
        User user = updateUserUseCase.execute(
                id,
                new UpdateUserUseCase.UpdateUserInput(
                        request.name(),
                        request.birthDate(),
                        request.gender(),
                        request.maritalStatus(),
                        request.email(),
                        request.phone()
                ),
                authUser.sub(),
                authUser.role()
        );
        logAudit("user_updated", RequestLoggingFilter.getTraceId(httpRequest), id.toString());
        return ResponseEntity.ok(UserMapper.toResponse(user));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable UUID id,
            HttpServletRequest httpRequest
    ) {
        deleteUserUseCase.execute(id);
        logAudit("user_deleted", RequestLoggingFilter.getTraceId(httpRequest), id.toString());
        return ResponseEntity.noContent().build();
    }

    private void logAudit(String message, String traceId, String userId) {
        ObjectNode entry = objectMapper.createObjectNode();
        entry.put("timestamp", java.time.Instant.now().toString());
        entry.put("level", "info");
        entry.put("service", serviceName);
        entry.put("traceId", traceId);
        entry.put("message", message);
        entry.put("userId", userId);
        try {
            log.info(objectMapper.writeValueAsString(entry));
        } catch (Exception e) {
            log.warn("Failed to serialize audit log", e);
        }
    }
}
