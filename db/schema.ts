import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

export const ladder = sqliteTable("character_ladder", {
  owner: text("owner").primaryKey(),
  name: text("name").notNull(),
  race: text("race").notNull(),
  level: integer("level").notNull(),
  wins: integer("wins").notNull(),
  portrait: text("portrait"),
  score: integer("score").notNull(),
}, t => [index("ladder_order").on(t.score, t.name, t.owner)]);
