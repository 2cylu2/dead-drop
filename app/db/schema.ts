import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
export const rooms = sqliteTable('rooms', {code:text('code').primaryKey(), version:integer('version').notNull(), state:text('state').notNull(), expires:integer('expires').notNull()});
export const sessions = sqliteTable('sessions', {id:text('id').primaryKey(), created:integer('created').notNull()});
