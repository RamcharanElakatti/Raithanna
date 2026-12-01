package com.raithanna.service;

import com.raithanna.entity.CropDiseaseReport;
import com.raithanna.entity.CropDiseaseRequest;
import com.raithanna.repository.CropDiseaseReportRepository;
import com.raithanna.repository.CropDiseaseRequestRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class CropDiseaseService {

    @Autowired
    private CropDiseaseRequestRepository requestRepository;

    @Autowired
    private CropDiseaseReportRepository reportRepository;

    public List<CropDiseaseRequest> getAllRequests() {
        return requestRepository.findAllByOrderByCreatedAtDesc();
    }

    public List<CropDiseaseRequest> getRequestsByFarmer(String farmerKey) {
        if (farmerKey == null || farmerKey.isBlank()) {
            return List.of();
        }
        return requestRepository.findByFarmerIdentifier(farmerKey.trim());
    }

    public CropDiseaseRequest addRequest(CropDiseaseRequest request) {
        if (request.getId() == null || request.getId().isBlank()) {
            request.setId("crop-disease-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 6));
        }
        if (request.getStatus() == null || request.getStatus().isBlank()) {
            request.setStatus("Pending");
        }
        if (request.getCreatedAt() == null) {
            request.setCreatedAt(LocalDateTime.now());
        }
        if (request.getCrop() != null) {
            request.setCrop(request.getCrop());
        }
        // Sync photoUrl and photoDataUrl
        if ((request.getPhotoDataUrl() == null || request.getPhotoDataUrl().isBlank()) && request.getPhotoUrl() != null) {
            request.setPhotoDataUrl(request.getPhotoUrl());
        } else if ((request.getPhotoUrl() == null || request.getPhotoUrl().isBlank()) && request.getPhotoDataUrl() != null) {
            request.setPhotoUrl(request.getPhotoDataUrl());
        }

        return requestRepository.save(request);
    }

    public List<CropDiseaseReport> getAllReports() {
        return reportRepository.findAllByOrderByCreatedAtDesc();
    }

    public List<CropDiseaseReport> getReportsByFarmer(String farmerKey) {
        if (farmerKey == null || farmerKey.isBlank()) {
            return List.of();
        }
        return reportRepository.findByFarmerIdentifier(farmerKey.trim());
    }

    public Optional<CropDiseaseReport> getReportByRequestId(String requestId) {
        return reportRepository.findFirstByRequestIdOrderByCreatedAtDesc(requestId);
    }

    public CropDiseaseReport addReport(CropDiseaseReport report) {
        if (report.getId() == null || report.getId().isBlank()) {
            report.setId("crop-report-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 6));
        }
        if (report.getCreatedAt() == null) {
            report.setCreatedAt(LocalDateTime.now());
        }
        if (report.getSentAt() == null || report.getSentAt().isBlank()) {
            report.setSentAt(LocalDateTime.now().toString());
        }

        // Link request info and mark request as Diagnosed
        if (report.getRequestId() != null) {
            requestRepository.findById(report.getRequestId()).ifPresent(req -> {
                req.setStatus("Diagnosed");
                requestRepository.save(req);

                if (report.getFarmerKey() == null || report.getFarmerKey().isBlank()) {
                    report.setFarmerKey(req.getFarmerKey());
                }
                if (report.getFarmerName() == null || report.getFarmerName().isBlank()) {
                    report.setFarmerName(req.getFarmerName());
                }
                if (report.getFarmerPhone() == null || report.getFarmerPhone().isBlank()) {
                    report.setFarmerPhone(req.getFarmerPhone());
                }
                if (report.getCrop() == null || report.getCrop().isBlank()) {
                    report.setCrop(req.getCrop());
                }
                if (report.getLocation() == null || report.getLocation().isBlank()) {
                    report.setLocation(req.getLocation());
                }
            });
        }

        return reportRepository.save(report);
    }
}
