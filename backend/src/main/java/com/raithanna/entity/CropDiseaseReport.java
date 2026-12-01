package com.raithanna.entity;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "crop_disease_reports")
public class CropDiseaseReport {

    @Id
    @Column(length = 100)
    private String id;

    @Column(nullable = false, length = 100)
    private String requestId;

    @Column(length = 100)
    private String farmerKey;

    @Column(length = 100)
    private String farmerName;

    @Column(length = 50)
    private String farmerPhone;

    @Column(length = 100)
    private String crop;

    @Column(length = 255)
    private String location;

    @Column(length = 100)
    private String expertName;

    @Column(length = 50)
    private String expertPhone;

    @Column(length = 100)
    private String expertId;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String diagnosis;

    @Column(length = 50)
    private String severity;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String findings;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String recommendations;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String followUp;

    @Column(length = 255)
    private String attachmentName;

    @Column(length = 100)
    private String attachmentType;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String attachmentDataUrl;

    @Column(length = 255)
    private String recommendedPesticide;

    @Column(length = 255)
    private String dosage;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String preventiveMeasures;

    @Column(length = 50)
    private String status = "Diagnosed";

    @Column(length = 100)
    private String sentAt;

    private LocalDateTime createdAt = LocalDateTime.now();

    public CropDiseaseReport() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getRequestId() { return requestId; }
    public void setRequestId(String requestId) { this.requestId = requestId; }

    public String getFarmerKey() { return farmerKey; }
    public void setFarmerKey(String farmerKey) { this.farmerKey = farmerKey; }

    public String getFarmerName() { return farmerName; }
    public void setFarmerName(String farmerName) { this.farmerName = farmerName; }

    public String getFarmerPhone() { return farmerPhone; }
    public void setFarmerPhone(String farmerPhone) { this.farmerPhone = farmerPhone; }

    public String getCrop() { return crop; }
    public void setCrop(String crop) { this.crop = crop; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public String getExpertName() { return expertName; }
    public void setExpertName(String expertName) { this.expertName = expertName; }

    public String getExpertPhone() { return expertPhone; }
    public void setExpertPhone(String expertPhone) { this.expertPhone = expertPhone; }

    public String getExpertId() { return expertId; }
    public void setExpertId(String expertId) { this.expertId = expertId; }

    public String getDiagnosis() { return diagnosis; }
    public void setDiagnosis(String diagnosis) { this.diagnosis = diagnosis; }

    public String getSeverity() { return severity; }
    public void setSeverity(String severity) { this.severity = severity; }

    public String getFindings() { return findings; }
    public void setFindings(String findings) { this.findings = findings; }

    public String getRecommendations() { return recommendations; }
    public void setRecommendations(String recommendations) { this.recommendations = recommendations; }

    public String getFollowUp() { return followUp; }
    public void setFollowUp(String followUp) { this.followUp = followUp; }

    public String getAttachmentName() { return attachmentName; }
    public void setAttachmentName(String attachmentName) { this.attachmentName = attachmentName; }

    public String getAttachmentType() { return attachmentType; }
    public void setAttachmentType(String attachmentType) { this.attachmentType = attachmentType; }

    public String getAttachmentDataUrl() { return attachmentDataUrl; }
    public void setAttachmentDataUrl(String attachmentDataUrl) { this.attachmentDataUrl = attachmentDataUrl; }

    public String getRecommendedPesticide() { return recommendedPesticide; }
    public void setRecommendedPesticide(String recommendedPesticide) { this.recommendedPesticide = recommendedPesticide; }

    public String getDosage() { return dosage; }
    public void setDosage(String dosage) { this.dosage = dosage; }

    public String getPreventiveMeasures() { return preventiveMeasures; }
    public void setPreventiveMeasures(String preventiveMeasures) { this.preventiveMeasures = preventiveMeasures; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getSentAt() { return sentAt; }
    public void setSentAt(String sentAt) { this.sentAt = sentAt; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
