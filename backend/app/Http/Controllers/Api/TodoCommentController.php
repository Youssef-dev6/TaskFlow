<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Todo;
use App\Models\TodoComment;
use App\Models\User;
use App\Notifications\AppNotification;
use App\Support\BrandedEmail;
use App\Services\ActivityLogger;

class TodoCommentController extends Controller
{
    // Check if user is Admin, Task owner or collaborator
    private function canAccessTask($user, Todo $todo): bool
    {
        return $user->isAdmin()
            || (int) $todo->user_id === (int) $user->id
            || $todo->collaborators()
                ->where('users.id', $user->id)
                ->exists();
    }

    // Get Task Comments
    public function index(Request $request, $todoId)
    {
        $todo = Todo::findOrFail($todoId);

        if (!$this->canAccessTask($request->user(), $todo)) {
            return response()->json([
                'success' => false,
                'message' => 'You are not allowed to view these comments.',
            ], 403);
        }

        $comments = $todo->comments()
            ->with('user:id,name,last_name,email')
            ->get();

        return response()->json([
            'success' => true,
            'comments' => $comments,
        ]);
    }

    // Add Comment
    public function store(Request $request, $todoId)
    {
        $validated = $request->validate([
            'comment' => 'required|string|max:5000',
        ]);

        $todo = Todo::with('todoList')->findOrFail($todoId);
        $user = $request->user();

        if (!$this->canAccessTask($user, $todo)) {
            return response()->json([
                'success' => false,
                'message' => 'You are not allowed to comment on this task.',
            ], 403);
        }

        // Create comment
        $comment = $todo->comments()->create([
            'user_id' => $user->id,
            'comment' => $validated['comment'],
        ]);

        $senderName = trim(
            $user->name . ' ' . ($user->last_name ?? '')
        );

        // Log comment creation
        ActivityLogger::log(
            $user,
            $todo,
            'comment_added',
            "{$senderName} added a comment",
            [
                'comment_id' => $comment->id,
                'comment' => $comment->comment,
                'commenter_id' => $user->id,
                'commenter_name' => $senderName,
            ]
        );

        // Get task owner and collaborators, excluding commenter
        $recipientIds = $todo->collaborators()
            ->pluck('users.id')
            ->push($todo->user_id)
            ->unique()
            ->reject(fn ($id) => (int) $id === (int) $user->id)
            ->values();

        $emailNotifications = [];

        $projectName = $todo->todoList
            ? $todo->todoList->title
            : 'Unknown Project';

        foreach ($recipientIds as $recipientId) {
            $recipient = User::find($recipientId);

            if (!$recipient) {
                continue;
            }

            // In-App Notification always stays enabled
            $recipient->notify(new AppNotification(
                'New Task Comment',
                "{$senderName} commented on task: {$todo->title}",
                'task_comment',
                [
                    'task_id' => $todo->id,
                    'comment_id' => $comment->id,
                ]
            ));

            // Check recipient's email preferences
            $preferences = $recipient->email_notifications ?? [];

            $receivesEmail = $preferences['new_comment'] ?? true;

            $emailSent = false;

            // Send branded email
            if ($recipient->email && $receivesEmail) {
                $emailSent = BrandedEmail::send(
                    $recipient,
                    'New Comment - ' . $todo->title,
                    'New comment on your task!',
                    $senderName . ' added a new comment to a task.',
                    [
                        'Project' => $projectName,
                        'Task' => $todo->title,
                        'Comment By' => $senderName,
                        'Comment' => $comment->comment,
                    ]
                );
            }

            $emailNotifications[] = [
                'user_id' => $recipient->id,
                'email_enabled' => (bool) $receivesEmail,
                'email_sent' => $emailSent,
            ];
        }

        return response()->json([
            'success' => true,
            'message' => 'Comment added successfully.',
            'email_notifications' => $emailNotifications,
            'comment' => $comment->load('user:id,name,last_name,email'),
        ], 201);
    }

    // Delete own Comment (Admin can delete any comment)
    public function destroy(Request $request, $commentId)
    {
        $comment = TodoComment::findOrFail($commentId);
        $user = $request->user();

        if (
            (int) $comment->user_id !== (int) $user->id
            && !$user->isAdmin()
        ) {
            return response()->json([
                'success' => false,
                'message' => 'You can only delete your own comments.',
            ], 403);
        }

        // Get task before deleting comment
        $todo = $comment->todo;

        if ($todo) {
            $commenterName = trim(
                $comment->user->name . ' ' .
                ($comment->user->last_name ?? '')
            );

            // Log comment deletion before deleting it
            ActivityLogger::log(
                $user,
                $todo,
                'comment_deleted',
                "{$user->name} deleted a comment",
                [
                    'comment_id' => $comment->id,
                    'comment' => $comment->comment,
                    'commenter_id' => $comment->user_id,
                    'commenter_name' => $commenterName,
                ]
            );
        }

        $comment->delete();

        return response()->json([
            'success' => true,
            'message' => 'Comment deleted successfully.',
        ]);
    }
}
