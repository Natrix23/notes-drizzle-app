import { notesTable } from "@/db/schema";

export type Note = typeof notesTable.$inferSelect;
export type NewNoteInput = typeof notesTable.$inferInsert;
