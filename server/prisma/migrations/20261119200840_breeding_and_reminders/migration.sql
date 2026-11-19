-- AlterTable
ALTER TABLE `cows` ADD COLUMN `breeding_state` ENUM('NONE', 'NOT_PREGNANT', 'INSEMINATED', 'PREGNANT') NOT NULL DEFAULT 'NONE',
    ADD COLUMN `dry_off_date` DATE NULL,
    ADD COLUMN `expected_calving_date` DATE NULL,
    ADD COLUMN `last_heat_date` DATE NULL,
    ADD COLUMN `next_heat_date` DATE NULL;

-- CreateTable
CREATE TABLE `breeding_events` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `cow_id` INTEGER NOT NULL,
    `kind` ENUM('HEAT', 'INSEMINATION', 'PREGNANCY_CHECK', 'CALVING') NOT NULL,
    `event_date` DATE NOT NULL,
    `notes` VARCHAR(1000) NULL,
    `insemination_type` ENUM('ARTIFICIAL', 'NATURAL') NULL,
    `bull_id` INTEGER NULL,
    `bull_name` VARCHAR(120) NULL,
    `semen_code` VARCHAR(80) NULL,
    `technician` VARCHAR(120) NULL,
    `cost` DECIMAL(10, 2) NULL,
    `insemination_id` INTEGER NULL,
    `check_result` ENUM('POSITIVE', 'NEGATIVE') NULL,
    `calving_outcome` ENUM('NORMAL', 'DIFFICULT', 'VET_ASSISTED') NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `breeding_events_user_id_cow_id_event_date_idx`(`user_id`, `cow_id`, `event_date`),
    INDEX `breeding_events_user_id_kind_event_date_idx`(`user_id`, `kind`, `event_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `calves` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `calving_id` INTEGER NOT NULL,
    `sex` ENUM('FEMALE', 'MALE') NOT NULL,
    `born_alive` BOOLEAN NOT NULL DEFAULT true,
    `cow_id` INTEGER NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `calves_user_id_calving_id_idx`(`user_id`, `calving_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `reminder_states` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `source_key` VARCHAR(120) NOT NULL,
    `due_date` DATE NOT NULL,
    `status` ENUM('DONE', 'SNOOZED') NOT NULL,
    `snoozed_until` DATE NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `reminder_states_user_id_due_date_idx`(`user_id`, `due_date`),
    UNIQUE INDEX `reminder_states_user_id_source_key_key`(`user_id`, `source_key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `cows_user_id_expected_calving_date_idx` ON `cows`(`user_id`, `expected_calving_date`);

-- CreateIndex
CREATE INDEX `cows_user_id_dry_off_date_idx` ON `cows`(`user_id`, `dry_off_date`);

-- CreateIndex
CREATE INDEX `cows_user_id_next_heat_date_idx` ON `cows`(`user_id`, `next_heat_date`);

-- CreateIndex
CREATE INDEX `cows_user_id_breeding_state_idx` ON `cows`(`user_id`, `breeding_state`);

-- AddForeignKey
ALTER TABLE `breeding_events` ADD CONSTRAINT `breeding_events_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `breeding_events` ADD CONSTRAINT `breeding_events_cow_id_fkey` FOREIGN KEY (`cow_id`) REFERENCES `cows`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `breeding_events` ADD CONSTRAINT `breeding_events_bull_id_fkey` FOREIGN KEY (`bull_id`) REFERENCES `cows`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `breeding_events` ADD CONSTRAINT `breeding_events_insemination_id_fkey` FOREIGN KEY (`insemination_id`) REFERENCES `breeding_events`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `calves` ADD CONSTRAINT `calves_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `calves` ADD CONSTRAINT `calves_calving_id_fkey` FOREIGN KEY (`calving_id`) REFERENCES `breeding_events`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `calves` ADD CONSTRAINT `calves_cow_id_fkey` FOREIGN KEY (`cow_id`) REFERENCES `cows`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reminder_states` ADD CONSTRAINT `reminder_states_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
