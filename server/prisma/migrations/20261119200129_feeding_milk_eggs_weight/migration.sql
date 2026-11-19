-- CreateTable
CREATE TABLE `feed_types` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `unit` VARCHAR(16) NOT NULL DEFAULT 'kg',
    `price_per_kg` DECIMAL(8, 3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `feed_types_user_id_name_key`(`user_id`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `feeding_plans` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `species` ENUM('COW', 'CHICKEN') NOT NULL,
    `notes` VARCHAR(500) NULL,
    `archived_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `feeding_plans_user_id_name_key`(`user_id`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `feeding_plan_items` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `plan_id` INTEGER NOT NULL,
    `feed_type_id` INTEGER NOT NULL,
    `daily_amount` DECIMAL(8, 3) NOT NULL,

    INDEX `feeding_plan_items_user_id_plan_id_idx`(`user_id`, `plan_id`),
    UNIQUE INDEX `feeding_plan_items_plan_id_feed_type_id_key`(`plan_id`, `feed_type_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `feeding_assignments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `plan_id` INTEGER NOT NULL,
    `cow_id` INTEGER NULL,
    `flock_id` INTEGER NULL,
    `start_date` DATE NOT NULL,
    `end_date` DATE NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `feeding_assignments_user_id_cow_id_end_date_idx`(`user_id`, `cow_id`, `end_date`),
    INDEX `feeding_assignments_user_id_flock_id_end_date_idx`(`user_id`, `flock_id`, `end_date`),
    INDEX `feeding_assignments_user_id_plan_id_end_date_idx`(`user_id`, `plan_id`, `end_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `feeding_logs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `cow_id` INTEGER NULL,
    `flock_id` INTEGER NULL,
    `log_date` DATE NOT NULL,
    `kind` ENUM('AS_PLAN', 'EXCEPTION') NOT NULL,
    `feed_type_id` INTEGER NULL,
    `delta_amount` DECIMAL(8, 3) NULL,
    `notes` VARCHAR(500) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `feeding_logs_user_id_cow_id_log_date_idx`(`user_id`, `cow_id`, `log_date`),
    INDEX `feeding_logs_user_id_flock_id_log_date_idx`(`user_id`, `flock_id`, `log_date`),
    INDEX `feeding_logs_user_id_log_date_idx`(`user_id`, `log_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `milk_entries` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `cow_id` INTEGER NOT NULL,
    `entry_date` DATE NOT NULL,
    `morning_l` DECIMAL(5, 1) NULL,
    `evening_l` DECIMAL(5, 1) NULL,
    `total_l` DECIMAL(6, 1) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `milk_entries_user_id_entry_date_idx`(`user_id`, `entry_date`),
    UNIQUE INDEX `milk_entries_user_id_cow_id_entry_date_key`(`user_id`, `cow_id`, `entry_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `milk_farm_totals` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `entry_date` DATE NOT NULL,
    `total_l` DECIMAL(8, 1) NOT NULL,
    `notes` VARCHAR(300) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `milk_farm_totals_user_id_entry_date_key`(`user_id`, `entry_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `egg_entries` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `flock_id` INTEGER NOT NULL,
    `entry_date` DATE NOT NULL,
    `eggs_total` INTEGER NOT NULL,
    `eggs_broken` INTEGER NOT NULL DEFAULT 0,
    `hens_count` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `egg_entries_user_id_entry_date_idx`(`user_id`, `entry_date`),
    UNIQUE INDEX `egg_entries_user_id_flock_id_entry_date_key`(`user_id`, `flock_id`, `entry_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `weight_entries` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `cow_id` INTEGER NOT NULL,
    `weigh_date` DATE NOT NULL,
    `weight_kg` DECIMAL(6, 1) NOT NULL,
    `is_estimated` BOOLEAN NOT NULL DEFAULT false,
    `notes` VARCHAR(300) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `weight_entries_user_id_cow_id_weigh_date_idx`(`user_id`, `cow_id`, `weigh_date`),
    INDEX `weight_entries_user_id_weigh_date_idx`(`user_id`, `weigh_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `feed_types` ADD CONSTRAINT `feed_types_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `feeding_plans` ADD CONSTRAINT `feeding_plans_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `feeding_plan_items` ADD CONSTRAINT `feeding_plan_items_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `feeding_plan_items` ADD CONSTRAINT `feeding_plan_items_plan_id_fkey` FOREIGN KEY (`plan_id`) REFERENCES `feeding_plans`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `feeding_plan_items` ADD CONSTRAINT `feeding_plan_items_feed_type_id_fkey` FOREIGN KEY (`feed_type_id`) REFERENCES `feed_types`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `feeding_assignments` ADD CONSTRAINT `feeding_assignments_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `feeding_assignments` ADD CONSTRAINT `feeding_assignments_plan_id_fkey` FOREIGN KEY (`plan_id`) REFERENCES `feeding_plans`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `feeding_assignments` ADD CONSTRAINT `feeding_assignments_cow_id_fkey` FOREIGN KEY (`cow_id`) REFERENCES `cows`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `feeding_assignments` ADD CONSTRAINT `feeding_assignments_flock_id_fkey` FOREIGN KEY (`flock_id`) REFERENCES `flocks`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `feeding_logs` ADD CONSTRAINT `feeding_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `feeding_logs` ADD CONSTRAINT `feeding_logs_cow_id_fkey` FOREIGN KEY (`cow_id`) REFERENCES `cows`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `feeding_logs` ADD CONSTRAINT `feeding_logs_flock_id_fkey` FOREIGN KEY (`flock_id`) REFERENCES `flocks`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `feeding_logs` ADD CONSTRAINT `feeding_logs_feed_type_id_fkey` FOREIGN KEY (`feed_type_id`) REFERENCES `feed_types`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `milk_entries` ADD CONSTRAINT `milk_entries_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `milk_entries` ADD CONSTRAINT `milk_entries_cow_id_fkey` FOREIGN KEY (`cow_id`) REFERENCES `cows`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `milk_farm_totals` ADD CONSTRAINT `milk_farm_totals_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `egg_entries` ADD CONSTRAINT `egg_entries_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `egg_entries` ADD CONSTRAINT `egg_entries_flock_id_fkey` FOREIGN KEY (`flock_id`) REFERENCES `flocks`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `weight_entries` ADD CONSTRAINT `weight_entries_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `weight_entries` ADD CONSTRAINT `weight_entries_cow_id_fkey` FOREIGN KEY (`cow_id`) REFERENCES `cows`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
