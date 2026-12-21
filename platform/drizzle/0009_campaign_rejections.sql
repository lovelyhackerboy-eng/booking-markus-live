CREATE TABLE `campaign_rejections` (
	`campaign_id` varchar(40) NOT NULL,
	`creator_id` varchar(40) NOT NULL,
	`reason` varchar(300) NOT NULL,
	`rejected_by` varchar(190) NOT NULL,
	`rejected_at` datetime(3) NOT NULL,
	CONSTRAINT `campaign_rejections_campaign_id_creator_id_pk` PRIMARY KEY(`campaign_id`,`creator_id`)
);
