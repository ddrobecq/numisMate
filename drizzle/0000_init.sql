CREATE TABLE `banknote_image` (
	`banknote_id` integer NOT NULL,
	`side` text NOT NULL,
	`mime_type` text NOT NULL,
	`image` blob NOT NULL,
	`thumbnail` blob NOT NULL,
	PRIMARY KEY(`banknote_id`, `side`),
	FOREIGN KEY (`banknote_id`) REFERENCES `banknote`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "banknote_image_side_valid" CHECK("banknote_image"."side" IN ('front', 'back'))
);
--> statement-breakpoint
CREATE TABLE `banknote` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`country_id` integer NOT NULL,
	`currency_id` integer NOT NULL,
	`face_value` real NOT NULL,
	`issue_year` integer,
	`front_description` text,
	`back_description` text,
	`watermark_description` text,
	`width_mm` real,
	`length_mm` real,
	`condition` text,
	`notes` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`country_id`) REFERENCES `country`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`currency_id`) REFERENCES `currency`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "banknote_face_value_positive" CHECK("banknote"."face_value" > 0),
	CONSTRAINT "banknote_condition_valid" CHECK("banknote"."condition" IS NULL OR "banknote"."condition" IN ('UNC', 'AU', 'XF', 'VF', 'F', 'VG', 'G', 'P'))
);
--> statement-breakpoint
CREATE INDEX `banknote_country_idx` ON `banknote` (`country_id`);--> statement-breakpoint
CREATE INDEX `banknote_currency_idx` ON `banknote` (`currency_id`);--> statement-breakpoint
CREATE INDEX `banknote_year_idx` ON `banknote` (`issue_year`);--> statement-breakpoint
CREATE TABLE `country` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`iso_code` text,
	`name` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `country_iso_code_unique` ON `country` (`iso_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `country_name_unique` ON `country` (`name`);--> statement-breakpoint
CREATE TABLE `currency` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`iso_code` text,
	`name` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `currency_iso_code_unique` ON `currency` (`iso_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `currency_name_unique` ON `currency` (`name`);