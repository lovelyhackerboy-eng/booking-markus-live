CREATE TABLE `campaign_comments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`campaign_id` varchar(40) NOT NULL,
	`creator_id` varchar(40),
	`author_email` varchar(190) NOT NULL,
	`body` text NOT NULL,
	`created_at` datetime(3) NOT NULL,
	`deleted_at` datetime(3),
	CONSTRAINT `campaign_comments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `campaign_comments_campaign_idx` ON `campaign_comments` (`campaign_id`);