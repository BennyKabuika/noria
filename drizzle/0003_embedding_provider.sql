ALTER TABLE "ai_configurations" ADD COLUMN "embedding_provider" text DEFAULT 'same' NOT NULL;--> statement-breakpoint
ALTER TABLE "ai_configurations" ADD COLUMN "embedding_base_url" text;--> statement-breakpoint
ALTER TABLE "ai_configurations" ADD COLUMN "embedding_api_key_encrypted" text;