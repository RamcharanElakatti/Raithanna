package com.raithanna.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "vendor_services")
public class VendorService {

    @Id
    @Column(length = 100)
    private String id;

    @Column(length = 100)
    private String vendorId;

    @Column(length = 150)
    private String vendorName;

    @Column(length = 30)
    private String vendorPhone;

    @Column(nullable = false, length = 100)
    private String serviceType; // FENCING, IRRIGATION, LABOUR, FINANCE, STORAGE, TRAINING, MACHINERY, SEEDS, BUYER, EXPERT

    @Column(length = 255)
    private String title;

    @Column(length = 255)
    private String serviceName;

    @Column(length = 255)
    private String productName;

    @Column(length = 255)
    private String machineName;

    @Column(length = 100)
    private String category;

    @Column(length = 100)
    private String mainCategory;

    @Column(length = 100)
    private String subCategory;

    @Column(length = 100)
    private String brand;

    @Column(length = 150)
    private String company;

    private Double rate;

    private Double price;

    @Column(length = 50)
    private String unit;

    @Column(length = 50)
    private String priceUnit;

    private Double quantity;

    private Double quantityAvailable;

    @Column(length = 100)
    private String capacity;

    @Column(length = 255)
    private String serviceArea;

    @Column(length = 255)
    private String location;

    @Column(length = 50)
    private String contactNumber;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String imageUrl;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String documentUrl;

    @Column(length = 50)
    private String status = "Active"; // Active, Draft, Submitted, Pending, Completed

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String extraDataJson;

    private LocalDateTime createdAt = LocalDateTime.now();
    private LocalDateTime updatedAt = LocalDateTime.now();

    public VendorService() {}

    @PrePersist
    @PreUpdate
    public void syncFields() {
        if (title == null || title.isBlank()) {
            if (serviceName != null && !serviceName.isBlank()) title = serviceName;
            else if (productName != null && !productName.isBlank()) title = productName;
            else if (machineName != null && !machineName.isBlank()) title = machineName;
            else if (category != null && !category.isBlank()) title = category;
            else title = "Vendor Service";
        }
        if (serviceName == null || serviceName.isBlank()) serviceName = title;
        if (productName == null || productName.isBlank()) productName = title;
        if (machineName == null || machineName.isBlank()) machineName = title;

        if (price == null && rate != null) price = rate;
        if (rate == null && price != null) rate = price;
        if (quantity == null && quantityAvailable != null) quantity = quantityAvailable;
        if (quantityAvailable == null && quantity != null) quantityAvailable = quantity;

        if ((vendorPhone == null || vendorPhone.isBlank()) && contactNumber != null && !contactNumber.isBlank()) {
            vendorPhone = contactNumber;
        }
        if ((contactNumber == null || contactNumber.isBlank()) && vendorPhone != null && !vendorPhone.isBlank()) {
            contactNumber = vendorPhone;
        }
        if ((vendorName == null || vendorName.isBlank()) && company != null && !company.isBlank()) {
            vendorName = company;
        }

        if (createdAt == null) createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getVendorId() { return vendorId; }
    public void setVendorId(String vendorId) { this.vendorId = vendorId; }

    public String getVendorName() { return vendorName; }
    public void setVendorName(String vendorName) { this.vendorName = vendorName; }

    public String getVendorPhone() { return vendorPhone; }
    public void setVendorPhone(String vendorPhone) { this.vendorPhone = vendorPhone; }

    public String getServiceType() { return serviceType; }
    public void setServiceType(String serviceType) { this.serviceType = serviceType; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getServiceName() { return serviceName; }
    public void setServiceName(String serviceName) { this.serviceName = serviceName; }

    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }

    public String getMachineName() { return machineName; }
    public void setMachineName(String machineName) { this.machineName = machineName; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getMainCategory() { return mainCategory; }
    public void setMainCategory(String mainCategory) { this.mainCategory = mainCategory; }

    public String getSubCategory() { return subCategory; }
    public void setSubCategory(String subCategory) { this.subCategory = subCategory; }

    public String getBrand() { return brand; }
    public void setBrand(String brand) { this.brand = brand; }

    public String getCompany() { return company; }
    public void setCompany(String company) { this.company = company; }

    public Double getRate() { return rate; }
    public void setRate(Double rate) { this.rate = rate; }

    public Double getPrice() { return price; }
    public void setPrice(Double price) { this.price = price; }

    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }

    public String getPriceUnit() { return priceUnit; }
    public void setPriceUnit(String priceUnit) { this.priceUnit = priceUnit; }

    public Double getQuantity() { return quantity; }
    public void setQuantity(Double quantity) { this.quantity = quantity; }

    public Double getQuantityAvailable() { return quantityAvailable; }
    public void setQuantityAvailable(Double quantityAvailable) { this.quantityAvailable = quantityAvailable; }

    public String getCapacity() { return capacity; }
    public void setCapacity(String capacity) { this.capacity = capacity; }

    public String getServiceArea() { return serviceArea; }
    public void setServiceArea(String serviceArea) { this.serviceArea = serviceArea; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public String getContactNumber() { return contactNumber; }
    public void setContactNumber(String contactNumber) { this.contactNumber = contactNumber; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public String getDocumentUrl() { return documentUrl; }
    public void setDocumentUrl(String documentUrl) { this.documentUrl = documentUrl; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getExtraDataJson() { return extraDataJson; }
    public void setExtraDataJson(String extraDataJson) { this.extraDataJson = extraDataJson; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
