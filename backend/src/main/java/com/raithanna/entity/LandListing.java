package com.raithanna.entity;

import com.fasterxml.jackson.annotation.JsonManagedReference;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "land_listings")
public class LandListing {

    @Id
    @Column(length = 100)
    private String id;

    @Column(nullable = false, length = 100)
    private String ownerId;

    @Column(nullable = false, length = 100)
    private String ownerName;

    @Column(nullable = false, length = 20)
    private String ownerPhone;

    @Column(nullable = false, length = 150)
    private String landName;

    private Double area;

    @Column(length = 30)
    private String unit = "Acres";

    @Column(length = 100)
    private String state;

    @Column(length = 100)
    private String district;

    @Column(length = 100)
    private String mandal;

    @Column(length = 100)
    private String village;

    @Column(length = 255)
    private String location;

    @Column(length = 100)
    private String soilType;

    @Column(length = 100)
    private String waterSource;

    private Double expectedRent;

    @Column(length = 50)
    private String leaseDuration;

    @Column(length = 100)
    private String paymentFrequency;

    private Boolean available = true;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String imageUrl;

    private LocalDateTime createdAt = LocalDateTime.now();

    @OneToMany(mappedBy = "landListing", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @JsonManagedReference
    private List<LeaseApplication> applications = new ArrayList<>();

    public LandListing() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getOwnerId() { return ownerId; }
    public void setOwnerId(String ownerId) { this.ownerId = ownerId; }

    public String getOwnerName() { return ownerName; }
    public void setOwnerName(String ownerName) { this.ownerName = ownerName; }

    public String getOwnerPhone() { return ownerPhone; }
    public void setOwnerPhone(String ownerPhone) { this.ownerPhone = ownerPhone; }

    public String getLandName() { return landName; }
    public void setLandName(String landName) { this.landName = landName; }

    public Double getArea() { return area; }
    public void setArea(Double area) { this.area = area; }

    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }

    public String getState() { return state; }
    public void setState(String state) { this.state = state; }

    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; }

    public String getMandal() { return mandal; }
    public void setMandal(String mandal) { this.mandal = mandal; }

    public String getVillage() { return village; }
    public void setVillage(String village) { this.village = village; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public String getSoilType() { return soilType; }
    public void setSoilType(String soilType) { this.soilType = soilType; }

    public String getWaterSource() { return waterSource; }
    public void setWaterSource(String waterSource) { this.waterSource = waterSource; }

    public Double getExpectedRent() { return expectedRent; }
    public void setExpectedRent(Double expectedRent) { this.expectedRent = expectedRent; }

    public Double getAnnualRent() { return expectedRent; }
    public void setAnnualRent(Double annualRent) {
        if (this.expectedRent == null) {
            this.expectedRent = annualRent;
        }
    }

    public String getLeaseDuration() { return leaseDuration; }
    public void setLeaseDuration(String leaseDuration) { this.leaseDuration = leaseDuration; }

    public String getPaymentFrequency() { return paymentFrequency; }
    public void setPaymentFrequency(String paymentFrequency) { this.paymentFrequency = paymentFrequency; }

    public Boolean getAvailable() { return available; }
    public void setAvailable(Boolean available) { this.available = available; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public List<LeaseApplication> getApplications() { return applications; }
    public void setApplications(List<LeaseApplication> applications) { this.applications = applications; }
}
