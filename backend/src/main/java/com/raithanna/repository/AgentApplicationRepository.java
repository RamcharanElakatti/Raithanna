package com.raithanna.repository;

import com.raithanna.entity.AgentApplication;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AgentApplicationRepository extends JpaRepository<AgentApplication, String> {
    List<AgentApplication> findByStatus(String status);
    List<AgentApplication> findAllByOrderByCreatedAtDesc();
}
