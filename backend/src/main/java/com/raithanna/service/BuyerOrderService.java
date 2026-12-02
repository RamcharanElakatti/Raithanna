package com.raithanna.service;

import com.raithanna.entity.BuyerOrder;
import com.raithanna.exception.BadRequestException;
import com.raithanna.exception.ResourceNotFoundException;
import com.raithanna.repository.BuyerOrderRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class BuyerOrderService {

    @Autowired
    private BuyerOrderRepository buyerOrderRepository;

    public List<BuyerOrder> getAllOrders() {
        return buyerOrderRepository.findAllByOrderByCreatedAtDesc();
    }

    public List<BuyerOrder> getOrdersByBuyer(String buyerPhone) {
        return buyerOrderRepository.findByBuyerPhone(buyerPhone);
    }

    public BuyerOrder createOrder(BuyerOrder order) {
        if (order.getId() == null || order.getId().isBlank()) {
            order.setId("order-" + System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 6));
        }
        if (order.getBuyerName() == null || order.getBuyerName().isBlank()) {
            throw new BadRequestException("Buyer name is required.");
        }
        if (order.getBuyerPhone() == null || order.getBuyerPhone().isBlank()) {
            throw new BadRequestException("Buyer phone number is required.");
        }
        if (order.getCropName() == null || order.getCropName().isBlank()) {
            throw new BadRequestException("Crop name is required.");
        }
        if (order.getQuantity() == null) {
            order.setQuantity(1.0);
        }
        if (order.getTotalPrice() == null) {
            order.setTotalPrice(0.0);
        }
        if (order.getStatus() == null) order.setStatus("Pending");
        if (order.getCreatedAt() == null) order.setCreatedAt(LocalDateTime.now());

        return buyerOrderRepository.save(order);
    }

    public BuyerOrder updateOrderStatus(String id, String status) {
        BuyerOrder existing = buyerOrderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + id));
        existing.setStatus(status);
        return buyerOrderRepository.save(existing);
    }
}
