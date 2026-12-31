CREATE TABLE `talo_records` (
	`owner` text NOT NULL,
	`kind` text NOT NULL,
	`id` text NOT NULL,
	`data` text NOT NULL,
	`rev` integer NOT NULL,
	`updated` text NOT NULL,
	`resume_id` text,
	PRIMARY KEY(`owner`, `kind`, `id`)
);
--> statement-breakpoint
CREATE INDEX `talo_links` ON `talo_records` (`owner`,`resume_id`);