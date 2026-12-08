<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\TodoList;
use App\Models\User;
use App\Notifications\AppNotification;
use App\Support\BrandedEmail;

class TodoListController extends Controller
{
    // Get user's active lists with tasks count
    public function index(Request $request)
    {
        $lists = $request->user()
            ->todoLists()
            ->withCount('todos')
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'data' => $lists,
        ]);
    }

    // Create list
    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'color_code' => 'nullable|string|max:20',
        ]);

        $list = $request->user()->todoLists()->create($validated);

        return response()->json([
            'success' => true,
            'message' => 'List created successfully',
            'data' => $list,
        ], 201);
    }

    // Update list
    public function update(Request $request, string $id)
    {
        $validated = $request->validate([
            'title' => 'sometimes|required|string|max:255',
            'color_code' => 'sometimes|nullable|string|max:20',
        ]);

        $list = $request->user()
            ->todoLists()
            ->findOrFail($id);

        $list->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'List updated successfully',
            'data' => $list,
        ]);
    }

    // Soft delete list
    public function destroy(Request $request, string $id)
    {
        $list = $request->user()
            ->todoLists()
            ->findOrFail($id);

        $list->delete();

        return response()->json([
            'success' => true,
            'message' => 'List moved to trash successfully',
        ]);
    }

    // Get deleted lists
    public function trash(Request $request)
    {
        $lists = $request->user()
            ->todoLists()
            ->onlyTrashed()
            ->withCount('todos')
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'data' => $lists,
        ]);
    }

    // Restore list
    public function restore(Request $request, string $id)
    {
        $list = $request->user()
            ->todoLists()
            ->onlyTrashed()
            ->findOrFail($id);

        $list->restore();

        return response()->json([
            'success' => true,
            'message' => 'List restored successfully',
            'data' => $list,
        ]);
    }

    // Permanently delete list
    public function forceDestroy(Request $request, string $id)
    {
        $list = $request->user()
            ->todoLists()
            ->onlyTrashed()
            ->findOrFail($id);

        $list->forceDelete();

        return response()->json([
            'success' => true,
            'message' => 'List permanently deleted',
        ]);
    }

    // Admin: Get all Projects with Members
    public function adminIndex()
    {
        $projects = TodoList::withCount('todos')
            ->with('members:id,name,last_name,email')
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'projects' => $projects,
        ]);
    }

    // Admin: Create Project
    public function adminStore(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'color_code' => 'nullable|string|max:20',
        ]);

        $project = TodoList::create([
            'user_id' => $request->user()->id,
            'title' => $validated['title'],
            'color_code' => $validated['color_code'] ?? null,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Project created successfully',
            'project' => $project,
        ], 201);
    }

    // Get Projects containing tasks assigned to or shared with logged-in user
    
