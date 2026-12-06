// Task status vocabulary shared across the tasks UI and the API layer.
// (The former local Zustand store + mock seed were removed once tasks moved
// to the server via `@/lib/hooks/tasks`.)

export type TaskStatus = 'todo' | 'doing' | 'review' | 'done';
export const TASK_STATUSES: TaskStatus[] = ['todo', 'doing', 'review', 'done'];
