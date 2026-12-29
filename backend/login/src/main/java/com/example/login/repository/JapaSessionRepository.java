package com.example.login.repository;

import com.example.login.entity.JapaSession;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface JapaSessionRepository extends JpaRepository<JapaSession, String> {
    List<JapaSession> findByUserIdOrderByStartedAtDesc(Long userId);
    Optional<JapaSession> findByIdAndUserId(String id, Long userId);
    void deleteByUserId(Long userId);
}
