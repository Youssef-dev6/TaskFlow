<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Todo;
use App\Models\User;
use App\Models\TodoUserProgress;
use App\Notifications\AppNotification;
use App\Support\BrandedEmail;
use App\Services\ActivityLogger;
use Illuminate\Support\Facades\Log;

class TodoController extends Controller
{
    // Admin: Get all active Todos with individual participant progress
    public function adminIndex()
    {
        $todos = Todo::with([
            'user:id,name,last_name,email',
            'collaborators:id,name,last_name,email',
            'userProgress',
            'subtasks',
            'todoList',
        ])
            ->withCount('subtasks')
            ->latest('created_at')
            ->get();

        $todos->each(function ($todo) {
            $participants = collect();

            if ($todo->user) {
                $participants->push($todo->user);
            }

            $participants = $participants
                ->merge($todo->collaborators)
                ->unique('id')
                ->values();

            $progressRecords = $todo->userProgress->keyBy('user_id');

            $todo->setAttribute('user_name', $todo->user->name ?? null);
            $todo->setAttribute('user_last_name', $todo->user->last_name ?? null);
            $todo->setAttribute('user_email', $todo->user->email ?? null);

            $todo->setAttribute(
                'participants_progress',
                $participants->map(function ($participant) use ($progressRecords) {
                    $record = $progressRecords->get($participant->id);

                    return [
                        'user_id' => $participant->id,
                        'name' => $participant->name,
                        'last_name' => $participant->last_name,
                        'email' => $participant->email,
                        'progress' => $record ? (int) $record->progress : 0,
                    ];
                })->values()
            );

            $todo->makeHidden('progress');
        });

        return response()->json([
            'success' => true,
            'todos' => $todos,
        ]);
    }

    // Admin: Update any user's Todo details/status
    public function adminUpdate(Request $request, $id)
    {
        if ($request->has('progress')) {
            return response()->json([
                'success' => false,
                'message' => 'Use the individual my-progress endpoint to update progress.',
            ], 422);
        }

        $validated = $request->validate([
            'title' => 'sometimes|required|string|max:255',
            'description' => 'sometimes|nullable|string',
            'status' => 'sometimes|in:todo,in_progress,done',
            'is_completed' => 'sometimes|boolean',
            'priority' => 'sometimes|in:low,medium,high',
            'due_date' => 'sometimes|nullable|date',
            'user_id' => 'sometimes|required|integer|exists:users,id',
        ]);

        $todo = Todo::findOrFail($id);

        $oldStatus = $todo->status;
        $oldTitle = $todo->title;

        if (isset($validated['status'])) {
            $validated['is_completed'] = ($validated['status'] === 'done');
        } elseif (isset($validated['is_completed'])) {
            $validated['status'] = $validated['is_completed']
                ? 'done'
                : 'todo';
        }

        $todo->update($validated);

        if ($oldStatus !== $todo->status) {
            ActivityLogger::log(
                $request->user(),
                $todo,
                'status_changed',
                'Admin changed task status from ' . $oldStatus . ' to ' . $todo->status,
                [
                    'old_status' => $oldStatus,
                    'new_status' => $todo->status,
                ]
            );
        } else {
            ActivityLogger::log(
                $request->user(),
                $todo,
                'task_updated',
                'Admin updated task: ' . $oldTitle,
                [
                    'updated_fields' => array_keys($validated),
                ]
            );
        }

        return response()->json([
            'success' => true,
            'message' => 'Todo updated successfully by admin',
            'todo' => $todo->fresh()->load([
                'user:id,name,last_name,email',
                'collaborators:id,name,last_name,email',
                'subtasks',
                'todoList',
            ])->makeHidden('progress'),
        ]);
    }

