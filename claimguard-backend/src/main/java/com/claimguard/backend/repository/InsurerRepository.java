package com.claimguard.backend.repository;

import com.claimguard.backend.entity.Insurer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InsurerRepository extends JpaRepository<Insurer, Long> {

    List<Insurer> findByClinicId(Long clinicId);

    List<Insurer> findByClinicIsNull();

    boolean existsByClinicIdAndNameIgnoreCase(Long clinicId, String name);

    Optional<Insurer> findFirstByClinicIdAndNameIgnoreCase(Long clinicId, String name);
}