import {
  queryOptions,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { addNote, getNotes, updateNote, removeNote } from "./api/notes";
import { useState } from "react";
import { NewNoteInput, Note } from "@/types/note";

const notesListQueryOptions = () =>
  queryOptions({
    queryKey: ["notes"],
    queryFn: () => getNotes(),
  });

export const Route = createFileRoute("/notes")({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(notesListQueryOptions());
  },
  component: RouteComponent,
});

function RouteComponent() {
  const queryClient = useQueryClient();
  const { data: notes } = useSuspenseQuery(notesListQueryOptions());

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");

  const addMutation = useMutation<Note, Error, NewNoteInput>({
    mutationFn: (newNote) => addNote({ data: newNote }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      setTitle("");
      setContent("");
    },
  });

  const updateMutation = useMutation<
    Note,
    Error,
    { id: number; title?: string; content?: string },
    { previousNotes?: Note[] }
  >({
    mutationFn: (vars) => updateNote({ data: vars }),

    onMutate: async (updatedNote) => {
      await queryClient.cancelQueries({ queryKey: ["notes"] });

      const previousNotes = queryClient.getQueryData<Note[]>(["notes"]);

      if (previousNotes) {
        queryClient.setQueryData<Note[]>(["notes"], (oldNotes) =>
          oldNotes
            ? oldNotes.map((note) =>
                note.id === updatedNote.id ? { ...note, ...updatedNote } : note
              )
            : []
        );
      }

      return { previousNotes };
    },

    onError: (_err, _variables, context) => {
      if (context?.previousNotes) {
        queryClient.setQueryData(["notes"], context.previousNotes);
      }
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
  });

  const deleteMutation = useMutation<
    { success: boolean },
    Error,
    number,
    { previousNotes?: Note[] }
  >({
    mutationFn: (id) => removeNote({ data: { id } }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["notes"] });
      const previousNotes = queryClient.getQueryData<Note[]>(["notes"]);
      queryClient.setQueryData<Note[]>(
        ["notes"],
        (oldNotes) => oldNotes?.filter((n) => n.id !== id) ?? []
      );
      return { previousNotes };
    },
    onError: (_err, _id, context) => {
      if (context?.previousNotes) {
        queryClient.setQueryData(["notes"], context.previousNotes);
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["notes"] }),
  });

  const sortedNotes = notes
    .slice()
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  const inputClassName =
    "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200";

  const preventSubmit = !title.trim() || addMutation.isPending;

  return (
    <div className="space-y-8">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const trimmedTitle = title.trim();
          if (!trimmedTitle) return;

          addMutation.mutate({
            title: trimmedTitle,
            content: content.trim(),
          });
        }}
        className="rounded-2xl border border-slate-200 bg-slate-50/80 p-6 shadow-sm backdrop-blur"
      >
        <div className="space-y-1">
          <label
            htmlFor="note-title"
            className="block text-sm font-medium text-slate-600"
          >
            Titel
          </label>
          <input
            id="note-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Titel"
            className={inputClassName}
            disabled={addMutation.isPending}
          />
        </div>
        <div className="space-y-1">
          <label
            htmlFor="note-body"
            className="block text-sm font-medium text-slate-600"
          >
            Innehåll
          </label>
          <textarea
            id="note-body"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Vad vill du komma ihåg?"
            className={`${inputClassName} min-h-[120px] resize-y`}
            disabled={addMutation.isPending}
          />
        </div>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="submit"
            disabled={preventSubmit}
            className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
          >
            {addMutation.isPending ? "Skapar…" : "Skapa anteckning"}
          </button>
        </div>
      </form>

      <ul className="grid gap-4">
        {sortedNotes.map((note) => (
          <li
            key={note.id}
            className="group rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md transition"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <p className="text-base font-medium text-slate-900">
                  {note.title}
                </p>
                {note.content && (
                  <p className="mt-1 text-sm text-slate-600">{note.content}</p>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setEditingNote(note);
                    setEditTitle(note.title);
                    setEditContent(note.content || "");
                  }}
                  className="rounded-md bg-amber-500 px-3 py-1 text-sm font-medium text-white hover:bg-amber-400"
                >
                  Redigera
                </button>
                <button
                  onClick={() => deleteMutation.mutate(note.id)}
                  className="rounded-md bg-rose-600 px-3 py-1 text-sm font-medium text-white hover:bg-rose-500"
                >
                  Radera
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {editingNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-800 mb-4">
              Redigera anteckning
            </h2>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-600">
                  Titel
                </label>
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className={inputClassName}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600">
                  Innehåll
                </label>
                <textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className={`${inputClassName} min-h-[100px]`}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => setEditingNote(null)}
                className="rounded-md bg-slate-200 px-3 py-1 text-sm font-medium text-slate-700 hover:bg-slate-300"
              >
                Avbryt
              </button>
              <button
                onClick={() =>
                  updateMutation.mutate({
                    id: editingNote.id,
                    title: editTitle.trim(),
                    content: editContent.trim(),
                  })
                }
                className="rounded-md bg-indigo-600 px-4 py-1 text-sm font-medium text-white hover:bg-indigo-500"
              >
                {updateMutation.isPending ? "Sparar…" : "Spara ändringar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