    // Admin: Create a Task inside a Project and assign it to a User
    public function adminStore(Request $request, $projectId)
    {
        $validated = $request->validate([
            'user_id' => 'required|integer|exists:users,id',
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'status' => 'sometimes|in:todo,in_progress,done',
            'priority' => 'sometimes|in:low,medium,high',
            'due_date' => 'nullable|date',
        ]);

        $project = \App\Models\TodoList::findOrFail($projectId);

        $assignedUser = $project->members()
            ->where('users.id', $validated['user_id'])
            ->first();

        if (!$assignedUser) {
            return response()->json([
                'success' => false,
                'message' => 'This user is not a member of this project.',
            ], 422);
        }

        $status = $validated['status'] ?? 'todo';

        $todo = Todo::create([
            'user_id' => $validated['user_id'],
            'list_id' => $project->id,
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'status' => $status,
            'is_completed' => $status === 'done',
            'progress' => 0,
            'priority' => $validated['priority'] ?? 'medium',
            'due_date' => $validated['due_date'] ?? null,
        ]);

        ActivityLogger::log(
            $request->user(),
            $todo,
            'task_created',
            'Admin created and assigned task: ' . $todo->title,
            [
                'assigned_user_id' => $assignedUser->id,
                'project_id' => $project->id,
            ]
        );

        TodoUserProgress::firstOrCreate(
            [
                'todo_id' => $todo->id,
                'user_id' => $assignedUser->id,
            ],
            [
                'progress' => 0,
            ]
        );

        $assignedUser->notify(new AppNotification(
            'New Task Assigned',
            "You have been assigned a new task: {$todo->title}",
            'task_assigned',
            [
                'task_id' => $todo->id,
                'project_id' => $project->id,
                'project_name' => $project->title,
            ]
        ));

        $preferences = $assignedUser->email_notifications ?? [];
        $emailEnabled = $preferences['task_assigned'] ?? true;

        $emailSent = false;

        if ($assignedUser->email && $emailEnabled) {
            $emailSent = BrandedEmail::send(
                $assignedUser,
                'New Task Assigned - ' . $todo->title,
                'You have a new task!',
                'An administrator assigned a new task to you. Here are the details:',
                [
                    'Project' => $project->title,
                    'Task' => $todo->title,
                    'Description' => $todo->description ?? 'No description',
                    'Priority' => ucfirst($todo->priority),
                    'Status' => ucfirst(str_replace('_', ' ', $todo->status)),
                ]
            );
        }

        return response()->json([
            'success' => true,
            'message' => 'Task assigned successfully.',
            'email_notifications' => [
                [
                    'user_id' => $assignedUser->id,
                    'email_enabled' => (bool) $emailEnabled,
                    'email_sent' => $emailSent,
                ],
            ],
            'task' => $todo->load([
                'user',
                'todoList',
                'subtasks',
            ])->makeHidden('progress'),
        ], 201);
    }

