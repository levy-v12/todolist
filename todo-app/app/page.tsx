import { Suspense } from "react";
import { redirect } from "next/navigation";
import { hasGoogleOAuthEnv } from "@/lib/google-calendar";
import { createClient } from "@/lib/supabase/server";
import type {
  GoogleCalendarConnectionInfo,
  TodoRecord,
} from "@/lib/todo-views";
import { TodoWorkspace } from "./todo-workspace";

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
          <p className="text-sm font-medium text-slate-600">
            Đang tải không gian làm việc...
          </p>
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  let todos: TodoRecord[] = [];
  let loadError = false;

  const { data: fullTodos, error: fullError } = await supabase
    .from("todos")
    .select(
      "id, title, is_done, created_at, due_at, google_event_id, google_event_link, content, attachments, reminder_minutes, status, priority, category, start_at",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (fullError) {
    // Tương thích ngược nếu database chưa chạy các migration mới nhất: thiếu
    // cột mới thì status suy ra từ is_done, priority/category/start_at là null.
    const { data: scheduleTodos, error: scheduleError } = await supabase
      .from("todos")
      .select(
        "id, title, is_done, created_at, due_at, google_event_id, google_event_link",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (scheduleError) {
      const { data: basicTodos, error: basicError } = await supabase
        .from("todos")
        .select("id, title, is_done, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (basicError) {
        loadError = true;
      } else {
        todos = basicTodos ?? [];
      }
    } else {
      todos = scheduleTodos ?? [];
    }
  } else {
    todos = fullTodos ?? [];
  }

  const googleConnection: GoogleCalendarConnectionInfo = {
    enabled: false,
    googleEmail: null,
    hasOAuthConfig: hasGoogleOAuthEnv(),
    needsReauth: false,
  };

  type ConnectionState = {
    enabled: boolean;
    mode: string;
    google_email: string | null;
    needs_reauth?: boolean;
  };
  // Không chọn cột token: trình duyệt chỉ nhận trạng thái không nhạy cảm.
  const connResult = await supabase
    .from("google_calendar_connections")
    .select("enabled, mode, google_email, needs_reauth")
    .eq("user_id", user.id)
    .maybeSingle<ConnectionState>();
  // Tương thích ngược nếu database chưa chạy migration mới nhất.
  const conn = connResult.error
    ? (
        await supabase
          .from("google_calendar_connections")
          .select("enabled, mode, google_email")
          .eq("user_id", user.id)
          .maybeSingle<ConnectionState>()
      ).data
    : connResult.data;

  if (conn) {
    // Dòng mode = 'demo' (chế độ demo đã gỡ) được coi là chưa liên kết.
    googleConnection.enabled = Boolean(conn.enabled) && conn.mode === "oauth";
    googleConnection.googleEmail = googleConnection.enabled
      ? (conn.google_email ?? null)
      : null;
    googleConnection.needsReauth =
      !googleConnection.enabled && Boolean(conn.needs_reauth);
  }

  return (
    <TodoWorkspace
      initialTodos={todos}
      userEmail={user.email ?? ""}
      loadError={loadError}
      googleConnection={googleConnection}
    />
  );
}
