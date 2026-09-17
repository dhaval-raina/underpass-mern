-- CreateTable
CREATE TABLE `underpasses` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `underpass_name` VARCHAR(255) NULL,
    `device_id` VARCHAR(255) NULL,
    `mac_id` VARCHAR(255) NULL,
    `zone_id` INTEGER NULL,
    `zones_id` INTEGER NULL,
    `ward_id` INTEGER NULL,
    `description` TEXT NULL,
    `address` TEXT NULL,
    `latitude` VARCHAR(255) NULL,
    `longitude` VARCHAR(255) NULL,
    `status` BOOLEAN NOT NULL DEFAULT true,
    `percentage` INTEGER NULL,
    `barrier_status` VARCHAR(255) NULL,
    `water_status` VARCHAR(255) NULL,
    `rtsp_url` VARCHAR(100) NULL,
    `height` VARCHAR(255) NULL,
    `closing_height` VARCHAR(255) NULL,
    `lidar_distance` INTEGER NULL,
    `underpass_status` INTEGER NOT NULL DEFAULT 1,
    `underpass_status_updated_at` DATETIME(3) NULL,
    `ota_status` INTEGER NULL,
    `is_calibrate_required` INTEGER NULL,
    `calibrate_data` BIGINT NULL,
    `is_lidar` INTEGER NULL,
    `lidar_calibrate_data` BIGINT NULL,
    `ota_updated_at` DATETIME(3) NULL,
    `submersible_updated_at` DATETIME(3) NULL,
    `lidar_updated_at` DATETIME(3) NULL,
    `manual_barrier_sms` TEXT NULL,
    `slaves` JSON NULL,
    `deleted_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `underpasses_device_id_idx`(`device_id`),
    INDEX `underpasses_mac_id_idx`(`mac_id`),
    INDEX `underpasses_zones_id_idx`(`zones_id`),
    INDEX `underpasses_ward_id_idx`(`ward_id`),
    INDEX `underpasses_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `underpass_history` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `u_id` INTEGER NOT NULL,
    `percentage` INTEGER NULL,
    `barrier_status` VARCHAR(255) NULL,
    `lidar_distance` INTEGER NULL,
    `submersible_value` INTEGER NULL,
    `version` INTEGER NULL,
    `action` BOOLEAN NULL,
    `water_status` VARCHAR(255) NULL,
    `slaves` JSON NULL,
    `incoming_json` JSON NULL,
    `deleted_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `underpass_history_u_id_created_at_idx`(`u_id`, `created_at`),
    INDEX `underpass_history_created_at_idx`(`created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `barrier_manual_controls` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `device_id` INTEGER NOT NULL,
    `underpass_id` INTEGER NULL,
    `action` VARCHAR(10) NOT NULL,
    `flag` BOOLEAN NOT NULL DEFAULT false,
    `count` INTEGER NOT NULL DEFAULT 0,
    `user_id` INTEGER NOT NULL,
    `deleted_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `barrier_manual_controls_device_id_count_created_at_idx`(`device_id`, `count`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `zones` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(255) NOT NULL,
    `deleted_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `wards` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `zones_id` INTEGER NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `deleted_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cameras` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `underpass_id` INTEGER NOT NULL,
    `label` VARCHAR(255) NOT NULL,
    `rtsp_url` VARCHAR(255) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `macdevices` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `mac_address` VARCHAR(255) NOT NULL,
    `deleted_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `macdevices_mac_address_key`(`mac_address`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `update_underpass_api_logs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `request_data` JSON NULL,
    `response_data` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `underpass_user` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `underpass_id` INTEGER NOT NULL,
    `user_id` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `users` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(255) NOT NULL,
    `email` VARCHAR(255) NOT NULL,
    `mobile_no` VARCHAR(255) NULL,
    `profile_image` VARCHAR(255) NULL,
    `role` VARCHAR(50) NOT NULL DEFAULT 'Visitor',
    `municipality_id` INTEGER NULL,
    `underpass_id` INTEGER NULL,
    `email_verified_at` DATETIME(3) NULL,
    `password` VARCHAR(255) NOT NULL,
    `wallet_balance` DECIMAL(10, 2) NOT NULL DEFAULT 0,
    `stripe_customer_id` VARCHAR(255) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `verify_token` VARCHAR(255) NULL,
    `remember_token` VARCHAR(100) NULL,
    `deleted_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    UNIQUE INDEX `users_mobile_no_key`(`mobile_no`),
    INDEX `users_email_idx`(`email`),
    INDEX `users_mobile_no_idx`(`mobile_no`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `underpass_history` ADD CONSTRAINT `underpass_history_u_id_fkey` FOREIGN KEY (`u_id`) REFERENCES `underpasses`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `barrier_manual_controls` ADD CONSTRAINT `barrier_manual_controls_underpass_id_fkey` FOREIGN KEY (`underpass_id`) REFERENCES `underpasses`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `wards` ADD CONSTRAINT `wards_zones_id_fkey` FOREIGN KEY (`zones_id`) REFERENCES `zones`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cameras` ADD CONSTRAINT `cameras_underpass_id_fkey` FOREIGN KEY (`underpass_id`) REFERENCES `underpasses`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `underpass_user` ADD CONSTRAINT `underpass_user_underpass_id_fkey` FOREIGN KEY (`underpass_id`) REFERENCES `underpasses`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `underpass_user` ADD CONSTRAINT `underpass_user_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `users` ADD CONSTRAINT `users_underpass_id_fkey` FOREIGN KEY (`underpass_id`) REFERENCES `underpasses`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
