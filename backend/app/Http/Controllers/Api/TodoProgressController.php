<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Todo;
use App\Models\TodoUserProgress;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;

class TodoProgressController extends Controller
{
    /**
     * Get the logged-in user's progress for a task.
     */
    public function myProgress(Request $request, $todoId)
    {
        $user = $request->user();

        $todo = Todo::findOrFail($todoId);

        if (!$this->canAccessTask($todo, $user->id)) {
            return response()->json([
                'success' => false,
                'message' => 'You are not allowed to access this task.',
            ], 403);
        }

        $progress = TodoUserProgress::firstOrCreate(
            [
                'todo_id' => $todo->id,
                'user_id' => $user->id,
            ],
            [
                'progress' => 0,
            ]
        );

        return response()->json([
            'success' => true,
            'progress' => $progress->progress,
        ]);
    }

    /**
     * Update only the logged-in user's progress.
     */
    public function updateMyProgress(Request $request, $todoId)
    {
        $validated = $request->validate([
            'progress' => 'required|integer|min:0|max:100',
        ]);

        $user = $request->user();

        $todo = Todo::findOrFail($todoId);

        if (!$this->canAccessTask($todo, $user->id)) {
            return response()->json([
                'success' => false,
                'message' => 'You are not allowed to update this task.',
            ], 403);
        }

        // Get previous progress.
        $previousProgress = TodoUserProgress::where('todo_id', $todo->id)
            ->where('user_id', $user->id)
            ->value('progress');

        // Save new progress.
        $progress = TodoUserProgress::updateOrCreate(
            [
                'todo_id' => $todo->id,
                'user_id' => $user->id,
            ],
            [
                'progress' => $validated['progress'],
            ]
        );

        // Log only when progress actually changes.
        if ($previousProgress === null || (int) $previousProgress !== (int) $progress->progress) {
            ActivityLogger::log(
                $user,
                $todo,
                'progress_updated',
                $user->name . ' updated progress from '
                    . ($previousProgress ?? 0) . '% to '
                    . $progress->progress . '%',
                [
                    'user_id' => $user->id,
                    'old_progress' => (int) ($previousProgress ?? 0),
                    'new_progress' => (int) $progress->progress,
                ]
            );
        }

        return response()->json([
            'success' => true,
            'message' => 'Your progress has been updated successfully.',
            'progress' => $progress->progress,
        ]);
    }

    /**
     * Admin: View individual progress for all task participants.
     */
    public function adminIndex($todoId)
    {
        $todo = Todo::with([
            'user:id,name,last_name,email',
            'collaborators:id,name,last_name,email',
            'userProgress.user:id,name,last_name,email',
            'subtasks',
        ])->findOrFail($todoId);

        $participants = collect();

        if ($todo->user) {
            $participants->push($todo->user);
        }

        foreach ($todo->collaborators as $collaborator) {
            $participants->push($collaborator);
        }

        $participants = $participants->unique('id')->values();

        $progressRecords = $todo->userProgress->keyBy('user_id');

        $result = $participants->map(function ($participant) use ($progressRecords) {
            $record = $progressRecords->get($participant->id);

            return [
                'user_id' => $participant->id,
                'name' => $participant->name,
                'last_name' => $participant->last_name,
                'email' => $participant->email,
                'progress' => $record ? $record->progress : 0,
            ];
        });

        return response()->json([
            'success' => true,
            'task_id' => $todo->id,
            'has_subtasks' => $todo->subtasks->isNotEmpty(),
            'participants_progress' => $result,
        ]);
    }

    /**
     * Check whether a user owns or collaborates on the task.
     */
    private function canAccessTask(Todo $todo, int $userId): bool
    {
        if ((int) $todo->user_id === $userId) {
            return true;
        }

        return $todo->collaborators()
            ->where('users.id', $userId)
            ->exists();
    }
}
