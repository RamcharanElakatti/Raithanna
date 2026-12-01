package com.raithanna.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "buyer_orders")
public class BuyerOrder {

    @Id
    @Column(length = 100)
    private String id;

    @Column(nullable = false, length = 100)
    private String buyerName;

    @Column(nullable = false, length = 20)
    private String buyerPhone;

    @Column(length = 100)
    private String listingId;

    @Column(nullable = false, length = 100)
    private String cropName;

    @Column(nullable = false)
    private Double quantity;

    @Column(length = 30)
    private String unit = "Quintals";

    @Column(nullable = false)
    private Double totalPrice;

    @Column(length = 50)
    private String orderDate;

    @Column(length = 50)
    private String status = "Pending"; // Pending, Confirmed, Dispatched, Delivered, Cancelled

    @Column(length = 255)
    private String deliveryAddress;

    private LocalDateTime createdAt = LocalDateTime.now();

    public BuyerOrder() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getBuyerName() { return buyerName; }
    public void setBuyerName(String buyerName) { this.buyerName = buyerName; }

    public String getBuyerPhone() { return buyerPhone; }
    public void setBuyerPhone(String buyerPhone) { this.buyerPhone = buyerPhone; }

    public String getListingId() { return listingId; }
    public void setListingId(String listingId) { this.listingId = listingId; }

    public String getCropName() { return cropName; }
    public void setCropName(String cropName) { this.cropName = cropName; }

    public Double getQuantity() { return quantity; }
    public void setQuantity(Double quantity) { this.quantity = quantity; }

    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }

    public Double getTotalPrice() { return totalPrice; }
    public void setTotalPrice(Double totalPrice) { this.totalPrice = totalPrice; }

    public String getOrderDate() { return orderDate; }
    public void setOrderDate(String orderDate) { this.orderDate = orderDate; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getDeliveryAddress() { return deliveryAddress; }
    public void setDeliveryAddress(String deliveryAddress) { this.deliveryAddress = deliveryAddress; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
