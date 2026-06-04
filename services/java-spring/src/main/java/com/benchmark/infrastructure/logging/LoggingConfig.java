package com.benchmark.infrastructure.logging;

import com.benchmark.infrastructure.config.AppProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class LoggingConfig {

    @Bean
    RequestLoggingFilter requestLoggingFilter(AppProperties properties, ObjectMapper objectMapper) {
        return new RequestLoggingFilter(properties.serviceName(), objectMapper);
    }
}
