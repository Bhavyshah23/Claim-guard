package com.claimguard.backend.repository;

import com.claimguard.backend.entity.ProcedureCode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProcedureCodeRepository extends JpaRepository<ProcedureCode, Long> {

    List<ProcedureCode> findByClinicId(Long clinicId);

    List<ProcedureCode> findByClinicIsNull();

    Optional<ProcedureCode> findByClinicIdAndCodeIgnoreCase(Long clinicId, String code);

    boolean existsByClinicIdAndCodeIgnoreCase(Long clinicId, String code);
}