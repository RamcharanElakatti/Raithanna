package com.raithanna.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "soil_test_reports")
public class SoilTestReport {

    @Id
    @Column(length = 100)
    private String id;

    @Column(length = 100)
    private String requestId;

    @Column(nullable = false, length = 100)
    private String farmerName;

    @Column(length = 255)
    private String location;

    @Column(length = 100)
    private String crop;

    @Column(length = 50)
    private String testDate;

    @Column(length = 20)
    private String soilPh;

    @Column(length = 50)
    private String nitrogen;

    @Column(length = 50)
    private String phosphorus;

    @Column(length = 50)
    private String potassium;

    @Column(length = 50)
    private String organicCarbon;

    @Column(length = 255)
    private String micronutrients;

    @Column(columnDefinition = "TEXT")
    private String recommendation;

    @Column(columnDefinition = "TEXT")
    private String documentUrl;

    @Column(length = 255)
    private String documentName;

    @Column(length = 50)
    private String status = "Completed";

    private LocalDateTime createdAt = LocalDateTime.now();

    public SoilTestReport() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getRequestId() { return requestId; }
    public void setRequestId(String requestId) { this.requestId = requestId; }

    public String getFarmerName() { return farmerName; }
    public void setFarmerName(String farmerName) { this.farmerName = farmerName; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public String getCrop() { return crop; }
    public void setCrop(String crop) { this.crop = crop; }

    public String getTestDate() { return testDate; }
    public void setTestDate(String testDate) { this.testDate = testDate; }

    public String getSoilPh() { return soilPh; }
    public void setSoilPh(String soilPh) { this.soilPh = soilPh; }

    public String getNitrogen() { return nitrogen; }
    public void setNitrogen(String nitrogen) { this.nitrogen = nitrogen; }

    public String getPhosphorus() { return phosphorus; }
    public void setPhosphorus(String phosphorus) { this.phosphorus = phosphorus; }

    public String getPotassium() { return potassium; }
    public void setPotassium(String potassium) { this.potassium = potassium; }

    public String getOrganicCarbon() { return organicCarbon; }
    public void setOrganicCarbon(String organicCarbon) { this.organicCarbon = organicCarbon; }

    public String getMicronutrients() { return micronutrients; }
    public void setMicronutrients(String micronutrients) { this.micronutrients = micronutrients; }

    public String getRecommendation() { return recommendation; }
    public void setRecommendation(String recommendation) { this.recommendation = recommendation; }

    public String getDocumentUrl() { return documentUrl; }
    public void setDocumentUrl(String documentUrl) { this.documentUrl = documentUrl; }

    public String getDocumentName() { return documentName; }
    public void setDocumentName(String documentName) { this.documentName = documentName; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
