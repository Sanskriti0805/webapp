-- Add consultationType column to appointments table
ALTER TABLE `appointments` ADD COLUMN `consultationType` VARCHAR(191) NOT NULL DEFAULT 'physical';

-- Update existing appointments to have a default consultation type
-- You can manually update specific appointments to 'video' if needed
UPDATE `appointments` SET `consultationType` = 'physical' WHERE `consultationType` IS NULL;
