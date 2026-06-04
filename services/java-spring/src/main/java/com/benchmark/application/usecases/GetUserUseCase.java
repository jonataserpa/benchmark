package com.benchmark.application.usecases;

import com.benchmark.domain.entities.Role;
import com.benchmark.domain.entities.User;
import com.benchmark.domain.errors.DomainException;
import com.benchmark.domain.repositories.UserRepository;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class GetUserUseCase {

    private final UserRepository userRepository;

    public GetUserUseCase(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public User execute(UUID id, UUID requesterId, Role requesterRole) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new DomainException("NOT_FOUND", "Usuário não encontrado"));

        if (!user.canBeAccessedBy(requesterId, requesterRole)) {
            throw new DomainException("FORBIDDEN", "Acesso negado");
        }

        return user;
    }
}
