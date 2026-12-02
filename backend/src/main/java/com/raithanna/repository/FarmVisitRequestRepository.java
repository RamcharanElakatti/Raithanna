package com.raithanna.repository;

import com.raithanna.entity.FarmVisitRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FarmVisitRequestRepository extends JpaRepository<FarmVisitRequest, String> {
    List<FarmVisitRequest> findAllByOrderBySubmittedAtDesc();
}
