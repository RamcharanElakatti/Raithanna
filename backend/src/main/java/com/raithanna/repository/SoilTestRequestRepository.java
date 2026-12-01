package com.raithanna.repository;

import com.raithanna.entity.SoilTestRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SoilTestRequestRepository extends JpaRepository<SoilTestRequest, String> {
    List<SoilTestRequest> findByStatus(String status);
    List<SoilTestRequest> findByFarmerPhone(String farmerPhone);
    List<SoilTestRequest> findAllByOrderByCreatedAtDesc();
}
