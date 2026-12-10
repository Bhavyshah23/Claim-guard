package com.claimguard.backend.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "insurer", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"clinic_id", "name"})
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Insurer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Nullable so rows created before clinic scoping can be assigned on startup.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "clinic_id")
    @lombok.ToString.Exclude
    @lombok.EqualsAndHashCode.Exclude
    private Clinic clinic;

    @Column(nullable = false, length = 150)
    private String name;

    // Free-text notes on insurer-specific claim requirements
    // (e.g. "requires modifier 25 for same-day visits") - read by the rules engine later
    @Column(name = "rules_notes", columnDefinition = "TEXT")
    private String rulesNotes;
}