-- CreateTable
CREATE TABLE `users` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `email` VARCHAR(190) NOT NULL,
    `password_hash` VARCHAR(100) NOT NULL,
    `owner_name` VARCHAR(120) NOT NULL DEFAULT '',
    `farm_name` VARCHAR(120) NOT NULL DEFAULT '',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sessions` (
    `sid` VARCHAR(128) NOT NULL,
    `user_id` INTEGER NULL,
    `data` TEXT NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,

    INDEX `sessions_expires_at_idx`(`expires_at`),
    INDEX `sessions_user_id_idx`(`user_id`),
    PRIMARY KEY (`sid`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `locations` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `locations_user_id_name_key`(`user_id`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `custom_breeds` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `species` ENUM('COW', 'CHICKEN') NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `custom_breeds_user_id_species_name_key`(`user_id`, `species`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cows` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `ear_tag` VARCHAR(40) NOT NULL,
    `name` VARCHAR(80) NULL,
    `category` ENUM('COW', 'HEIFER', 'CALF', 'BULL') NOT NULL,
    `sex` ENUM('FEMALE', 'MALE') NOT NULL,
    `breed` VARCHAR(80) NULL,
    `date_of_birth` DATE NULL,
    `color_markings` VARCHAR(200) NULL,
    `purpose` ENUM('MILK', 'MEAT', 'BOTH') NOT NULL DEFAULT 'MILK',
    `location_id` INTEGER NULL,
    `origin` ENUM('BORN_ON_FARM', 'BOUGHT') NOT NULL DEFAULT 'BORN_ON_FARM',
    `purchase_date` DATE NULL,
    `seller` VARCHAR(120) NULL,
    `purchase_price` DECIMAL(10, 2) NULL,
    `mother_id` INTEGER NULL,
    `mother_ear_tag` VARCHAR(40) NULL,
    `father_id` INTEGER NULL,
    `father_ear_tag` VARCHAR(40) NULL,
    `registration_number` VARCHAR(60) NULL,
    `notes` TEXT NULL,
    `status` ENUM('ACTIVE', 'SOLD', 'DEAD', 'SLAUGHTERED') NOT NULL DEFAULT 'ACTIVE',
    `status_date` DATE NULL,
    `status_reason` VARCHAR(300) NULL,
    `sale_price` DECIMAL(10, 2) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `cows_user_id_status_idx`(`user_id`, `status`),
    INDEX `cows_user_id_category_idx`(`user_id`, `category`),
    INDEX `cows_user_id_name_idx`(`user_id`, `name`),
    INDEX `cows_user_id_location_id_idx`(`user_id`, `location_id`),
    INDEX `cows_user_id_breed_idx`(`user_id`, `breed`),
    INDEX `cows_user_id_created_at_idx`(`user_id`, `created_at`),
    UNIQUE INDEX `cows_user_id_ear_tag_key`(`user_id`, `ear_tag`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cow_photos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `cow_id` INTEGER NOT NULL,
    `path` VARCHAR(255) NOT NULL,
    `thumb_path` VARCHAR(255) NOT NULL,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `cow_photos_user_id_cow_id_sort_order_idx`(`user_id`, `cow_id`, `sort_order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cow_events` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `cow_id` INTEGER NOT NULL,
    `type` VARCHAR(40) NOT NULL,
    `event_date` DATE NOT NULL,
    `data` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `cow_events_user_id_cow_id_event_date_idx`(`user_id`, `cow_id`, `event_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `flocks` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `breed` VARCHAR(80) NULL,
    `purpose` ENUM('EGGS', 'MEAT', 'BOTH') NOT NULL DEFAULT 'EGGS',
    `acquired_date` DATE NULL,
    `starting_count` INTEGER NOT NULL,
    `current_count` INTEGER NOT NULL,
    `location_id` INTEGER NULL,
    `photo_path` VARCHAR(255) NULL,
    `thumb_path` VARCHAR(255) NULL,
    `notes` TEXT NULL,
    `status` ENUM('ACTIVE', 'ARCHIVED') NOT NULL DEFAULT 'ACTIVE',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `flocks_user_id_status_idx`(`user_id`, `status`),
    INDEX `flocks_user_id_name_idx`(`user_id`, `name`),
    INDEX `flocks_user_id_created_at_idx`(`user_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `flock_mortality` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `flock_id` INTEGER NOT NULL,
    `date` DATE NOT NULL,
    `count` INTEGER NOT NULL,
    `cause` VARCHAR(200) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `flock_mortality_user_id_flock_id_date_idx`(`user_id`, `flock_id`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `locations` ADD CONSTRAINT `locations_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `custom_breeds` ADD CONSTRAINT `custom_breeds_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cows` ADD CONSTRAINT `cows_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cows` ADD CONSTRAINT `cows_location_id_fkey` FOREIGN KEY (`location_id`) REFERENCES `locations`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cows` ADD CONSTRAINT `cows_mother_id_fkey` FOREIGN KEY (`mother_id`) REFERENCES `cows`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cows` ADD CONSTRAINT `cows_father_id_fkey` FOREIGN KEY (`father_id`) REFERENCES `cows`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cow_photos` ADD CONSTRAINT `cow_photos_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cow_photos` ADD CONSTRAINT `cow_photos_cow_id_fkey` FOREIGN KEY (`cow_id`) REFERENCES `cows`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cow_events` ADD CONSTRAINT `cow_events_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cow_events` ADD CONSTRAINT `cow_events_cow_id_fkey` FOREIGN KEY (`cow_id`) REFERENCES `cows`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `flocks` ADD CONSTRAINT `flocks_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `flocks` ADD CONSTRAINT `flocks_location_id_fkey` FOREIGN KEY (`location_id`) REFERENCES `locations`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `flock_mortality` ADD CONSTRAINT `flock_mortality_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `flock_mortality` ADD CONSTRAINT `flock_mortality_flock_id_fkey` FOREIGN KEY (`flock_id`) REFERENCES `flocks`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
