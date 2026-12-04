# Database Schema Design (Hybrid Database Architecture)

The system uses a **Hybrid Multi-Database Architecture**:
- **MongoDB**: Dedicated strictly to **User Authentication & Session Management** (`users`, `refresh_tokens`).
- **PostgreSQL**: Stores all **Core Application Domain Data** (Exams, Subjects, Topics, Courses, Lectures, Questions, Mock Tests, Attempts, Results, Bookmarks, Notes, Notifications, Current Affairs).

---

## 1. MongoDB Collections (User Authentication)

### `users`
* `id` (String, UUID, indexed, unique)
* `name` (String)
* `email` (String, unique, lowercase, indexed)
* `passwordHash` (String, argon2id)
* `role` (String: `student` | `instructor` | `admin`, indexed)
* `status` (String: `active` | `suspended` | `inactive`)
* `targetExam` (String, optional)
* `createdAt`, `updatedAt` (ISODate timestamps)

### `refresh_tokens`
* `id` (String, UUID, unique)
* `userId` (String, indexed)
* `tokenHash` (String, SHA-256 hash, unique, indexed)
* `expiresAt` (Date, TTL indexed for auto-expiration)
* `revoked` (Boolean, indexed)
* `createdAt` (ISODate timestamp)

---

## 2. PostgreSQL Tables (Application Domain Data)

| Table | Key Fields | Description |
|---|---|---|
| `exams` | `id`, `name`, `slug`, `category`, `description`, `eligibility`, `pattern`, `total_marks`, `duration_minutes`, `negative_marking`, `is_active`, `syllabus` (jsonb), `subjects` (jsonb), timestamps | Exam categories and structures |
| `subjects` | `id`, `exam_id`, `name`, `slug`, `is_active`, timestamps | Subjects linked to exams |
| `topics` | `id`, `subject_id`, `name`, `slug`, timestamps | Specific topics under subjects |
| `courses` | `id`, `instructor_id`, `title`, `description`, `category`, `rating`, `student_count`, `lecture_count`, `duration`, `is_published`, timestamps | Video and structured courses |
| `course_enrollments` | `id`, `user_id`, `course_id`, `progress`, `enrolled_at` | Student enrollment records |
| `lectures` | `id`, `course_id`, `module_id`, `title`, `description`, `video_source`, `duration_seconds`, `sort_order`, `attachment_url`, `is_preview`, timestamps | Video lectures |
| `study_materials` | `id`, `exam_id`, `subject_id`, `topic_id`, `title`, `category`, `description`, `format`, `file_url`, `page_count`, `file_size`, `popularity_score`, `is_published`, timestamps | Downloadable PDF/e-books |
| `questions` | `id`, `exam_id`, `subject_id`, `topic_id`, `text`, `type`, `difficulty`, `explanation`, `solution_steps` (jsonb), `is_previous_year`, `year`, `options` (jsonb), `correct_option_id`, `marks`, `negative_marks`, timestamps | Question bank |
| `mock_tests` | `id`, `exam_id`, `title`, `category`, `duration_seconds`, `positive_marks`, `negative_marks`, `is_active`, `sections` (jsonb), `questions` (jsonb), timestamps | Test series & mock tests |
| `attempts` | `id`, `mock_test_id`, `user_id`, `status`, `started_at`, `expires_at`, `submitted_at`, `timer_seconds`, `answers` (jsonb), timestamps | Student test attempts |
| `results` | `id`, `attempt_id`, `user_id`, `mock_test_id`, `total_marks`, `obtained_marks`, `correct_count`, `incorrect_count`, `unattempted_count`, `accuracy`, `time_consumed_seconds`, timestamps | Exam attempt scorecards |
| `bookmarks` | `id`, `user_id`, `entity_type`, `entity_id`, `created_at` | Saved questions / resources |
| `notes` | `id`, `user_id`, `subject`, `title`, `content`, `entity_type`, `entity_id`, timestamps | User created study notes |
| `notifications` | `id`, `title`, `detail`, `category`, `route`, timestamps | System alerts and broadcasts |
| `user_notifications` | `notification_id`, `user_id`, `is_read`, `read_at` | Per-user read states |
| `current_affairs` | `id`, `title`, `summary`, `category`, `importance`, `published_at`, timestamps | Daily news & affairs |
| `previous_papers` | `id`, `title`, `exam_id`, `year`, `file_url`, timestamps | Previous year question papers |

---

## 3. Environment Configuration

In `.env`:
```env
PERSISTENCE=hybrid

# MongoDB (Auth)
MONGODB_URI=mongodb://127.0.0.1:27017/exampro_auth

# PostgreSQL (Application Data)
PGHOST=localhost
PGPORT=5432
PGDATABASE=exampro
PGUSER=postgres
PGPASSWORD=postgres
# Or:
# DATABASE_URL=postgresql://postgres:postgres@localhost:5432/exampro
```
