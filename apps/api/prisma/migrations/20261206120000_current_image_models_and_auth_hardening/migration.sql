-- Current Gemini image models + auth hardening.
--
-- `gemini-3-pro-image-preview`, which the adapter used for Nano Banana Pro, has
-- been retired by Google. The enum gains the two current tiers; no old value is
-- dropped, so existing rows stay readable.

-- AlterEnum: ModelId gains nano_banana_2_1 and nano_banana_2_lite
ALTER TABLE `generated_images` MODIFY `model` ENUM('nano_banana_pro', 'nano_banana_2_1', 'nano_banana_2', 'nano_banana_2_lite', 'nano_banana') NOT NULL;
ALTER TABLE `canvases` MODIFY `model` ENUM('nano_banana_pro', 'nano_banana_2_1', 'nano_banana_2', 'nano_banana_2_lite', 'nano_banana') NOT NULL DEFAULT 'nano_banana_2_1';
ALTER TABLE `settings` MODIFY `defaultModel` ENUM('nano_banana_pro', 'nano_banana_2_1', 'nano_banana_2', 'nano_banana_2_lite', 'nano_banana') NOT NULL DEFAULT 'nano_banana_2_1';

-- AlterTable: the previous default pointed at a host that does not exist.
-- Only rows still holding that placeholder are corrected; a configured
-- endpoint is left alone.
ALTER TABLE `settings` MODIFY `endpoint` VARCHAR(191) NOT NULL DEFAULT 'https://generativelanguage.googleapis.com/v1beta';
UPDATE `settings` SET `endpoint` = 'https://generativelanguage.googleapis.com/v1beta' WHERE `endpoint` = 'https://api.nanobanana.ai/v1';

-- AlterTable: force a password change on accounts created with a generated
-- one-time password. Existing accounts are unaffected.
ALTER TABLE `users` ADD COLUMN `mustChangePassword` BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex: keeps the expired-token sweep from scanning the whole table.
CREATE INDEX `refresh_tokens_expiresAt_idx` ON `refresh_tokens`(`expiresAt`);

-- CreateIndex: missing foreign-key index.
CREATE INDEX `tasks_assigneeId_idx` ON `tasks`(`assigneeId`);

-- AlterTable: MCP bearer tokens are stored as a sha256 hash, not in clear.
-- Existing rows cannot be migrated (a hash is one-way and the plaintext is the
-- credential), so they are dropped; the UI mints a new connector token on the
-- next visit to the MCP page. Any client holding an old token must be updated.
DELETE FROM `mcp_tokens`;
ALTER TABLE `mcp_tokens` DROP INDEX `mcp_tokens_token_key`;
ALTER TABLE `mcp_tokens` CHANGE COLUMN `token` `tokenHash` VARCHAR(191) NOT NULL;
ALTER TABLE `mcp_tokens` ADD COLUMN `prefix` VARCHAR(191) NOT NULL DEFAULT '';
CREATE UNIQUE INDEX `mcp_tokens_tokenHash_key` ON `mcp_tokens`(`tokenHash`);
