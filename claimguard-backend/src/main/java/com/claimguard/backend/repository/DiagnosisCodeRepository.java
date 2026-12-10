package com.claimguard.backend.repository;

import com.claimguard.backend.entity.DiagnosisCode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DiagnosisCodeRepository extends JpaRepository<DiagnosisCode, Long> {

    List<DiagnosisCode> findByClinicId(Long clinicId);

    List<DiagnosisCode> findByClinicIsNull();

    Optional<DiagnosisCode> findByClinicIdAndCodeIgnoreCase(Long clinicId, String code);

    boolean existsByClinicIdAndCodeIgnoreCase(Long clinicId, String code);
}