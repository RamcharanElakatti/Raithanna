package com.raithanna.service;

import com.raithanna.entity.FarmVisitRequest;
import com.raithanna.exception.BadRequestException;
import com.raithanna.exception.ResourceNotFoundException;
import com.raithanna.repository.FarmVisitRequestRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class FarmVisitRequestService {

    @Autowired
    private FarmVisitRequestRepository farmVisitRequestRepository;

    public List<FarmVisitRequest> getAllRequests() {
        return farmVisitRequestRepository.findAllByOrderBySubmittedAtDesc();
    }

    public FarmVisitRequest createRequest(FarmVisitRequest request) {
        if (request.getVisitorName() == null || request.getVisitorName().isBlank()) {
            throw new BadRequestException("Visitor name is required.");
        }
        if (request.getPhone() == null || request.getPhone().isBlank()) {
            throw new BadRequestException("Visitor phone number is required.");
        }
        if (request.getId() == null || request.getId().isBlank()) {
            request.setId("farm-visit-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 6));
        }
        if (request.getStatus() == null || request.getStatus().isBlank()) {
            request.setStatus("pending");
        }
        if (request.getSubmittedAt() == null) {
            request.setSubmittedAt(LocalDateTime.now());
        }
        return farmVisitRequestRepository.save(request);
    }

    public FarmVisitRequest updateStatus(String id, String status) {
        FarmVisitRequest existing = farmVisitRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Farm visit request not found: " + id));
        existing.setStatus(status);
        existing.setUpdatedAt(LocalDateTime.now());
        return farmVisitRequestRepository.save(existing);
    }

    public void deleteRequest(String id) {
        if (!farmVisitRequestRepository.existsById(id)) {
            throw new ResourceNotFoundException("Farm visit request not found: " + id);
        }
        farmVisitRequestRepository.deleteById(id);
    }
}
