-- CreateTable
CREATE TABLE `vaccine_templates` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `species` ENUM('COW', 'CHICKEN') NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `repeat_interval_days` INTEGER NULL,
    `notes` VARCHAR(300) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `vaccine_templates_user_id_species_name_key`(`user_id`, `species`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `health_records` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `kind` ENUM('VACCINATION', 'TREATMENT', 'VET_VISIT') NOT NULL,
    `cow_id` INTEGER NULL,
    `flock_id` INTEGER NULL,
    `record_date` DATE NOT NULL,
    `vaccine_template_id` INTEGER NULL,
    `vaccine_name` VARCHAR(120) NULL,
    `vaccine_key` VARCHAR(160) NULL,
    `batch_number` VARCHAR(80) NULL,
    `next_due_date` DATE NULL,
    `dose` VARCHAR(80) NULL,
    `vet_name` VARCHAR(120) NULL,
    `cost` DECIMAL(10, 2) NULL,
    `notes` TEXT NULL,
    `diagnosis` VARCHAR(200) NULL,
    `treatment` VARCHAR(300) NULL,
    `medicine` VARCHAR(160) NULL,
    `duration` VARCHAR(80) NULL,
    `withdrawal_milk_days` INTEGER NULL,
    `withdrawal_eggs_days` INTEGER NULL,
    `withdrawal_meat_days` INTEGER NULL,
    `withdrawal_milk_until` DATE NULL,
    `withdrawal_eggs_until` DATE NULL,
    `withdrawal_meat_until` DATE NULL,
    `bulk_group_id` VARCHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `health_records_user_id_record_date_idx`(`user_id`, `record_date`),
    INDEX `health_records_user_id_kind_record_date_idx`(`user_id`, `kind`, `record_date`),
    INDEX `health_records_user_id_cow_id_record_date_idx`(`user_id`, `cow_id`, `record_date`),
    INDEX `health_records_user_id_flock_id_record_date_idx`(`user_id`, `flock_id`, `record_date`),
    INDEX `health_records_user_id_cow_id_vaccine_key_record_date_idx`(`user_id`, `cow_id`, `vaccine_key`, `record_date`),
    INDEX `health_records_user_id_flock_id_vaccine_key_record_date_idx`(`user_id`, `flock_id`, `vaccine_key`, `record_date`),
    INDEX `health_records_user_id_kind_next_due_date_idx`(`user_id`, `kind`, `next_due_date`),
    INDEX `health_records_user_id_withdrawal_milk_until_idx`(`user_id`, `withdrawal_milk_until`),
    INDEX `health_records_user_id_withdrawal_eggs_until_idx`(`user_id`, `withdrawal_eggs_until`),
    INDEX `health_records_user_id_withdrawal_meat_until_idx`(`user_id`, `withdrawal_meat_until`),
    INDEX `health_records_user_id_vet_name_idx`(`user_id`, `vet_name`),
    INDEX `health_records_bulk_group_id_idx`(`bulk_group_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `documents` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `cow_id` INTEGER NULL,
    `flock_id` INTEGER NULL,
    `health_record_id` INTEGER NULL,
    `title` VARCHAR(160) NOT NULL,
    `doc_type` ENUM('PASSPORT', 'REGISTRATION', 'PURCHASE', 'HEALTH', 'OTHER') NOT NULL DEFAULT 'OTHER',
    `doc_date` DATE NULL,
    `notes` VARCHAR(1000) NULL,
    `original_name` VARCHAR(255) NOT NULL,
    `mime` VARCHAR(100) NOT NULL,
    `size_bytes` INTEGER NOT NULL,
    `path` VARCHAR(255) NOT NULL,
    `thumb_path` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `documents_user_id_cow_id_created_at_idx`(`user_id`, `cow_id`, `created_at`),
    INDEX `documents_user_id_flock_id_created_at_idx`(`user_id`, `flock_id`, `created_at`),
    INDEX `documents_user_id_health_record_id_idx`(`user_id`, `health_record_id`),
    INDEX `documents_user_id_path_idx`(`user_id`, `path`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `vaccine_templates` ADD CONSTRAINT `vaccine_templates_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `health_records` ADD CONSTRAINT `health_records_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `health_records` ADD CONSTRAINT `health_records_cow_id_fkey` FOREIGN KEY (`cow_id`) REFERENCES `cows`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `health_records` ADD CONSTRAINT `health_records_flock_id_fkey` FOREIGN KEY (`flock_id`) REFERENCES `flocks`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `health_records` ADD CONSTRAINT `health_records_vaccine_template_id_fkey` FOREIGN KEY (`vaccine_template_id`) REFERENCES `vaccine_templates`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `documents` ADD CONSTRAINT `documents_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `documents` ADD CONSTRAINT `documents_cow_id_fkey` FOREIGN KEY (`cow_id`) REFERENCES `cows`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `documents` ADD CONSTRAINT `documents_flock_id_fkey` FOREIGN KEY (`flock_id`) REFERENCES `flocks`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `documents` ADD CONSTRAINT `documents_health_record_id_fkey` FOREIGN KEY (`health_record_id`) REFERENCES `health_records`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
