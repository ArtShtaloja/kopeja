-- AlterTable
ALTER TABLE `cows` ADD COLUMN `ear_tag_is_temporary` BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE `flock_events` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `flock_id` INTEGER NOT NULL,
    `type` VARCHAR(40) NOT NULL,
    `event_date` DATE NOT NULL,
    `data` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `flock_events_user_id_flock_id_event_date_idx`(`user_id`, `flock_id`, `event_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `cows_user_id_ear_tag_is_temporary_idx` ON `cows`(`user_id`, `ear_tag_is_temporary`);

-- AddForeignKey
ALTER TABLE `flock_events` ADD CONSTRAINT `flock_events_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `flock_events` ADD CONSTRAINT `flock_events_flock_id_fkey` FOREIGN KEY (`flock_id`) REFERENCES `flocks`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
