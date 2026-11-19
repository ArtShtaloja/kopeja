-- DropForeignKey
ALTER TABLE `feeding_plan_items` DROP FOREIGN KEY `feeding_plan_items_feed_type_id_fkey`;

-- DropIndex
DROP INDEX `feeding_plan_items_feed_type_id_fkey` ON `feeding_plan_items`;

-- AddForeignKey
ALTER TABLE `feeding_plan_items` ADD CONSTRAINT `feeding_plan_items_feed_type_id_fkey` FOREIGN KEY (`feed_type_id`) REFERENCES `feed_types`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
