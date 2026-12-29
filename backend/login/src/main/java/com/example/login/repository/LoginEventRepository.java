package com.example.login.repository;

import com.example.login.entity.LoginEvent;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LoginEventRepository extends JpaRepository<LoginEvent, Long> {
    List<LoginEvent> findTop25ByUserIdOrderByLoggedInAtDesc(Long userId);
    long countByUserIdAndStatus(Long userId, String status);
    long countByUserIdAndStatusIn(Long userId, List<String> statuses);
}
