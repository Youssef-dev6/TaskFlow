<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Todo;
use App\Models\User;
use App\Notifications\AppNotification;
use App\Support\BrandedEmail;
use App\Services\ActivityLogger;

class TaskCollaborationController extends Controller
{
    // Admin: Share a task with multiple project members
    public function addCollaborators(Request $request, $todoId)
    {
        $validated = $request->validate([
            'user_ids' => 'required|array|min:1',
            'user_ids.*' => 'required|integer|distinct|exists:users,id',
        ]);

        $todo = Todo::with('todoList')->findOrFail($todoId);

        if (!$todo->todoList) {
            return response()->json([
                'success' => false,
                'message' => 'This task is not assigned to a project.',
            ], 422);
        }

        // Get users who are already members of this project
        $projectMemberIds = $todo->todoList
            ->members()
            ->pluck('users.id')
            ->map(fn ($id) => (int) $id)
            ->toArray();

        $requestedIds = array_map(
            'intval',
            $validated['user_ids']
        );

        // Every selected user must belong to this project
        $invalidIds = array_diff($requestedIds, $projectMemberIds);

        if (!empty($invalidIds)) {
            return response()->json([
                'success' => false,
                'message' => 'Some selected users are not members of this project.',
                'invalid_user_ids' => array_values($invalidIds),
            ], 422);
        }

        // Find users who are not already collaborators
        $existingIds = $todo->collaborators()
            ->pluck('users.id')
            ->map(fn ($id) => (int) $id)
            ->toArray();

        $newIds = array_values(array_diff(
            $requestedIds,
            $existingIds
        ));

        // Add collaborators and send in-app notifications
        DB::transaction(function () use ($todo, $newIds) {
            $todo->collaborators()->syncWithoutDetaching($newIds);

            foreach ($newIds as $userId) {
                $user = User::find($userId);

                if ($user) {
                    $user->notify(new AppNotification(
                        'Task Shared With You',
                        "You have been added to task: {$todo->title}",
                        'task_shared',
                        [
                            'task_id' => $todo->id,
                            'project_id' => $todo->list_id,
                        ]
                    ));
                }
            }
        });

        // Log each newly added collaborator
        foreach ($newIds as $userId) {
            $collaborator = User::find($userId);

            if ($collaborator) {
                $collaboratorName = trim(
                    $collaborator->name . ' ' .
                    ($collaborator->last_name ?? '')
                );

                ActivityLogger::log(
                    $request->user(),
                    $todo,
                    'collaborator_added',
                    "Added {$collaboratorName} as a collaborator",
                    [
                        'collaborator_id' => $collaborator->id,
                        'collaborator_name' => $collaboratorName,
                    ]
                );
            }
        }

        // Send branded email notifications after database transaction
        $emailStatus = [];

        foreach ($newIds as $userId) {
            $user = User::find($userId);

            if (!$user) {
                continue;
            }

            // Read this collaborator's email preferences
            $preferences = $user->email_notifications ?? [];

            $emailEnabled = $preferences['collaborator_added'] ?? true;

            $emailSent = false;

            if ($emailEnabled && $user->email) {
                $adminName = trim(
                    $request->user()->name . ' ' .
                    ($request->user()->last_name ?? '')
                );

                $projectName = $todo->todoList->title ?? 'Your project';

                $emailSent = BrandedEmail::send(
                    $user,
                    'You Have Been Added to a Task - TodoFlow',
                    'A new task has been shared with you!',
                    ($adminName ?: 'A team member') .
                    ' added you as a collaborator to a task. You can now work together with your team.',
                    [
                        'Project' => $projectName,
                        'Task' => $todo->title,
                        'Added By' => $adminName ?: 'A team member',
                    ]
                );
            }

            $emailStatus[] = [
                'user_id' => $user->id,
                'email_enabled' => (bool) $emailEnabled,
                'email_sent' => $emailSent,
            ];
        }

        return response()->json([
            'success' => true,
            'message' => 'Collaborators added successfully.',
            'new_collaborators_count' => count($newIds),
            'email_notifications' => $emailStatus,
            'task' => $todo->load([
                'user',
                'todoList',
                'collaborators',
            ]),
        ]);
    }

    // Admin: View task collaborators
    public function index($todoId)
    {
        $todo = Todo::findOrFail($todoId);

        return response()->json([
            'success' => true,
            'collaborators' => $todo->collaborators()->get(),
        ]);
    }

    // Admin: Remove a collaborator
    public function removeCollaborator(Request $request, $todoId, $userId)
    {
        $todo = Todo::findOrFail($todoId);

        $collaborator = $todo->collaborators()
            ->where('users.id', $userId)
            ->first();

        if (!$collaborator) {
            return response()->json([
                'success' => false,
                'message' => 'This user is not a collaborator of this task.',
            ], 404);
        }

        $collaboratorName = trim(
            $collaborator->name . ' ' .
            ($collaborator->last_name ?? '')
        );

        $todo->collaborators()->detach($userId);

        // Log collaborator removal
        ActivityLogger::log(
            $request->user(),
            $todo,
            'collaborator_removed',
            "Removed {$collaboratorName} from collaborators",
            [
                'collaborator_id' => $collaborator->id,
                'collaborator_name' => $collaboratorName,
            ]
        );

        return response()->json([
            'success' => true,
            'message' => 'Collaborator removed successfully.',
        ]);
    }
}
