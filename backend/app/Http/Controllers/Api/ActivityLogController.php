<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Todo;
use App\Models\User;
use Illuminate\Http\Request;
use Barryvdh\DomPDF\Facade\Pdf;

class ActivityLogController extends Controller
{
    /**
     * Display activity logs for a specific task.
     */
    public function index(Request $request, $todoId)
    {
        $user = $request->user();

        $todo = Todo::withTrashed()->findOrFail($todoId);

        $canAccess =
            $user->isAdmin()
            || (int) $todo->user_id === (int) $user->id
            || $todo->collaborators()
                ->where('users.id', $user->id)
                ->exists();

        if (!$canAccess) {
            return response()->json([
                'success' => false,
                'message' => 'You are not authorized to view this activity.',
            ], 403);
        }

        $activities = ActivityLog::with([
            'user:id,name,last_name',
        ])
            ->where('todo_id', $todo->id)
            ->latest()
            ->paginate(30);

        return response()->json([
            'success' => true,
            'activities' => $activities,
        ]);
    }

    /**
     * Activity action groups used by filters and export.
     */
    private function actionGroups(): array
    {
        return [
            'tasks_created' => ['task_created'],
            'tasks_updated' => ['task_updated'],
            'comments' => ['comment_added', 'comment_deleted'],
            'collaborators' => ['collaborator_added', 'collaborator_removed'],
            'progress_updates' => ['progress_updated'],
            'status_changes' => ['status_changed'],
        ];
    }

    /**
     * Build filtered activity query.
     */
    private function filteredQuery(Request $request)
    {
        $query = ActivityLog::with([
            'user:id,name,last_name',
            'todo:id,title,user_id,list_id',
        ]);

        $type = $request->input('type', 'all');
        $actionGroups = $this->actionGroups();

        // Filter by activity type.
        if (isset($actionGroups[$type])) {
            $query->whereIn('action', $actionGroups[$type]);
        }

        // Filter by user.
        if ($request->filled('user_id')) {
            $query->where('user_id', $request->input('user_id'));
        }

        // Filter by task.
        if ($request->filled('task_id')) {
            $query->where('todo_id', $request->input('task_id'));
        }

        // Search in description, action, user and task title.
        if ($request->filled('search')) {
            $search = $request->input('search');

            $query->where(function ($q) use ($search) {
                $q->where('description', 'like', "%{$search}%")
                    ->orWhere('action', 'like', "%{$search}%")
                    ->orWhereHas('user', function ($userQuery) use ($search) {
                        $userQuery->where('name', 'like', "%{$search}%")
                            ->orWhere('last_name', 'like', "%{$search}%");
                    })
                    ->orWhereHas('todo', function ($todoQuery) use ($search) {
                        $todoQuery->where('title', 'like', "%{$search}%");
                    });
            });
        }

        return $query;
    }

    /**
     * Display all activity logs (Admin only).
     */
    public function adminIndex(Request $request)
    {
        if (!$request->user()->isAdmin()) {
            return response()->json([
                'success' => false,
                'message' => 'Admin access only.',
            ], 403);
        }

        $stats = [
            'total' => ActivityLog::count(),

            'comments' => ActivityLog::whereIn('action', [
                'comment_added',
                'comment_deleted',
            ])->count(),

            'tasks_created' => ActivityLog::where(
                'action',
                'task_created'
            )->count(),

            'progress_updates' => ActivityLog::where(
                'action',
                'progress_updated'
            )->count(),
        ];

        $users = User::whereIn(
            'id',
            ActivityLog::whereNotNull('user_id')
                ->distinct()
                ->pluck('user_id')
        )
            ->select('id', 'name', 'last_name')
            ->orderBy('name')
            ->get();

        // Get tasks for the Admin task filter.
        $tasks = Todo::withTrashed()
            ->select('id', 'title')
            ->orderBy('title')
            ->get();

        $activities = $this->filteredQuery($request)
            ->latest()
            ->paginate(50)
            ->withQueryString();

        return response()->json([
            'success' => true,
            'stats' => $stats,
            'users' => $users,
            'tasks' => $tasks,
            'activities' => $activities,
        ]);
    }

