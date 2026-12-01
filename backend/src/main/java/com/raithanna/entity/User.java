package com.raithanna.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String mobile;

    @Column(nullable = false, length = 100)
    private String fullName;

    @Column(length = 120)
    private String email;

    @Column(nullable = false, length = 50)
    private String role; // Farmer, Vendor, Agent, Tenant Farmer, Landowner, Buyer, Admin

    @Column(length = 100)
    private String vendorType;

    @Column(columnDefinition = "TEXT")
    private String vendorTypes;

    @Column(length = 150)
    private String businessName;

    @Column(length = 100)
    private String state;

    @Column(length = 100)
    private String district;

    @Column(length = 100)
    private String mandal;

    @Column(length = 100)
    private String village;

    @Column(length = 255)
    private String address;

    @Column(length = 100)
    private String ownerName;

    @Column(length = 255)
    private String tagline;

    @Column(length = 50)
    private String experienceYears;

    @Column(length = 100)
    private String licenseNumber;

    @Column(length = 255)
    private String serviceArea;

    @Column(length = 50)
    private String contactNumber;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String extraDataJson;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String profileImage;

    @JsonIgnore
    @Column(length = 255)
    private String password;

    @Column(length = 30)
    private String vendorApprovalStatus = "Pending"; // Pending, Active, Rejected, Blocked

    @Column(length = 30)
    private String status = "Active"; // Active, Suspended, Banned

    @Column(name = "profile_completed")
    private Boolean profileCompleted;

    private LocalDateTime createdAt = LocalDateTime.now();
    private LocalDateTime updatedAt = LocalDateTime.now();

    public User() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getMobile() { return mobile; }
    public void setMobile(String mobile) { this.mobile = mobile; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public String getVendorType() { return vendorType; }
    public void setVendorType(String vendorType) { this.vendorType = vendorType; }

    public String getVendorTypes() { return vendorTypes; }
    public void setVendorTypes(String vendorTypes) { this.vendorTypes = vendorTypes; }

    public String getBusinessName() { return businessName; }
    public void setBusinessName(String businessName) { this.businessName = businessName; }

    public String getState() { return state; }
    public void setState(String state) { this.state = state; }

    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; }

    public String getMandal() { return mandal; }
    public void setMandal(String mandal) { this.mandal = mandal; }

    public String getVillage() { return village; }
    public void setVillage(String village) { this.village = village; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getOwnerName() { return ownerName; }
    public void setOwnerName(String ownerName) { this.ownerName = ownerName; }

    public String getTagline() { return tagline; }
    public void setTagline(String tagline) { this.tagline = tagline; }

    public String getExperienceYears() { return experienceYears; }
    public void setExperienceYears(String experienceYears) { this.experienceYears = experienceYears; }

    public String getLicenseNumber() { return licenseNumber; }
    public void setLicenseNumber(String licenseNumber) { this.licenseNumber = licenseNumber; }

    public String getServiceArea() { return serviceArea; }
    public void setServiceArea(String serviceArea) { this.serviceArea = serviceArea; }

    public String getContactNumber() { return contactNumber; }
    public void setContactNumber(String contactNumber) { this.contactNumber = contactNumber; }

    public String getExtraDataJson() { return extraDataJson; }
    public void setExtraDataJson(String extraDataJson) { this.extraDataJson = extraDataJson; }

    public String getProfileImage() { return profileImage; }
    public void setProfileImage(String profileImage) { this.profileImage = profileImage; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public String getVendorApprovalStatus() { return vendorApprovalStatus; }
    public void setVendorApprovalStatus(String vendorApprovalStatus) { this.vendorApprovalStatus = vendorApprovalStatus; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public Boolean getProfileCompleted() { return profileCompleted; }
    public void setProfileCompleted(Boolean profileCompleted) { this.profileCompleted = profileCompleted; }

    /**
     * Evaluates whether the user has all required profile details populated in MySQL.
     */
    public boolean hasRequiredProfileFields() {
        boolean hasBaseFields = isNotBlank(fullName)
                && isNotBlank(role)
                && isNotBlank(state)
                && isNotBlank(district)
                && isNotBlank(mandal)
                && isNotBlank(village);
        if (!hasBaseFields) {
            return false;
        }
        if ("Vendor".equalsIgnoreCase(role.trim())) {
            return isNotBlank(vendorType) || isNotBlank(vendorTypes);
        }
        return true;
    }

    public boolean isProfileComplete() {
        if (Boolean.FALSE.equals(profileCompleted)) {
            return false;
        }
        return hasRequiredProfileFields();
    }

    private boolean isNotBlank(String value) {
        return value != null && !value.trim().isEmpty();
    }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
