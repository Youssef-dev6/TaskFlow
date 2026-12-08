# TaskFlow – Task Management Application

TaskFlow is a full-stack task management application designed to help users organize their daily tasks, manage lists, and track their productivity.

## Features

### Authentication
- User registration and login.
- Secure authentication using Laravel Sanctum.
- Logout functionality.
- User profile management.

### User Features
- Create, edit, and delete tasks.
- Organize tasks into lists.
- Track task status: To Do, In Progress, and Done.
- Manage deleted tasks using Trash.
- Restore or permanently delete tasks and lists.
- Update personal profile information.

### Admin Features
- Admin dashboard.
- View team members.
- Add, edit, and delete members.
- View and monitor team tasks.

### UI / UX
- Responsive design.
- Dark Mode and Light Mode.
- Modern dashboard interface.

## Technologies Used

**Frontend**
- React
- JavaScript
- Tailwind CSS
- Axios
- React Router
- Lucide React

**Backend**
- PHP
- Laravel
- Laravel Sanctum
- REST API

**Database**
- MySQL / MariaDB

## Project Structure

```text
TaskFlow/
├── backend/
│   ├── app/
│   ├── database/
│   ├── routes/
│   └── ...
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── ...
│
└── README.md
```

## Installation

### 1. Clone the project

```bash
git clone YOUR_REPOSITORY_URL
cd TaskFlow
```

### 2. Backend Setup

```bash
cd backend
composer install
```

Create your environment file:

```bash
copy .env.example .env
```

Generate the application key:

```bash
php artisan key:generate
```

Configure your database credentials in `.env`, then run:

```bash
php artisan migrate
php artisan serve
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

## Environment Configuration

Configure your database and application settings inside the backend `.env` file.

Make sure the frontend API base URL points to your Laravel backend.

## Project Goal

The main goal of TaskFlow is to provide a simple and efficient platform for managing personal tasks and team activities, with separate permissions for administrators and regular users.

---

**TaskFlow – Organize your work. Manage your time. Stay productive.**