    /**
     * Export filtered activity logs to CSV (Admin only).
     */
    public function exportCsv(Request $request)
    {
        if (!$request->user()->isAdmin()) {
            return response()->json([
                'success' => false,
                'message' => 'Admin access only.',
            ], 403);
        }

        $activities = $this->filteredQuery($request)
            ->latest()
            ->get();

        $fileName = 'taskflow-activity-logs-' . now()->format('Y-m-d-H-i-s') . '.csv';

        return response()->streamDownload(function () use ($activities) {
            $output = fopen('php://output', 'w');

            // UTF-8 BOM for Excel compatibility.
            fprintf($output, chr(0xEF) . chr(0xBB) . chr(0xBF));

            fputcsv($output, [
                'ID',
                'User',
                'Task',
                'Action',
                'Description',
                'Date',
            ]);

            foreach ($activities as $activity) {
                $userName = $activity->user
                    ? trim($activity->user->name . ' ' . $activity->user->last_name)
                    : 'Deleted User';

                $taskTitle = $activity->todo
                    ? $activity->todo->title
                    : 'Deleted Task';

                fputcsv($output, [
                    $activity->id,
                    $userName,
                    $taskTitle,
                    $activity->action,
                    $activity->description,
                    $activity->created_at?->format('Y-m-d H:i:s'),
                ]);
            }

            fclose($output);
        }, $fileName, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * Export filtered activity logs to a designed PDF report.
     */
    public function exportPdf(Request $request)
    {
        if (!$request->user()->isAdmin()) {
            return response()->json([
                'success' => false,
                'message' => 'Admin access only.',
            ], 403);
        }

        $activities = $this->filteredQuery($request)
            ->latest()
            ->get();

        $stats = [
            'total' => ActivityLog::count(),

            'comments' => ActivityLog::whereIn('action', [
                'comment_added',
                'comment_deleted',
            ])->count(),

            'tasks_created' => ActivityLog::where(
                'action',
                'task_created'
            )->count(),

            'progress_updates' => ActivityLog::where(
                'action',
                'progress_updated'
            )->count(),
        ];

        // Selected user name.
        $selectedUser = 'All Users';

        if ($request->filled('user_id')) {
            $user = User::find($request->input('user_id'));

            $selectedUser = $user
                ? trim($user->name . ' ' . $user->last_name)
                : 'Selected User';
        }

        // Selected task name.
        $selectedTask = 'All Tasks';

        if ($request->filled('task_id')) {
            $task = Todo::withTrashed()->find($request->input('task_id'));

            $selectedTask = $task
                ? $task->title
                : 'Selected Task';
        }

        $typeLabels = [
            'all' => 'All Activities',
            'tasks_created' => 'Tasks Created',
            'tasks_updated' => 'Tasks Updated',
            'comments' => 'Comments',
            'collaborators' => 'Collaborators',
            'progress_updates' => 'Progress Updates',
            'status_changes' => 'Status Changes',
        ];

        $filters = [
            'type' => $typeLabels[$request->input('type', 'all')]
                ?? 'All Activities',

            'user' => $selectedUser,

            'task' => $selectedTask,

            'search' => $request->input('search', ''),
        ];

        $pdf = Pdf::loadView('pdf.activity-report', [
            'activities' => $activities,
            'stats' => $stats,
            'filters' => $filters,
            'generatedAt' => now()->format('Y-m-d H:i:s'),
        ]);

        $pdf->setPaper('a4', 'landscape');

        return $pdf->download(
            'taskflow-activity-report-' . now()->format('Y-m-d-H-i-s') . '.pdf'
        );
    }
}
