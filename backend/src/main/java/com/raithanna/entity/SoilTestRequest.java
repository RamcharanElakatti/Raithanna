package com.raithanna.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "soil_test_requests")
public class SoilTestRequest {

    @Id
    @Column(length = 100)
    private String id;

    @Column(nullable = false, length = 100)
    private String farmerName;

    @Column(length = 20)
    private String farmerPhone;

    @Column(length = 255)
    private String location;

    @Column(length = 100)
    private String crop;

    @Column(length = 50)
    private String requestedOn;

    @Column(length = 50)
    private String status = "pending"; // pending, accepted, completed

    @Column(length = 100)
    private String testerId;

    private LocalDateTime createdAt = LocalDateTime.now();

    public SoilTestRequest() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getFarmerName() { return farmerName; }
    public void setFarmerName(String farmerName) { this.farmerName = farmerName; }

    public String getFarmerPhone() { return farmerPhone; }
    public void setFarmerPhone(String farmerPhone) { this.farmerPhone = farmerPhone; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public String getCrop() { return crop; }
    public void setCrop(String crop) { this.crop = crop; }

    public String getRequestedOn() { return requestedOn; }
    public void setRequestedOn(String requestedOn) { this.requestedOn = requestedOn; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getTesterId() { return testerId; }
    public void setTesterId(String testerId) { this.testerId = testerId; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
