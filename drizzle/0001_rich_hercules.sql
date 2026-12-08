-- Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged.
CREATE TABLE `uttara_activity` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`title` varchar(180) NOT NULL,
	`description` varchar(255) NOT NULL,
	`type` varchar(30) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `uttara_activity_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `uttara_agent_settings` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`display_name` varchar(120) NOT NULL,
	`tone` varchar(30) NOT NULL,
	`languages` json NOT NULL,
	`skills` json NOT NULL,
	`guardrails` json NOT NULL,
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `uttara_agent_settings_id` PRIMARY KEY(`id`),
	CONSTRAINT `uttara_agent_settings_org_id_unique` UNIQUE(`org_id`)
);
--> statement-breakpoint
CREATE TABLE `uttara_automations` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`type` varchar(40) NOT NULL,
	`name` varchar(120) NOT NULL,
	`description` varchar(255) NOT NULL,
	`active` boolean NOT NULL DEFAULT true,
	`delay_minutes` int NOT NULL DEFAULT 30,
	`sent` int NOT NULL DEFAULT 0,
	`replied` int NOT NULL DEFAULT 0,
	`resolved` int NOT NULL DEFAULT 0,
	`impact_paise` int NOT NULL DEFAULT 0,
	`template` text NOT NULL,
	CONSTRAINT `uttara_automations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `uttara_connections` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`provider` varchar(40) NOT NULL,
	`kind` varchar(30) NOT NULL,
	`status` varchar(40) NOT NULL DEFAULT 'connected_simulated',
	`last_sync_at` datetime,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `uttara_connections_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `uttara_conversations` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`customer_id` varchar(36) NOT NULL,
	`channel` varchar(20) NOT NULL,
	`language` varchar(4) NOT NULL,
	`intent` varchar(50) NOT NULL,
	`lane` varchar(30) NOT NULL,
	`handled_by` varchar(20) NOT NULL DEFAULT 'ai',
	`order_number` varchar(40),
	`ai_paused` boolean NOT NULL DEFAULT false,
	`unread` int NOT NULL DEFAULT 0,
	`outcome` varchar(120),
	`last_message_at` datetime NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `uttara_conversations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `uttara_customers` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`name` varchar(160) NOT NULL,
	`phone` varchar(20) NOT NULL,
	`email` varchar(320),
	`city` varchar(80) NOT NULL,
	`language` varchar(4) NOT NULL DEFAULT 'en',
	`pincode` varchar(10) NOT NULL,
	`orders_count` int NOT NULL DEFAULT 0,
	`total_paise` int NOT NULL DEFAULT 0,
	`marketing_opt_in` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `uttara_customers_id` PRIMARY KEY(`id`),
	CONSTRAINT `uttara_customers_org_phone` UNIQUE(`org_id`,`phone`)
);
--> statement-breakpoint
CREATE TABLE `uttara_invitations` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`email` varchar(320) NOT NULL,
	`role` varchar(30) NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`expires_at` datetime NOT NULL,
	`accepted_at` datetime,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `uttara_invitations_id` PRIMARY KEY(`id`),
	CONSTRAINT `uttara_invitations_token_hash_unique` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `uttara_knowledge` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`title` varchar(220) NOT NULL,
	`category` varchar(40) NOT NULL,
	`body` text NOT NULL,
	`status` varchar(20) NOT NULL DEFAULT 'published',
	`version` int NOT NULL DEFAULT 1,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `uttara_knowledge_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `uttara_memberships` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`role` enum('owner','support_lead','agent','analyst') NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `uttara_memberships_id` PRIMARY KEY(`id`),
	CONSTRAINT `uttara_memberships_user_org` UNIQUE(`user_id`,`org_id`)
);
--> statement-breakpoint
CREATE TABLE `uttara_messages` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`conversation_id` varchar(36) NOT NULL,
	`author_type` varchar(20) NOT NULL,
	`body` text NOT NULL,
	`language` varchar(4) NOT NULL,
	`kb_source` varchar(36),
	`internal` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `uttara_messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `uttara_notifications` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`title` varchar(180) NOT NULL,
	`description` varchar(255) NOT NULL,
	`type` varchar(30) NOT NULL,
	`read_at` datetime,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `uttara_notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `uttara_orders` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`number` varchar(40) NOT NULL,
	`customer_id` varchar(36) NOT NULL,
	`city` varchar(80) NOT NULL,
	`total_paise` int NOT NULL,
	`payment_mode` varchar(20) NOT NULL,
	`cod_status` varchar(30) NOT NULL,
	`status` varchar(30) NOT NULL,
	`courier` varchar(60) NOT NULL,
	`awb` varchar(80) NOT NULL,
	`placed_at` datetime NOT NULL,
	`pincode` varchar(10) NOT NULL,
	`address_json` json NOT NULL,
	`scans_json` json NOT NULL,
	`items_json` json NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `uttara_orders_id` PRIMARY KEY(`id`),
	CONSTRAINT `uttara_orders_org_number` UNIQUE(`org_id`,`number`)
);
--> statement-breakpoint
CREATE TABLE `uttara_organizations` (
	`id` varchar(36) NOT NULL,
	`name` varchar(180) NOT NULL,
	`slug` varchar(80) NOT NULL,
	`category` varchar(80) NOT NULL,
	`timezone` varchar(64) NOT NULL DEFAULT 'Asia/Kolkata',
	`human_support_hours` varchar(120) NOT NULL DEFAULT '09:00-21:00',
	`ai_enabled` boolean NOT NULL DEFAULT true,
	`resolution_rate_paise` int NOT NULL DEFAULT 600,
	`is_demo` boolean NOT NULL DEFAULT true,
	`onboarding_completed_at` datetime,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `uttara_organizations_id` PRIMARY KEY(`id`),
	CONSTRAINT `uttara_organizations_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `uttara_outbox` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`channel` varchar(20) NOT NULL,
	`recipient` varchar(200) NOT NULL,
	`body` text NOT NULL,
	`status` varchar(20) NOT NULL DEFAULT 'queued',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `uttara_outbox_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `uttara_password_reset_tokens` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`expires_at` datetime NOT NULL,
	`used_at` datetime,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `uttara_password_reset_tokens_id` PRIMARY KEY(`id`),
	CONSTRAINT `uttara_password_reset_tokens_token_hash_unique` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `uttara_resolutions` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`conversation_id` varchar(36) NOT NULL,
	`customer_name` varchar(160) NOT NULL,
	`outcome` varchar(100) NOT NULL,
	`reason` text NOT NULL,
	`date` datetime NOT NULL,
	`billable` boolean NOT NULL DEFAULT true,
	`disputed` boolean NOT NULL DEFAULT false,
	`dispute_note` text,
	`rate_paise` int NOT NULL DEFAULT 600,
	CONSTRAINT `uttara_resolutions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `uttara_returns` (
	`id` varchar(36) NOT NULL,
	`org_id` varchar(36) NOT NULL,
	`order_id` varchar(36) NOT NULL,
	`type` varchar(20) NOT NULL,
	`reason` varchar(240) NOT NULL,
	`status` varchar(40) NOT NULL,
	`amount_paise` int NOT NULL DEFAULT 0,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `uttara_returns_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `uttara_sessions` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`active_org_id` varchar(36),
	`expires_at` datetime NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`last_seen_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `uttara_sessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `uttara_sessions_token_hash_unique` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `uttara_users` (
	`id` varchar(36) NOT NULL,
	`email` varchar(320) NOT NULL,
	`name` varchar(160) NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`is_platform_admin` boolean NOT NULL DEFAULT false,
	`theme` varchar(20) NOT NULL DEFAULT 'system',
	`failed_attempts` int NOT NULL DEFAULT 0,
	`locked_until` datetime,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `uttara_users_id` PRIMARY KEY(`id`),
	CONSTRAINT `uttara_users_email_unique` UNIQUE(`email`)
);
