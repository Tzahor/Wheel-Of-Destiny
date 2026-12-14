CREATE TABLE `character_ladder` (
	`owner` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`race` text NOT NULL,
	`level` integer NOT NULL,
	`wins` integer NOT NULL,
	`score` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `ladder_order` ON `character_ladder` (`score`,`name`,`owner`);