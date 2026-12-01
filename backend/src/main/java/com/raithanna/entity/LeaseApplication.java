package com.raithanna.entity;

import com.fasterxml.jackson.annotation.JsonBackReference;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "lease_applications")
public class LeaseApplication {

    @Id
    @Column(length = 100)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "listing_id", nullable = false)
    @JsonBackReference
    private LandListing landListing;

    @Column(nullable = false, length = 100)
    private String tenantName;

    @Column(nullable = false, length = 20)
    private String tenantPhone;

    @Column(nullable = false)
    private Double offeredRent;

    @Column(length = 50)
    private String proposedDuration;

    @Column(length = 255)
    private String experience;

    @Column(length = 50)
    private String status = "Application Submitted"; // Application Submitted, Under Negotiation, Agreement Finalized, Rejected

    @Column(length = 50)
    private String date;

    @Column(length = 100)
    private String agreementNo;

    @Column(length = 50)
    private String agreementDate;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String sampleAgreementJson;

    private LocalDateTime createdAt = LocalDateTime.now();

    public LeaseApplication() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public LandListing getLandListing() { return landListing; }
    public void setLandListing(LandListing landListing) { this.landListing = landListing; }

    public String getListingId() {
        return landListing != null ? landListing.getId() : null;
    }

    public String getTenantName() { return tenantName; }
    public void setTenantName(String tenantName) { this.tenantName = tenantName; }

    public String getTenantPhone() { return tenantPhone; }
    public void setTenantPhone(String tenantPhone) { this.tenantPhone = tenantPhone; }

    public Double getOfferedRent() { return offeredRent; }
    public void setOfferedRent(Double offeredRent) { this.offeredRent = offeredRent; }

    public String getProposedDuration() { return proposedDuration; }
    public void setProposedDuration(String proposedDuration) { this.proposedDuration = proposedDuration; }

    public String getExperience() { return experience; }
    public void setExperience(String experience) { this.experience = experience; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }

    public String getAgreementNo() { return agreementNo; }
    public void setAgreementNo(String agreementNo) { this.agreementNo = agreementNo; }

    public String getAgreementDate() { return agreementDate; }
    public void setAgreementDate(String agreementDate) { this.agreementDate = agreementDate; }

    public String getSampleAgreementJson() { return sampleAgreementJson; }
    public void setSampleAgreementJson(String sampleAgreementJson) { this.sampleAgreementJson = sampleAgreementJson; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
