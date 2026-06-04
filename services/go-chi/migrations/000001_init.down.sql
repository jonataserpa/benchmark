ALTER TABLE "refresh_tokens" DROP CONSTRAINT IF EXISTS "refresh_tokens_user_id_fkey";
DROP TABLE IF EXISTS "refresh_tokens";
DROP TABLE IF EXISTS "users";
DROP TYPE IF EXISTS "Role";
DROP TYPE IF EXISTS "MaritalStatus";
DROP TYPE IF EXISTS "Gender";
