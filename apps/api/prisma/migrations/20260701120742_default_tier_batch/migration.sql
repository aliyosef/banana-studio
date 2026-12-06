-- AlterTable
ALTER TABLE `settings` MODIFY `defaultTier` ENUM('standard', 'flex', 'batch') NOT NULL DEFAULT 'batch';
