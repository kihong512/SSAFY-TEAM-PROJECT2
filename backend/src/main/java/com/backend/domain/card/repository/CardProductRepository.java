package com.backend.domain.card.repository;

import com.backend.domain.card.entity.CardProduct;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CardProductRepository extends JpaRepository<CardProduct, Long> {

    Optional<CardProduct> findByCardProductCode(String cardProductCode);
}