public function myProjects(Request $request)
{
    $user = $request->user();
    $userId = (int) $user->id;
    $isAdmin = $user->role === 'admin';

    $projects = TodoList::whereHas('todos', function ($query) use ($userId, $isAdmin) {

        // Admin can access all tasks.
        if (!$isAdmin) {
            $query->where(function ($q) use ($userId) {
                $q->where('user_id', $userId)
                    ->orWhereHas('collaborators', function ($collaborators) use ($userId) {
                        $collaborators->where('users.id', $userId);
                    });
            });
        }

    })
        ->with([
            'todos' => function ($query) use ($userId, $isAdmin) {

                // Normal users see only their tasks and shared tasks.
                if (!$isAdmin) {
                    $query->where(function ($q) use ($userId) {
                        $q->where('user_id', $userId)
                            ->orWhereHas('collaborators', function ($collaborators) use ($userId) {
                                $collaborators->where('users.id', $userId);
                            });
                    });
                }

                $query->with([
                    'subtasks',
                    'user:id,name,last_name',
                    'collaborators:id,name,last_name,email',
                    'userProgress' => function ($progressQuery) use ($userId) {
                        $progressQuery->where('user_id', $userId);
                    },
                ])->withCount('subtasks');
            },
        ])
        ->latest()
        ->get();

    // Attach the logged-in user's individual progress.
    $projects->each(function ($project) use ($userId) {
        $project->todos->each(function ($todo) use ($userId) {

            $todo->setAttribute(
                'is_shared',
                (int) $todo->user_id !== $userId
            );

            $myProgress = $todo->userProgress->first();

            $todo->setAttribute(
                'my_progress',
                $myProgress ? (int) $myProgress->progress : 0
            );

            $todo->makeHidden('progress');
        });
    });

    return response()->json([
        'success' => true,
        'projects' => $projects,
    ]);
}


    // Admin: Update Project
    public function adminUpdate(Request $request, $projectId)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'color_code' => 'nullable|string|max:20',
        ]);

        $project = TodoList::findOrFail($projectId);

        $project->update([
            'title' => $validated['title'],
            'color_code' => $validated['color_code'] ?? null,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Project updated successfully',
            'project' => $project,
        ]);
    }

    // Admin: Delete Project
    public function adminDestroy($projectId)
    {
        $project = TodoList::findOrFail($projectId);

        // Soft delete all tasks inside this project.
        $project->todos()->delete();

        // Soft delete the project.
        $project->delete();

        return response()->json([
            'success' => true,
            'message' => 'Project and its tasks deleted successfully',
        ]);
    }

    // Admin: Add Members to Project
    public function adminAddMembers(Request $request, $projectId)
    {
        $validated = $request->validate([
            'user_ids' => 'required|array|min:1',
            'user_ids.*' => 'required|integer|distinct|exists:users,id',
        ]);

        $project = TodoList::findOrFail($projectId);

        // Get members who are already in the project.
        $existingMemberIds = $project->members()
            ->whereIn('users.id', $validated['user_ids'])
            ->pluck('users.id')
            ->toArray();

        // Keep only new members.
        $newMemberIds = array_values(
            array_diff($validated['user_ids'], $existingMemberIds)
        );

        // Add members without removing existing ones.
        $project->members()->syncWithoutDetaching($validated['user_ids']);

        $emailNotifications = [];

        // Notify only newly added members.
        if (!empty($newMemberIds)) {
            $newMembers = $project->members()
                ->whereIn('users.id', $newMemberIds)
                ->get();

            $admin = $request->user();

            foreach ($newMembers as $member) {
                // In-App Notification is always sent.
                $member->notify(new AppNotification(
                    'Added to Project',
                    "You have been added to project: {$project->title}",
                    'project_added',
                    [
                        'project_id' => $project->id,
                    ]
                ));

                // Check this member's email preference.
                $preferences = $member->email_notifications ?? [];
                $emailEnabled = $preferences['project_added'] ?? true;

                $emailSent = false;

                if ($emailEnabled && $member->email) {
                    $adminName = trim(
                        $admin->name . ' ' . ($admin->last_name ?? '')
                    );

                    $emailSent = BrandedEmail::send(
                        $member,
                        'You Have Been Added to Project - ' . $project->title,
                        'Welcome to a new project!',
                        $adminName . ' added you to a project. You can now collaborate with your team.',
                        [
                            'Project' => $project->title,
                            'Added By' => $adminName,
                        ]
                    );
                }

                $emailNotifications[] = [
                    'user_id' => $member->id,
                    'email_enabled' => (bool) $emailEnabled,
                    'email_sent' => $emailSent,
                ];
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Project members added successfully.',
            'new_members_count' => count($newMemberIds),
            'email_notifications' => $emailNotifications,
            'members' => $project->members()
                ->get([
                    'users.id',
                    'users.name',
                    'users.last_name',
                    'users.email',
                ]),
        ]);
    }

    // Admin: Remove Member from Project
    public function adminRemoveMember($projectId, $userId)
    {
        $project = TodoList::findOrFail($projectId);
        $user = User::findOrFail($userId);

        $hasTasks = \App\Models\Todo::withTrashed()
            ->where('list_id', $project->id)
            ->where('user_id', $user->id)
            ->exists();

        if ($hasTasks) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot remove this member because they have assigned tasks.',
            ], 422);
        }

        $project->members()->detach($user->id);

        return response()->json([
            'success' => true,
            'message' => 'Member removed successfully',
        ]);
    }
}
