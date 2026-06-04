package com.benchmark.application.usecases;

import com.benchmark.domain.entities.User;
import com.benchmark.domain.repositories.UserRepository;
import org.springframework.stereotype.Service;

@Service
public class ListUsersUseCase {

    private final UserRepository userRepository;

    public ListUsersUseCase(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public UserRepository.PaginatedResult<User> execute(int page, int limit) {
        return userRepository.findAll(new UserRepository.PaginationParams(page, limit));
    }
}
