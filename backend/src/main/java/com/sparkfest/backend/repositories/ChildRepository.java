package com.sparkfest.backend.repositories;

import com.sparkfest.backend.models.Child;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ChildRepository extends JpaRepository<Child, Long> {

    List<Child> findByIsActiveTrueOrderByIdAsc();

    Optional<Child> findByIdAndIsActiveTrue(Long id);
}
