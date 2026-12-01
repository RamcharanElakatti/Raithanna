package com.raithanna.repository;

import com.raithanna.entity.MachineryRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MachineryRequestRepository extends JpaRepository<MachineryRequest, String> {
    List<MachineryRequest> findByFarmerPhone(String farmerPhone);
    List<MachineryRequest> findAllByOrderByCreatedAtDesc();
}
