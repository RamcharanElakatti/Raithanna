package com.raithanna.service;

import com.raithanna.entity.SoilTestReport;
import com.raithanna.entity.SoilTestRequest;
import com.raithanna.exception.ResourceNotFoundException;
import com.raithanna.repository.SoilTestReportRepository;
import com.raithanna.repository.SoilTestRequestRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Service
public class SoilTestingService {

    @Autowired
    private SoilTestRequestRepository requestRepository;

    @Autowired
    private SoilTestReportRepository reportRepository;

    public List<SoilTestRequest> getAllRequests() {
        return requestRepository.findAllByOrderByCreatedAtDesc();
    }

    public List<SoilTestRequest> getRequestsByFarmer(String farmerPhone) {
        return requestRepository.findByFarmerPhone(farmerPhone);
    }

    public SoilTestRequest addRequest(SoilTestRequest request) {
        if (request.getId() == null || request.getId().isBlank()) {
            request.setId("request-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 6));
        }
        if (request.getStatus() == null) request.setStatus("pending");
        if (request.getCreatedAt() == null) request.setCreatedAt(LocalDateTime.now());

        return requestRepository.save(request);
    }

    public SoilTestRequest acceptRequest(String id, String testerId) {
        SoilTestRequest request = requestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Soil test request not found: " + id));

        request.setStatus("accepted");
        if (testerId != null && !testerId.isBlank()) {
            request.setTesterId(testerId);
        }
        return requestRepository.save(request);
    }

    public SoilTestRequest rejectRequest(String id, String testerId) {
        SoilTestRequest request = requestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Soil test request not found: " + id));

        request.setStatus("rejected");
        if (testerId != null && !testerId.isBlank()) {
            request.setTesterId(testerId);
        }
        return requestRepository.save(request);
    }

    public List<SoilTestReport> getAllReports() {
        return reportRepository.findAllByOrderByCreatedAtDesc();
    }

    public SoilTestReport addReport(SoilTestReport report) {
        if (report.getId() == null || report.getId().isBlank()) {
            report.setId("report-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 6));
        }
        if (report.getStatus() == null) report.setStatus("Completed");
        if (report.getCreatedAt() == null) report.setCreatedAt(LocalDateTime.now());

        SoilTestReport saved = reportRepository.save(report);
        if (report.getRequestId() != null && !report.getRequestId().isBlank()) {
            requestRepository.findById(report.getRequestId()).ifPresent(req -> {
                req.setStatus("completed");
                requestRepository.save(req);
            });
        }
        return saved;
    }

    public SoilTestReport updateReportDocument(String reportId, String documentUrl, String documentName) {
        @NonNull String normalizedReportId = Objects.requireNonNull(reportId, "A soil test report ID is required.").trim();
        if (normalizedReportId.isBlank()) {
            throw new IllegalArgumentException("A soil test report ID is required.");
        }
        if (documentUrl == null || documentUrl.isBlank()) {
            throw new IllegalArgumentException("A soil report document URL is required.");
        }

        SoilTestReport report = reportRepository.findById(normalizedReportId)
                .orElseThrow(() -> new ResourceNotFoundException("Soil test report not found: " + reportId));
        report.setDocumentUrl(documentUrl.trim());
        report.setDocumentName(documentName == null || documentName.isBlank()
                ? "Soil test report document"
                : documentName.trim());
        return reportRepository.save(report);
    }
}
