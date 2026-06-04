package com.benchmark.domain.entities;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class UserTest {

    private User createUser() {
        return User.create(
                "João Silva",
                "52998224725",
                LocalDate.of(1990, 5, 15),
                Gender.MALE,
                MaritalStatus.SINGLE,
                "joao@example.com",
                null,
                "hash",
                Role.USER
        );
    }

    @Test
    void shouldCreateUserWithDefaults() {
        User user = createUser();
        assertNotNull(user.getId());
        assertEquals("João Silva", user.getName());
        assertEquals(0, user.getFailedLogins());
    }

    @Test
    void shouldAllowAdminToAccessAnyUser() {
        User user = createUser();
        assertTrue(user.canBeAccessedBy(UUID.randomUUID(), Role.ADMIN));
    }

    @Test
    void shouldAllowOwnerToAccessOwnRecord() {
        User user = createUser();
        assertTrue(user.canBeAccessedBy(user.getId(), Role.USER));
    }

    @Test
    void shouldDenyOtherUsersAccess() {
        User user = createUser();
        assertFalse(user.canBeAccessedBy(UUID.randomUUID(), Role.USER));
    }

    @Test
    void shouldAllowAdminToModifyAnyUser() {
        User user = createUser();
        assertTrue(user.canBeModifiedBy(UUID.randomUUID(), Role.ADMIN));
    }

    @Test
    void shouldNotBeLockedByDefault() {
        User user = createUser();
        assertFalse(user.isLocked());
    }
}
