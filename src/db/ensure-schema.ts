export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS "user" (
  "id" text PRIMARY KEY,
  "name" text NOT NULL,
  "email" text NOT NULL UNIQUE,
  "email_verified" boolean NOT NULL DEFAULT false,
  "image" text,
  "role" text NOT NULL DEFAULT 'USER',
  "banned" boolean NOT NULL DEFAULT false,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "session" (
  "id" text PRIMARY KEY,
  "expires_at" timestamp NOT NULL,
  "token" text NOT NULL UNIQUE,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now(),
  "ip_address" text,
  "user_agent" text,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "account" (
  "id" text PRIMARY KEY,
  "account_id" text NOT NULL,
  "provider_id" text NOT NULL,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "access_token" text,
  "refresh_token" text,
  "id_token" text,
  "access_token_expires_at" timestamp,
  "refresh_token_expires_at" timestamp,
  "scope" text,
  "password" text,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "verification" (
  "id" text PRIMARY KEY,
  "identifier" text NOT NULL,
  "value" text NOT NULL,
  "expires_at" timestamp NOT NULL,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "subject" (
  "id" text PRIMARY KEY,
  "code" text NOT NULL UNIQUE,
  "name" text NOT NULL,
  "description" text NOT NULL DEFAULT '',
  "color" text NOT NULL DEFAULT '#2563eb',
  "sort_order" integer NOT NULL,
  "semester_label" text NOT NULL DEFAULT 'Học kỳ hiện tại',
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "chapter" (
  "id" text PRIMARY KEY,
  "subject_id" text NOT NULL REFERENCES "subject"("id") ON DELETE CASCADE,
  "title" text NOT NULL,
  "description" text NOT NULL DEFAULT '',
  "sort_order" integer NOT NULL DEFAULT 1,
  "is_published" boolean NOT NULL DEFAULT true,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "lesson" (
  "id" text PRIMARY KEY,
  "chapter_id" text NOT NULL REFERENCES "chapter"("id") ON DELETE CASCADE,
  "title" text NOT NULL,
  "summary" text NOT NULL DEFAULT '',
  "content_json" jsonb NOT NULL,
  "content_html" text NOT NULL DEFAULT '',
  "sort_order" integer NOT NULL DEFAULT 1,
  "status" text NOT NULL DEFAULT 'PUBLISHED',
  "estimated_minutes" integer NOT NULL DEFAULT 20,
  "created_by_id" text REFERENCES "user"("id") ON DELETE SET NULL,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "attachment" (
  "id" text PRIMARY KEY,
  "subject_id" text NOT NULL REFERENCES "subject"("id") ON DELETE CASCADE,
  "lesson_id" text REFERENCES "lesson"("id") ON DELETE SET NULL,
  "title" text NOT NULL,
  "file_name" text NOT NULL,
  "mime_type" text NOT NULL,
  "size_bytes" integer NOT NULL,
  "storage_key" text NOT NULL UNIQUE,
  "storage_driver" text NOT NULL DEFAULT 'local',
  "is_published" boolean NOT NULL DEFAULT true,
  "uploaded_by_id" text REFERENCES "user"("id") ON DELETE SET NULL,
  "created_at" timestamp NOT NULL DEFAULT now()
);
ALTER TABLE "lesson" ADD COLUMN IF NOT EXISTS "primary_attachment_id" text REFERENCES "attachment"("id") ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS "official_question" (
  "id" text PRIMARY KEY,
  "question_code" text,
  "subject_id" text NOT NULL REFERENCES "subject"("id") ON DELETE CASCADE,
  "chapter_id" text REFERENCES "chapter"("id") ON DELETE SET NULL,
  "lesson_id" text REFERENCES "lesson"("id") ON DELETE SET NULL,
  "question_type" text NOT NULL DEFAULT 'SINGLE_CHOICE',
  "prompt" text NOT NULL,
  "explanation" text NOT NULL DEFAULT '',
  "difficulty" text NOT NULL DEFAULT 'MEDIUM',
  "points" integer NOT NULL DEFAULT 1,
  "version" integer NOT NULL DEFAULT 1,
  "is_published" boolean NOT NULL DEFAULT true,
  "created_by_id" text REFERENCES "user"("id") ON DELETE SET NULL,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);
ALTER TABLE "official_question" ADD COLUMN IF NOT EXISTS "question_code" text;

CREATE TABLE IF NOT EXISTS "official_question_option" (
  "id" text PRIMARY KEY,
  "question_id" text NOT NULL REFERENCES "official_question"("id") ON DELETE CASCADE,
  "label" text NOT NULL,
  "is_correct" boolean NOT NULL DEFAULT false,
  "sort_order" integer NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS "official_quiz" (
  "id" text PRIMARY KEY,
  "subject_id" text NOT NULL REFERENCES "subject"("id") ON DELETE CASCADE,
  "chapter_id" text REFERENCES "chapter"("id") ON DELETE SET NULL,
  "lesson_id" text REFERENCES "lesson"("id") ON DELETE SET NULL,
  "title" text NOT NULL,
  "description" text NOT NULL DEFAULT '',
  "time_limit_minutes" integer,
  "show_answers_mode" text NOT NULL DEFAULT 'AFTER_SUBMIT',
  "is_published" boolean NOT NULL DEFAULT true,
  "created_by_id" text REFERENCES "user"("id") ON DELETE SET NULL,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "official_quiz_question" (
  "id" text PRIMARY KEY,
  "quiz_id" text NOT NULL REFERENCES "official_quiz"("id") ON DELETE CASCADE,
  "question_id" text NOT NULL REFERENCES "official_question"("id") ON DELETE CASCADE,
  "sort_order" integer NOT NULL DEFAULT 1,
  "points_override" integer
);

CREATE TABLE IF NOT EXISTS "personal_schedule_event" (
  "id" text PRIMARY KEY,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "subject_id" text REFERENCES "subject"("id") ON DELETE SET NULL,
  "title" text NOT NULL,
  "event_type" text NOT NULL DEFAULT 'SELF_STUDY',
  "start_at" timestamp NOT NULL,
  "end_at" timestamp NOT NULL,
  "all_day" boolean NOT NULL DEFAULT false,
  "location" text NOT NULL DEFAULT '',
  "description" text NOT NULL DEFAULT '',
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "study_note" (
  "id" text PRIMARY KEY,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "subject_id" text REFERENCES "subject"("id") ON DELETE SET NULL,
  "chapter_id" text REFERENCES "chapter"("id") ON DELETE SET NULL,
  "lesson_id" text REFERENCES "lesson"("id") ON DELETE SET NULL,
  "title" text NOT NULL,
  "content" text NOT NULL,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "bookmark" (
  "id" text PRIMARY KEY,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "subject_id" text REFERENCES "subject"("id") ON DELETE SET NULL,
  "chapter_id" text REFERENCES "chapter"("id") ON DELETE SET NULL,
  "lesson_id" text NOT NULL REFERENCES "lesson"("id") ON DELETE CASCADE,
  "note" text NOT NULL DEFAULT '',
  "created_at" timestamp NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "bookmark_user_lesson_idx" ON "bookmark" ("user_id", "lesson_id");

CREATE TABLE IF NOT EXISTS "personal_attachment" (
  "id" text PRIMARY KEY,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "subject_id" text NOT NULL REFERENCES "subject"("id") ON DELETE CASCADE,
  "lesson_id" text REFERENCES "lesson"("id") ON DELETE CASCADE,
  "title" text NOT NULL,
  "file_name" text NOT NULL,
  "mime_type" text NOT NULL,
  "size_bytes" integer NOT NULL,
  "storage_key" text NOT NULL UNIQUE,
  "storage_driver" text NOT NULL DEFAULT 'local',
  "created_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "personal_question" (
  "id" text PRIMARY KEY,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "subject_id" text NOT NULL REFERENCES "subject"("id") ON DELETE CASCADE,
  "chapter_id" text REFERENCES "chapter"("id") ON DELETE SET NULL,
  "lesson_id" text REFERENCES "lesson"("id") ON DELETE SET NULL,
  "question_type" text NOT NULL DEFAULT 'SINGLE_CHOICE',
  "prompt" text NOT NULL,
  "explanation" text NOT NULL DEFAULT '',
  "points" integer NOT NULL DEFAULT 1,
  "version" integer NOT NULL DEFAULT 1,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "personal_question_option" (
  "id" text PRIMARY KEY,
  "question_id" text NOT NULL REFERENCES "personal_question"("id") ON DELETE CASCADE,
  "label" text NOT NULL,
  "is_correct" boolean NOT NULL DEFAULT false,
  "sort_order" integer NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS "personal_quiz_set" (
  "id" text PRIMARY KEY,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "subject_id" text NOT NULL REFERENCES "subject"("id") ON DELETE CASCADE,
  "title" text NOT NULL,
  "description" text NOT NULL DEFAULT '',
  "mode" text NOT NULL DEFAULT 'MIXED',
  "time_limit_minutes" integer,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "personal_quiz_set_item" (
  "id" text PRIMARY KEY,
  "quiz_set_id" text NOT NULL REFERENCES "personal_quiz_set"("id") ON DELETE CASCADE,
  "source_type" text NOT NULL,
  "official_question_id" text REFERENCES "official_question"("id") ON DELETE CASCADE,
  "personal_question_id" text REFERENCES "personal_question"("id") ON DELETE CASCADE,
  "sort_order" integer NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS "assessment_attempt" (
  "id" text PRIMARY KEY,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "subject_id" text REFERENCES "subject"("id") ON DELETE SET NULL,
  "title" text NOT NULL,
  "source_kind" text NOT NULL,
  "official_quiz_id" text REFERENCES "official_quiz"("id") ON DELETE SET NULL,
  "personal_quiz_set_id" text REFERENCES "personal_quiz_set"("id") ON DELETE SET NULL,
  "status" text NOT NULL DEFAULT 'IN_PROGRESS',
  "show_answers_mode" text NOT NULL DEFAULT 'AFTER_SUBMIT',
  "started_at" timestamp NOT NULL DEFAULT now(),
  "submitted_at" timestamp,
  "score" integer NOT NULL DEFAULT 0,
  "max_score" integer NOT NULL DEFAULT 0,
  "correct_count" integer NOT NULL DEFAULT 0,
  "total_questions" integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS "attempt_question_snapshot" (
  "id" text PRIMARY KEY,
  "attempt_id" text NOT NULL REFERENCES "assessment_attempt"("id") ON DELETE CASCADE,
  "sort_order" integer NOT NULL,
  "source_type" text NOT NULL,
  "source_question_id" text NOT NULL,
  "source_version" integer NOT NULL DEFAULT 1,
  "question_type" text NOT NULL,
  "prompt_snapshot" text NOT NULL,
  "explanation_snapshot" text NOT NULL DEFAULT '',
  "points_snapshot" integer NOT NULL DEFAULT 1,
  "options_snapshot_json" jsonb NOT NULL,
  "correct_option_keys_json" jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS "attempt_answer" (
  "id" text PRIMARY KEY,
  "attempt_id" text NOT NULL REFERENCES "assessment_attempt"("id") ON DELETE CASCADE,
  "snapshot_id" text NOT NULL REFERENCES "attempt_question_snapshot"("id") ON DELETE CASCADE,
  "selected_option_keys_json" jsonb NOT NULL,
  "is_correct" boolean NOT NULL DEFAULT false,
  "points_earned" integer NOT NULL DEFAULT 0,
  "answered_at" timestamp NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "attempt_answer_snapshot_idx" ON "attempt_answer" ("attempt_id", "snapshot_id");

CREATE TABLE IF NOT EXISTS "lesson_progress" (
  "id" text PRIMARY KEY,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "lesson_id" text NOT NULL REFERENCES "lesson"("id") ON DELETE CASCADE,
  "completed" boolean NOT NULL DEFAULT false,
  "completed_at" timestamp,
  "last_viewed_at" timestamp NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "lesson_progress_user_lesson_idx" ON "lesson_progress" ("user_id", "lesson_id");

CREATE TABLE IF NOT EXISTS "notification" (
  "id" text PRIMARY KEY,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "title" text NOT NULL,
  "body" text NOT NULL,
  "kind" text NOT NULL DEFAULT 'SYSTEM',
  "read_at" timestamp,
  "created_at" timestamp NOT NULL DEFAULT now()
);
`;