    // Create Todo
    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'status' => 'sometimes|in:todo,in_progress,done',
            'list_id' => 'nullable|integer|exists:todo_lists,id',
            'priority' => 'sometimes|in:low,medium,high',
            'due_date' => 'nullable|date',
        ]);

        if (!empty($validated['list_id'])) {
            $request->user()
                ->todoLists()
                ->findOrFail($validated['list_id']);
        }

        $status = $validated['status'] ?? 'todo';

        $validated['status'] = $status;
        $validated['is_completed'] = ($status === 'done');
        $validated['progress'] = 0;
        $validated['priority'] = $validated['priority'] ?? 'medium';

        $todo = $request->user()->todos()->create($validated);

        ActivityLogger::log(
            $request->user(),
            $todo,
            'task_created',
            'Created task: ' . $todo->title
        );

        TodoUserProgress::firstOrCreate(
            [
                'todo_id' => $todo->id,
                'user_id' => $request->user()->id,
            ],
            [
                'progress' => 0,
            ]
        );

        return response()->json([
            'success' => true,
            'message' => 'Todo created successfully',
            'todo' => $todo->fresh()->makeHidden('progress'),
            'my_progress' => 0,
        ], 201);
    }

    // Get all active Todos owned by user or shared with user
    public function index(Request $request)
    {
        $userId = $request->user()->id;

        $query = Todo::query()
            ->where(function ($query) use ($userId) {
                $query->where('user_id', $userId)
                    ->orWhereHas('collaborators', function ($query) use ($userId) {
                        $query->where('users.id', $userId);
                    });
            })
            ->with([
                'todoList',
                'user',
                'collaborators:id,name,last_name,email',
                'subtasks',
                'userProgress' => function ($query) use ($userId) {
                    $query->where('user_id', $userId);
                },
            ]);

        if ($request->filled('list_id')) {
            $query->where('list_id', $request->list_id);
        }

        $todos = $query->latest()->get();

        $todos->each(function ($todo) use ($userId) {
            $todo->setAttribute(
                'is_shared',
                (int) $todo->user_id !== (int) $userId
            );

            $myProgress = $todo->userProgress->first();

            $todo->setAttribute(
                'my_progress',
                $myProgress ? (int) $myProgress->progress : 0
            );

            $todo->makeHidden('progress');
        });

        return response()->json([
            'success' => true,
            'todos' => $todos,
        ]);
    }

    // Update Todo - Normal User / Collaborator
    public function update(Request $request, $id)
    {
        if ($request->has('progress')) {
            return response()->json([
                'success' => false,
                'message' => 'Update your individual progress using the my-progress endpoint.',
            ], 422);
        }

        $todo = Todo::findOrFail($id);

        $user = $request->user();

        $oldStatus = $todo->status;
        $oldTitle = $todo->title;

        $isOwner = (int) $todo->user_id === (int) $user->id;

        $isCollaborator = $todo->collaborators()
            ->where('users.id', $user->id)
            ->exists();

        if (!$isOwner && !$isCollaborator) {
            return response()->json([
                'success' => false,
                'message' => 'You are not authorized to update this task.',
            ], 403);
        }

        // Collaborators can update only task status.
        if ($isCollaborator && !$isOwner) {
            $validated = $request->validate([
                'status' => 'sometimes|required|in:todo,in_progress,done',
            ]);

            if (!array_key_exists('status', $validated)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Please provide a status to update.',
                ], 422);
            }
        } else {
            // Owner can update task details.
            $validated = $request->validate([
                'title' => 'sometimes|required|string|max:255',
                'description' => 'sometimes|nullable|string',
                'status' => 'sometimes|in:todo,in_progress,done',
                'is_completed' => 'sometimes|boolean',
                'list_id' => 'sometimes|nullable|integer|exists:todo_lists,id',
                'priority' => 'sometimes|in:low,medium,high',
                'due_date' => 'sometimes|nullable|date',
            ]);

            if (!empty($validated['list_id'])) {
                $user->todoLists()->findOrFail($validated['list_id']);
            }
        }

        if (isset($validated['status'])) {
            $validated['is_completed'] = ($validated['status'] === 'done');
        } elseif (isset($validated['is_completed'])) {
            $validated['status'] = $validated['is_completed']
                ? 'done'
                : 'todo';
        }

        $todo->update($validated);

        $newStatus = $todo->status;
        $emailNotifications = [];

        // Activity Log
        if ($oldStatus !== $newStatus) {
            ActivityLogger::log(
                $user,
                $todo,
                'status_changed',
                'Changed status from ' . $oldStatus . ' to ' . $newStatus,
                [
                    'old_status' => $oldStatus,
                    'new_status' => $newStatus,
                ]
            );
        } else {
            ActivityLogger::log(
                $user,
                $todo,
                'task_updated',
                'Updated task: ' . $oldTitle,
                [
                    'updated_fields' => array_keys($validated),
                ]
            );
        }

        // Send notifications only when status actually changes.
        if ($oldStatus !== $newStatus) {
            $todo->load(['user', 'collaborators']);

            $recipients = collect([$todo->user])
                ->merge($todo->collaborators)
                ->filter(function ($recipient) use ($user) {
                    return $recipient
                        && (int) $recipient->id !== (int) $user->id
                        && !empty($recipient->email);
                })
                ->unique('id');

            foreach ($recipients as $recipient) {
                $preferences = $recipient->email_notifications ?? [];

                if (is_string($preferences)) {
                    $preferences = json_decode($preferences, true) ?? [];
                }

                if (!is_array($preferences)) {
                    $preferences = [];
                }

                $emailEnabled = filter_var(
                    $preferences['task_status_changed'] ?? true,
                    FILTER_VALIDATE_BOOLEAN
                );

                $emailSent = false;

                Log::info('TASK EMAIL DEBUG', [
                    'changer_id' => $user->id,
                    'recipient_id' => $recipient->id,
                    'recipient_email' => $recipient->email,
                    'preferences' => $preferences,
                    'email_enabled' => $emailEnabled,
                ]);

                if ($emailEnabled) {
                    $changerName = trim(
                        $user->name . ' ' . ($user->last_name ?? '')
                    );

                    $emailSent = BrandedEmail::send(
                        $recipient,
                        'Task Status Updated - ' . $todo->title,
                        'Task status updated!',
                        $changerName . ' changed the status of a task.',
                        [
                            'Task' => $todo->title,
                            'Previous Status' => ucfirst(
                                str_replace('_', ' ', $oldStatus)
                            ),
                            'New Status' => ucfirst(
                                str_replace('_', ' ', $newStatus)
                            ),
                        ]
                    );
                }

                $emailNotifications[] = [
                    'user_id' => $recipient->id,
                    'email_enabled' => $emailEnabled,
                    'email_sent' => $emailSent,
                ];
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Todo updated successfully',
            'email_notifications' => $emailNotifications,
            'todo' => $todo->load([
                'todoList',
                'user:id,name,last_name',
                'collaborators:id,name,last_name,email',
                'subtasks',
            ])->makeHidden('progress'),
        ]);
    }

    // Soft Delete Todo
    public function destroy(Request $request, $id)
    {
        $todo = $request->user()->todos()->findOrFail($id);

        ActivityLogger::log(
            $request->user(),
            $todo,
            'task_deleted',
            'Moved task to trash: ' . $todo->title
        );

        $todo->delete();

        return response()->json([
            'success' => true,
            'message' => 'Todo moved to trash successfully',
        ]);
    }

    // Get deleted Todos
    public function trash(Request $request)
    {
        $todos = $request->user()
            ->todos()
            ->onlyTrashed()
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'todos' => $todos,
        ]);
    }

    // Restore Todo
    public function restore(Request $request, $id)
    {
        $todo = $request->user()
            ->todos()
            ->onlyTrashed()
            ->findOrFail($id);

        $todo->restore();

        ActivityLogger::log(
            $request->user(),
            $todo,
            'task_restored',
            'Restored task: ' . $todo->title
        );

        return response()->json([
            'success' => true,
            'message' => 'Todo restored successfully',
            'todo' => $todo->makeHidden('progress'),
        ]);
    }

    // Permanently Delete Todo
    public function forceDestroy(Request $request, $id)
    {
        $todo = $request->user()
            ->todos()
            ->onlyTrashed()
            ->findOrFail($id);

        ActivityLogger::log(
            $request->user(),
            $todo,
            'task_permanently_deleted',
            'Permanently deleted task: ' . $todo->title,
            [
                'task_title' => $todo->title,
            ]
        );

        $todo->forceDelete();

        return response()->json([
            'success' => true,
            'message' => 'Todo permanently deleted',
        ]);
    }
}
