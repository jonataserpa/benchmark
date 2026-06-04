CREATE TYPE "gender" AS ENUM ('MALE', 'FEMALE', 'OTHER', 'NOT_INFORMED');
CREATE TYPE "marital_status" AS ENUM ('SINGLE', 'MARRIED', 'DIVORCED', 'WIDOWED', 'OTHER');
CREATE TYPE "role" AS ENUM ('ADMIN', 'OPERATOR', 'USER');

CREATE TABLE IF NOT EXISTS "users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "name" varchar(120) NOT NULL,
  "cpf" varchar(11) NOT NULL,
  "birth_date" date NOT NULL,
  "gender" "gender" NOT NULL,
  "marital_status" "marital_status" NOT NULL,
  "email" varchar(255) NOT NULL,
  "phone" varchar(20),
  "password_hash" varchar(255) NOT NULL,
  "role" "role" DEFAULT 'USER' NOT NULL,
  "failed_logins" integer DEFAULT 0 NOT NULL,
  "locked_until" timestamp,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT "users_cpf_unique" UNIQUE("cpf"),
  CONSTRAINT "users_email_unique" UNIQUE("email")
);

CREATE TABLE IF NOT EXISTS "refresh_tokens" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "token" varchar(512) NOT NULL,
  "user_id" uuid NOT NULL,
  "expires_at" timestamp NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT "refresh_tokens_token_unique" UNIQUE("token"),
  CONSTRAINT "refresh_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
);
