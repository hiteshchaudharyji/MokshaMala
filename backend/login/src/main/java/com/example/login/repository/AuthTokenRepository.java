package com.example.login.repository;

import com.example.login.entity.AuthToken;
import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AuthTokenRepository extends JpaRepository<AuthToken, String> {
    List<AuthToken> findByUserIdOrderByLastActiveAtDesc(Long userId);
    void deleteByUserId(Long userId);
    void deleteByUserIdAndTokenHashNot(Long userId, String keepTokenHash);
    void deleteByExpiresAtBefore(Instant now);
}
