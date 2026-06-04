package com.benchmark.infrastructure.logging;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.UUID;

@Component
public class RequestLoggingFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(RequestLoggingFilter.class);
    private static final String TRACE_HEADER = "X-Trace-Id";
    private static final String TRACE_ATTR = "traceId";

    private final String serviceName;
    private final ObjectMapper objectMapper;

    public RequestLoggingFilter(String serviceName, ObjectMapper objectMapper) {
        this.serviceName = serviceName;
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        long start = System.currentTimeMillis();
        String traceId = request.getHeader(TRACE_HEADER);
        if (traceId == null || traceId.isBlank()) {
            traceId = UUID.randomUUID().toString();
        }
        request.setAttribute(TRACE_ATTR, traceId);
        response.setHeader(TRACE_HEADER, traceId);

        try {
            filterChain.doFilter(request, response);
        } finally {
            long durationMs = System.currentTimeMillis() - start;
            String userId = (String) request.getAttribute("userId");
            logJson("info", "request_completed", traceId, request.getMethod(), request.getRequestURI(),
                    response.getStatus(), durationMs, userId);
        }
    }

    private void logJson(
            String level,
            String message,
            String traceId,
            String method,
            String path,
            int statusCode,
            long durationMs,
            String userId
    ) {
        ObjectNode entry = objectMapper.createObjectNode();
        entry.put("timestamp", Instant.now().toString());
        entry.put("level", level);
        entry.put("service", serviceName);
        entry.put("traceId", traceId);
        entry.put("message", message);
        entry.put("method", method);
        entry.put("path", path);
        entry.put("statusCode", statusCode);
        entry.put("durationMs", durationMs);
        if (userId != null) {
            entry.put("userId", userId);
        }

        try {
            String json = objectMapper.writeValueAsString(entry);
            if ("error".equals(level)) {
                log.error(json);
            } else {
                log.info(json);
            }
        } catch (JsonProcessingException e) {
            log.warn("Failed to serialize log entry", e);
        }
    }

    public static String getTraceId(HttpServletRequest request) {
        Object traceId = request.getAttribute(TRACE_ATTR);
        return traceId != null ? traceId.toString() : UUID.randomUUID().toString();
    }
}
