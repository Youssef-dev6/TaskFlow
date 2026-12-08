<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Todo;
use App\Models\TodoSubtask;
use App\Services\ActivityLogger;
class TodoSubtaskController extends Controller
{
    // Get subtasks of the authenticated user's Todo
    public function index(Request $request, $todoId)
    {
        $todo = $request->user()
            ->todos()
            ->findOrFail($todoId);

        $subtasks = $todo->subtasks()->latest()->get();

        return response()->json([
            'success' => true,
            'subtasks' => $subtasks,
            'progress' => $this->getProgress($subtasks),
        ]);
    }

    // Create a subtask
    public function store(Request $request, $todoId)
    {
        $todo = $request->user()
            ->todos()
            ->findOrFail($todoId);

        $validated = $request->validate([
            'title' => 'required|string|max:255',
        ]);

        $subtask = $todo->subtasks()->create([
            'title' => $validated['title'],
            'is_completed' => false,
        ]);

        ActivityLogger::log(
    $request->user(),
    $todo,
    'subtask_created',
    'Created subtask: ' . $subtask->title,
    [
        'subtask_id' => $subtask->id,
        'subtask_title' => $subtask->title,
    ]
);

        $subtasks = $todo->subtasks()->get();

        return response()->json([
            'success' => true,
            'message' => 'Subtask created successfully',
            'subtask' => $subtask,
            'progress' => $this->getProgress($subtasks),
        ], 201);
    }

    // Update a subtask
    public function update(Request $request, $todoId, $subtaskId)
    {
        $todo = $request->user()
            ->todos()
            ->findOrFail($todoId);

        $subtask = $todo->subtasks()
            ->findOrFail($subtaskId);

        $validated = $request->validate([
            'title' => 'sometimes|required|string|max:255',
            'is_completed' => 'sometimes|boolean',
        ]);

        $subtask->update($validated);

        ActivityLogger::log(
    $request->user(),
    $todo,
    'subtask_updated',
    'Updated subtask: ' . $subtask->title,
    [
        'subtask_id' => $subtask->id,
        'subtask_title' => $subtask->title,
        'changes' => $validated,
    ]
);

        $subtasks = $todo->subtasks()->get();

        return response()->json([
            'success' => true,
            'message' => 'Subtask updated successfully',
            'subtask' => $subtask->fresh(),
            'progress' => $this->getProgress($subtasks),
        ]);
    }

    // Delete a subtask
    public function destroy(Request $request, $todoId, $subtaskId)
    {
        $todo = $request->user()
            ->todos()
            ->findOrFail($todoId);

        $subtask = $todo->subtasks()
            ->findOrFail($subtaskId);

        $subtask->delete();

        ActivityLogger::log(
    $request->user(),
    $todo,
    'subtask_deleted',
    'Deleted subtask: ' . $subtask->title,
    [
        'subtask_id' => $subtask->id,
        'subtask_title' => $subtask->title,
    ]
);

        $subtasks = $todo->subtasks()->get();

        return response()->json([
            'success' => true,
            'message' => 'Subtask deleted successfully',
            'progress' => $this->getProgress($subtasks),
        ]);
    }

    // ADMIN: Get subtasks of any active Todo
    public function adminIndex($todoId)
    {
        $todo = Todo::findOrFail($todoId);

        $subtasks = $todo->subtasks()->latest()->get();

        return response()->json([
            'success' => true,
            'subtasks' => $subtasks,
            'progress' => $this->getProgress($subtasks),
        ]);
    }

    // ADMIN: Create a subtask for any active Todo
    public function adminStore(Request $request, $todoId)
    {
        $todo = Todo::findOrFail($todoId);

        $validated = $request->validate([
            'title' => 'required|string|max:255',
        ]);

        $subtask = $todo->subtasks()->create([
            'title' => $validated['title'],
            'is_completed' => false,
        ]);

        ActivityLogger::log(
    $request->user(),
    $todo,
    'subtask_created',
    'Admin created subtask: ' . $subtask->title,
    [
        'subtask_id' => $subtask->id,
        'subtask_title' => $subtask->title,
        'created_by_admin' => true,
    ]
);  

        $subtasks = $todo->subtasks()->get();

        return response()->json([
            'success' => true,
            'message' => 'Subtask created successfully',
            'subtask' => $subtask,
            'progress' => $this->getProgress($subtasks),
        ], 201);
    }

    // ADMIN: Update a subtask
    public function adminUpdate(Request $request, $todoId, $subtaskId)
    {
        $todo = Todo::findOrFail($todoId);

        $subtask = $todo->subtasks()
            ->findOrFail($subtaskId);

        $validated = $request->validate([
            'title' => 'sometimes|required|string|max:255',
            'is_completed' => 'sometimes|boolean',
        ]);

        $subtask->update($validated);

        ActivityLogger::log(
    $request->user(),
    $todo,
    'subtask_updated',
    'Admin updated subtask: ' . $subtask->title,
    [
        'subtask_id' => $subtask->id,
        'subtask_title' => $subtask->title,
        'changes' => $validated,
        'updated_by_admin' => true,
    ]
);

        $subtasks = $todo->subtasks()->get();

        return response()->json([
            'success' => true,
            'message' => 'Subtask updated successfully',
            'subtask' => $subtask->fresh(),
            'progress' => $this->getProgress($subtasks),
        ]);
    }

    // ADMIN: Delete a subtask
    public function adminDestroy($todoId, $subtaskId)
    {
        $todo = Todo::findOrFail($todoId);

        $subtask = $todo->subtasks()
            ->findOrFail($subtaskId);

        $subtask->delete();

        ActivityLogger::log(
    request()->user(),
    $todo,
    'subtask_deleted',
    'Admin deleted subtask: ' . $subtask->title,
    [
        'subtask_id' => $subtask->id,
        'subtask_title' => $subtask->title,
        'deleted_by_admin' => true,
    ]
);

$subtask->delete();

        $subtasks = $todo->subtasks()->get();

        return response()->json([
            'success' => true,
            'message' => 'Subtask deleted successfully',
            'progress' => $this->getProgress($subtasks),
        ]);
    }

    // Calculate progress
    private function getProgress($subtasks)
    {
        $total = $subtasks->count();

        $completed = $subtasks->where('is_completed', true)->count();

        return [
            'total' => $total,
            'completed' => $completed,
            'percentage' => $total > 0
                ? (int) round(($completed / $total) * 100)
                : 0,
        ];
    }
}
