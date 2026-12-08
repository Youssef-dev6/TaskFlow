<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\TodoListController;
use App\Http\Controllers\Api\Admin\UserController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\TodoSubtaskController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\TaskCollaborationController;
use App\Http\Controllers\Api\TodoCommentController;
use App\Http\Controllers\Api\EmailPreferenceController;
use App\Http\Controllers\Api\TodoProgressController;
use App\Http\Controllers\Api\TodoAttachmentController;
use App\Http\Controllers\Api\ActivityLogController;

use App\Http\Controllers\TodoController;

// Authentication
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    // Activity Logs
Route::get('/todos/{todoId}/activities', [ActivityLogController::class, 'index']);
// Admin Activity Logs
Route::get('/activities', [ActivityLogController::class, 'adminIndex']);
Route::get('/activities/export', [ActivityLogController::class, 'exportCsv']);
Route::get('/activities/export/pdf', [ActivityLogController::class, 'exportPdf']);
    // Authenticated User
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

    Route::post('/logout', [AuthController::class, 'logout']);
    Route::put('/profile', [ProfileController::class, 'update']);

    // Email Notification Settings
    Route::get('/email-settings', [
        EmailPreferenceController::class,
        'index'
    ]);

    Route::put('/email-settings', [
        EmailPreferenceController::class,
        'update'
    ]);

    // Lists CRUD
    Route::get('/lists', [TodoListController::class, 'index']);
    Route::post('/lists', [TodoListController::class, 'store']);
    Route::put('/lists/{id}', [TodoListController::class, 'update']);
    Route::delete('/lists/{id}', [TodoListController::class, 'destroy']);

    // Lists Trash
    Route::get('/lists/trash', [TodoListController::class, 'trash']);
    Route::post('/lists/{id}/restore', [TodoListController::class, 'restore']);
    Route::delete('/lists/{id}/force', [TodoListController::class, 'forceDestroy']);

    // Todos CRUD - Normal User
    Route::get('/todos', [TodoController::class, 'index']);
    Route::post('/todos', [TodoController::class, 'store']);
    Route::put('/todos/{id}', [TodoController::class, 'update']);
    Route::delete('/todos/{id}', [TodoController::class, 'destroy']);
    
    // Task File Attachments
Route::get('/todos/{todoId}/attachments', [
    TodoAttachmentController::class,
    'index'
]);

Route::post('/todos/{todoId}/attachments', [
    TodoAttachmentController::class,
    'store'
]);

Route::get('/todos/{todoId}/attachments/{attachmentId}/download', [
    TodoAttachmentController::class,
    'download'
]);

Route::delete('/todos/{todoId}/attachments/{attachmentId}', [
    TodoAttachmentController::class,
    'destroy'
]);

    // Todos Trash - Normal User
    Route::get('/todos/trash', [TodoController::class, 'trash']);
    Route::post('/todos/{id}/restore', [TodoController::class, 'restore']);
    Route::delete('/todos/{id}/force', [TodoController::class, 'forceDestroy']);
    
    // Individual Task Progress
Route::get('/todos/{todoId}/my-progress', [
    TodoProgressController::class,
    'myProgress'
]);

Route::put('/todos/{todoId}/my-progress', [
    TodoProgressController::class,
    'updateMyProgress'
]);

// Admin: View all participants' progress
Route::get('/admin/todos/{todoId}/progress', [
    TodoProgressController::class,
    'adminIndex'
])->middleware('admin');
    // Admin Routes
    Route::middleware('admin')->prefix('admin')->group(function () {

        Route::get('/check', function (Request $request) {
            return response()->json([
                'success' => true,
                'message' => 'Welcome Admin!',
                'user' => $request->user(),
            ]);
        });

        // Admin User Management
        Route::get('/users', [UserController::class, 'index']);
        Route::post('/users', [UserController::class, 'store']);
        Route::put('/users/{id}', [UserController::class, 'update']);
        Route::delete('/users/{id}', [UserController::class, 'destroy']);

        // Admin Todos
        Route::get('/todos', [TodoController::class, 'adminIndex']);
        Route::put('/todos/{id}', [TodoController::class, 'adminUpdate']);
        Route::post('/projects/{projectId}/todos', [
            TodoController::class,
            'adminStore'
        ]);

        // Admin Task Collaboration
        Route::post('/todos/{todoId}/collaborators', [
            TaskCollaborationController::class,
            'addCollaborators'
        ]);

        Route::get('/todos/{todoId}/collaborators', [
            TaskCollaborationController::class,
            'index'
        ]);

        Route::delete('/todos/{todoId}/collaborators/{userId}', [
            TaskCollaborationController::class,
            'removeCollaborator'
        ]);

        // Admin Subtasks
        Route::get('/todos/{todoId}/subtasks', [
            TodoSubtaskController::class,
            'adminIndex'
        ]);

        Route::post('/todos/{todoId}/subtasks', [
            TodoSubtaskController::class,
            'adminStore'
        ]);

        Route::put('/todos/{todoId}/subtasks/{subtaskId}', [
            TodoSubtaskController::class,
            'adminUpdate'
        ]);

        Route::delete('/todos/{todoId}/subtasks/{subtaskId}', [
            TodoSubtaskController::class,
            'adminDestroy'
        ]);

        // Admin Projects
        Route::get('/projects', [TodoListController::class, 'adminIndex']);
        Route::post('/projects', [TodoListController::class, 'adminStore']);

        Route::put('/projects/{projectId}', [
            TodoListController::class,
            'adminUpdate'
        ]);

        Route::delete('/projects/{projectId}', [
            TodoListController::class,
            'adminDestroy'
        ]);

        // Project Members Management
        Route::post('/projects/{projectId}/members', [
            TodoListController::class,
            'adminAddMembers'
        ]);

        Route::delete('/projects/{projectId}/members/{userId}', [
            TodoListController::class,
            'adminRemoveMember'
        ]);
    });

    // Subtasks - Normal User
    Route::get('/todos/{todoId}/subtasks', [
        TodoSubtaskController::class,
        'index'
    ]);

    Route::post('/todos/{todoId}/subtasks', [
        TodoSubtaskController::class,
        'store'
    ]);

    Route::put('/todos/{todoId}/subtasks/{subtaskId}', [
        TodoSubtaskController::class,
        'update'
    ]);

    Route::delete('/todos/{todoId}/subtasks/{subtaskId}', [
        TodoSubtaskController::class,
        'destroy'
    ]);

    // Projects assigned to logged-in user
    Route::get('/my-projects', [TodoListController::class, 'myProjects']);

    // Notifications
    Route::get('/notifications', [NotificationController::class, 'index']);

    Route::put('/notifications/{id}/read', [
        NotificationController::class,
        'markAsRead'
    ]);

    Route::put('/notifications/read-all', [
        NotificationController::class,
        'markAllAsRead'
    ]);

    Route::delete('/notifications/{id}', [
        NotificationController::class,
        'destroy'
    ]);

    // Task Comments
    Route::get('/todos/{todoId}/comments', [
        TodoCommentController::class,
        'index'
    ]);

    Route::post('/todos/{todoId}/comments', [
        TodoCommentController::class,
        'store'
    ]);

    Route::delete('/comments/{commentId}', [
        TodoCommentController::class,
        'destroy'
    ]);
});
