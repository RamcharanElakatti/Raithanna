package com.raithanna.controller;

import com.raithanna.dto.ApiResponse;
import com.raithanna.entity.BuyerOrder;
import com.raithanna.entity.User;
import com.raithanna.repository.UserRepository;
import com.raithanna.security.AuthenticatedUser;
import com.raithanna.service.BuyerOrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/buyer-orders")
@CrossOrigin(originPatterns = "*")
public class BuyerOrderController {

    @Autowired
    private BuyerOrderService buyerOrderService;

    @Autowired
    private UserRepository userRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<List<BuyerOrder>>> getAllOrders() {
        return ResponseEntity.ok(ApiResponse.success("Buyer orders retrieved", buyerOrderService.getAllOrders()));
    }

    @GetMapping("/buyer/{phone}")
    public ResponseEntity<ApiResponse<List<BuyerOrder>>> getOrdersByBuyer(@PathVariable String phone) {
        return ResponseEntity.ok(ApiResponse.success("Buyer orders retrieved", buyerOrderService.getOrdersByBuyer(phone)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<BuyerOrder>> createOrder(@RequestBody BuyerOrder order, Authentication authentication) {
        if (authentication != null && authentication.getPrincipal() instanceof AuthenticatedUser actor) {
            if (order.getBuyerPhone() == null || order.getBuyerPhone().isBlank()) {
                order.setBuyerPhone(actor.mobile());
            }
            if (order.getBuyerName() == null || order.getBuyerName().isBlank()) {
                User buyer = userRepository.findById(actor.id()).orElse(null);
                if (buyer != null && buyer.getFullName() != null && !buyer.getFullName().isBlank()) {
                    order.setBuyerName(buyer.getFullName());
                }
            }
        }
        return ResponseEntity.ok(ApiResponse.success("Order placed successfully", buyerOrderService.createOrder(order)));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<BuyerOrder>> updateOrderStatus(@PathVariable String id, @RequestBody Map<String, String> body) {
        String status = body.getOrDefault("status", "Confirmed");
        return ResponseEntity.ok(ApiResponse.success("Order status updated", buyerOrderService.updateOrderStatus(id, status)));
    }
}
