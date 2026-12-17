ALTER TABLE `products` ADD `gender` text DEFAULT 'unisex' NOT NULL;--> statement-breakpoint
ALTER TABLE `products` ADD `kit_type` text;--> statement-breakpoint
ALTER TABLE `products` ADD `rail_front_url` text;--> statement-breakpoint
ALTER TABLE `products` ADD `rail_back_url` text;--> statement-breakpoint
ALTER TABLE `products` ADD `rail_side_url` text;--> statement-breakpoint
ALTER TABLE `reviews` ADD `product_id` integer REFERENCES products(id);