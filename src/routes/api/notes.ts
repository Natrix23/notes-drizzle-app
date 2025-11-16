import { addNoteDB, getNotesDB, updateNoteDB, removeNoteDB } from "@/db/db";
import { createServerFn } from "@tanstack/react-start";

export const getNotes = createServerFn({
  method: "GET",
}).handler(async () => {
  return await getNotesDB();
});

export const addNote = createServerFn({
  method: "POST",
})
  .inputValidator((note: { title: string; content?: string }) => {
    if (typeof note !== "object" || note === null) {
      throw new Error("Note payload måste vara ett objekt");
    }

    const title = note.title?.trim();

    if (!title) {
      throw new Error("Titel är obligatorisk");
    }

    return {
      title,
      content:
        typeof note.content === "string"
          ? note.content.trim()
          : (note.content ?? ""),
    };
  })
  .handler(async ({ data }) => {
    return addNoteDB(data);
  });

export const updateNote = createServerFn({
  method: "POST",
})
  .inputValidator((input: { id: number; title?: string; content?: string }) => {
    if (typeof input.id !== "number" || input.id <= 0) {
      throw new Error("Ogiltigt ID");
    }

    return {
      id: input.id,
      title: input.title?.trim(),
      content: input.content?.trim(),
    };
  })
  .handler(async ({ data }) => {
    const { id, title, content } = data;
    const updates: Record<string, any> = {};
    if (title !== undefined) updates.title = title;
    if (content !== undefined) updates.content = content;

    return await updateNoteDB(id, updates);
  });

export const removeNote = createServerFn({
  method: "POST",
})
  .inputValidator((input: { id: number }) => {
    if (typeof input.id !== "number" || input.id <= 0) {
      throw new Error("Ogiltigt ID");
    }
    return input;
  })
  .handler(async ({ data }) => {
    return await removeNoteDB(data.id);
  });
