CREATE TABLE `activity_logs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`admin_id` integer,
	`admin_email` text NOT NULL,
	`summary` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`admin_id`) REFERENCES `admins`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `activity_logs_created_idx` ON `activity_logs` (`created_at`);--> statement-breakpoint
CREATE TABLE `banners` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`placement` text NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`subtitle` text DEFAULT '' NOT NULL,
	`cta_text` text DEFAULT '' NOT NULL,
	`cta_href` text DEFAULT '' NOT NULL,
	`desktop_image` text NOT NULL,
	`mobile_image` text DEFAULT '' NOT NULL,
	`focus` integer DEFAULT 50 NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `banners_placement_idx` ON `banners` (`placement`,`is_active`,`sort_order`);--> statement-breakpoint
CREATE TABLE `bulk_requests` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`customer_name` text NOT NULL,
	`organisation` text DEFAULT '' NOT NULL,
	`email` text NOT NULL,
	`phone` text NOT NULL,
	`product_id` integer,
	`product_name` text NOT NULL,
	`product_image` text,
	`category_name` text DEFAULT '' NOT NULL,
	`quantity` integer NOT NULL,
	`sizes` text DEFAULT '[]' NOT NULL,
	`colors` text DEFAULT '' NOT NULL,
	`customisation` text DEFAULT '' NOT NULL,
	`message` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'new' NOT NULL,
	`admin_note` text DEFAULT '' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "bulk_requests_quantity_positive" CHECK("bulk_requests"."quantity" > 0)
);
--> statement-breakpoint
CREATE INDEX `bulk_requests_status_idx` ON `bulk_requests` (`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `bulk_requests_created_idx` ON `bulk_requests` (`created_at`);--> statement-breakpoint
CREATE INDEX `bulk_requests_product_idx` ON `bulk_requests` (`product_id`);--> statement-breakpoint
ALTER TABLE `admins` ADD `name` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `admins` ADD `password_hash` text;--> statement-breakpoint
ALTER TABLE `admins` ADD `password_base` text;--> statement-breakpoint
ALTER TABLE `products` ADD `features` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `products` ADD `specifications` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `reviews` ADD `status` text DEFAULT 'pending' NOT NULL;--> statement-breakpoint
CREATE INDEX `reviews_status_idx` ON `reviews` (`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `reviews_product_idx` ON `reviews` (`product_id`);--> statement-breakpoint
UPDATE `reviews` SET `status` = CASE WHEN `is_published` = 1 THEN 'approved' ELSE 'hidden' END;
--> statement-breakpoint
-- The homepage pictures that used to be written into the code, now editable under Banners.
INSERT INTO `banners` (`placement`, `title`, `subtitle`, `cta_text`, `cta_href`, `desktop_image`, `focus`, `sort_order`) VALUES
('category', 'National Teams', '', '', '/shop?category=national-teams', '/banners/national-teams.webp', 50, 0),
('category', 'Custom Jerseys', '', '', '/shop?category=custom', '/banners/custom.webp', 50, 1),
('category', 'Football Clubs', '', '', '/shop?category=football-clubs', '/banners/football-clubs.webp', 50, 2),
('promo_season', 'Your club. Match ready.', 'Current season', 'Shop the season', '/shop?season=current', '/demo/photos/season.webp', 50, 0),
('promo_national', 'Wear your flag', 'National teams', 'Find your team', '/shop?category=national-teams', '/demo/photos/national.webp', 58, 0),
('promo_custom', 'Your name. Your number.', 'Custom jerseys', 'Make it yours', '/shop?category=custom', '/demo/photos/custom.webp', 76, 0),
('strip', '', '', '', '', '/demo/photos/pitch.webp', 50, 0);
--> statement-breakpoint
-- A hero photo previously chosen in Settings becomes a hero banner.
INSERT INTO `banners` (`placement`, `cta_text`, `cta_href`, `desktop_image`)
SELECT 'hero', 'Shop Now', '/shop', json_extract(`value`, '$') FROM `site_settings`
WHERE `key` = 'heroImageUrl' AND json_extract(`value`, '$') <> '';
