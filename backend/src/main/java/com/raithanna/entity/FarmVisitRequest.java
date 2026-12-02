package com.raithanna.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "farm_visit_requests")
public class FarmVisitRequest {

    @Id
    @Column(length = 100)
    private String id;

    @Column(length = 100)
    private String listingId;

    @Column(length = 120)
    private String crop;

    @Column(length = 120)
    private String farmer;

    @Column(length = 100)
    private String farmerId;

    @Column(length = 30)
    private String farmerPhone;

    @Column(length = 120)
    private String mandal;

    @Column(nullable = false, length = 120)
    private String visitorName;

    @Column(nullable = false, length = 30)
    private String phone;

    @Column(length = 100)
    private String visitorId;

    @Column(length = 40)
    private String visitDate;

    @Column(length = 40)
    private String visitTime;

    @Column(columnDefinition = "TEXT")
    private String message;

    @Column(length = 40)
    private String status = "pending";

    private LocalDateTime submittedAt = LocalDateTime.now();

    private LocalDateTime updatedAt;

    public FarmVisitRequest() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getListingId() { return listingId; }
    public void setListingId(String listingId) { this.listingId = listingId; }

    public String getCrop() { return crop; }
    public void setCrop(String crop) { this.crop = crop; }

    public String getFarmer() { return farmer; }
    public void setFarmer(String farmer) { this.farmer = farmer; }

    public String getFarmerId() { return farmerId; }
    public void setFarmerId(String farmerId) { this.farmerId = farmerId; }

    public String getFarmerPhone() { return farmerPhone; }
    public void setFarmerPhone(String farmerPhone) { this.farmerPhone = farmerPhone; }

    public String getMandal() { return mandal; }
    public void setMandal(String mandal) { this.mandal = mandal; }

    public String getVisitorName() { return visitorName; }
    public void setVisitorName(String visitorName) { this.visitorName = visitorName; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getVisitorId() { return visitorId; }
    public void setVisitorId(String visitorId) { this.visitorId = visitorId; }

    public String getVisitDate() { return visitDate; }
    public void setVisitDate(String visitDate) { this.visitDate = visitDate; }

    public String getVisitTime() { return visitTime; }
    public void setVisitTime(String visitTime) { this.visitTime = visitTime; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public LocalDateTime getSubmittedAt() { return submittedAt; }
    public void setSubmittedAt(LocalDateTime submittedAt) { this.submittedAt = submittedAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
