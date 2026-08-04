// src/db/schema.ts
import { relations } from 'drizzle-orm';
import { integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

// Define the 'users' table.
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  displayName: text('display_name'),
  photoUrl: text('photo_url'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Define the 'workspaces' table with a foreign key to 'users'.
export const workspaces = pgTable('workspaces', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  name: text('name').notNull(),
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Define the 'agent_tasks' table for persisting concurrent Git worktree tasks.
export const agentTasks = pgTable('agent_tasks', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  taskId: text('task_id').notNull().unique(),
  title: text('title').notNull(),
  agent: text('agent').notNull(),
  worktree: text('worktree').notNull(),
  status: text('status').notNull(), // RUNNING, COMPLETED, AWAITING_APPROVAL, FAILED
  mode: text('mode').notNull().default('native'),
  progress: integer('progress').default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

// Define relationships for the 'users' table.
export const usersRelations = relations(users, ({ many }) => ({
  workspaces: many(workspaces),
  agentTasks: many(agentTasks),
}));

// Define relationships for the 'workspaces' table.
export const workspacesRelations = relations(workspaces, ({ one }) => ({
  author: one(users, {
    fields: [workspaces.userId],
    references: [users.id],
  }),
}));

// Define relationships for the 'agentTasks' table.
export const agentTasksRelations = relations(agentTasks, ({ one }) => ({
  author: one(users, {
    fields: [agentTasks.userId],
    references: [users.id],
  }),
}));
