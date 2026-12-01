package com.raithanna.repository;

import com.raithanna.entity.AgentRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AgentRequestRepository extends JpaRepository<AgentRequest, String> {
    List<AgentRequest> findByFarmerPhone(String farmerPhone);
    List<AgentRequest> findByStatus(String status);
    List<AgentRequest> findAllByOrderByCreatedAtDesc();
    List<AgentRequest> findByAssignedAgentOrderByCreatedAtDesc(String assignedAgent);

    @Query("SELECT r FROM AgentRequest r WHERE r.assignedAgent = :agentId OR (:mobile IS NOT NULL AND :mobile <> '' AND r.assignedAgent = :mobile) OR (:name IS NOT NULL AND :name <> '' AND r.assignedAgent = :name) ORDER BY r.createdAt DESC")
    List<AgentRequest> findByAgentOrMobileOrName(@Param("agentId") String agentId, @Param("mobile") String mobile, @Param("name") String name);

    @Query("SELECT r FROM AgentRequest r WHERE r.assignedAgent = :agentId OR (:mobile IS NOT NULL AND :mobile <> '' AND r.assignedAgent = :mobile) OR (r.assignedAgent IS NULL OR r.assignedAgent = '') ORDER BY r.createdAt DESC")
    List<AgentRequest> findAssignedOrAccessible(@Param("agentId") String agentId, @Param("mobile") String mobile);
}
