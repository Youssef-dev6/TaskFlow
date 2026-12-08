<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Todo;
use App\Models\TodoAttachment;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class TodoAttachmentController extends Controller
{
    /**
     * Check whether the current user can access this task.
     */
    private function authorizeTodo(Request $request, Todo $todo): bool
    {
        $user = $request->user();

        // Admin can access all tasks.
        if ($user->role === 'admin') {
            return true;
        }

        // Task owner.
        if ((int) $todo->user_id === (int) $user->id) {
            return true;
        }

        // Task collaborator.
        return $todo->collaborators()
            ->where('users.id', $user->id)
            ->exists();
    }

    /**
     * List task attachments.
     */
    public function index(Request $request, $todoId)
    {
        $todo = Todo::findOrFail($todoId);

        if (!$this->authorizeTodo($request, $todo)) {
            return response()->json([
                'success' => false,
                'message' => 'You are not authorized to access these attachments.',
            ], 403);
        }

        $attachments = $todo->attachments()
            ->with('user:id,name,last_name')
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'attachments' => $attachments,
        ]);
    }

    /**
     * Upload an attachment.
     */
    public function store(Request $request, $todoId)
    {
        $todo = Todo::findOrFail($todoId);

        if (!$this->authorizeTodo($request, $todo)) {
            return response()->json([
                'success' => false,
                'message' => 'You are not authorized to upload files to this task.',
            ], 403);
        }

        $validated = $request->validate([
            'file' => [
                'required',
                'file',
                'max:10240',
                'mimes:pdf,doc,docx,xls,xlsx,csv,txt,png,jpg,jpeg,webp',
            ],
        ]);

        $file = $validated['file'];

        $path = $file->store(
            'todo-attachments/' . $todo->id,
            'local'
        );

        try {
            $attachment = $todo->attachments()->create([
                'user_id' => $request->user()->id,
                'original_name' => basename($file->getClientOriginalName()),
                'file_path' => $path,
                'mime_type' => $file->getMimeType(),
                'file_size' => $file->getSize(),
            ]);
        } catch (\Throwable $exception) {
            Storage::disk('local')->delete($path);
            throw $exception;
        }

        // Activity Log: attachment uploaded.
        ActivityLogger::log(
            $request->user(),
            $todo,
            'attachment_uploaded',
            $request->user()->name . ' uploaded a file: ' . $attachment->original_name,
            [
                'attachment_id' => $attachment->id,
                'file_name' => $attachment->original_name,
                'file_size' => $attachment->file_size,
                'uploaded_by' => $request->user()->id,
            ]
        );

        return response()->json([
            'success' => true,
            'message' => 'File uploaded successfully.',
            'attachment' => $attachment->load('user:id,name,last_name'),
        ], 201);
    }

    /**
     * Download an attachment.
     */
    public function download(Request $request, $todoId, $attachmentId)
    {
        $todo = Todo::findOrFail($todoId);

        if (!$this->authorizeTodo($request, $todo)) {
            return response()->json([
                'success' => false,
                'message' => 'You are not authorized to download this file.',
            ], 403);
        }

        $attachment = $todo->attachments()->findOrFail($attachmentId);

        $disk = Storage::disk('local');

        if (!$disk->exists($attachment->file_path)) {
            return response()->json([
                'success' => false,
                'message' => 'File not found on storage.',
            ], 404);
        }

        return response()->download(
            $disk->path($attachment->file_path),
            $attachment->original_name
        );
    }

    /**
     * Delete an attachment.
     */
    public function destroy(Request $request, $todoId, $attachmentId)
    {
        $todo = Todo::findOrFail($todoId);

        if (!$this->authorizeTodo($request, $todo)) {
            return response()->json([
                'success' => false,
                'message' => 'You are not authorized to delete this file.',
            ], 403);
        }

        $attachment = $todo->attachments()->findOrFail($attachmentId);

        $user = $request->user();

        // Only uploader, task owner, or admin can delete.
        $isUploader = (int) $attachment->user_id === (int) $user->id;
        $isOwner = (int) $todo->user_id === (int) $user->id;
        $isAdmin = $user->role === 'admin';

        if (!$isUploader && !$isOwner && !$isAdmin) {
            return response()->json([
                'success' => false,
                'message' => 'Only the uploader, task owner, or admin can delete this file.',
            ], 403);
        }

        // Keep attachment information before deletion.
        $fileName = $attachment->original_name;
        $fileSize = $attachment->file_size;
        $attachmentId = $attachment->id;

        // Delete physical file.
        Storage::disk('local')->delete($attachment->file_path);

        // Delete attachment record.
        $attachment->delete();

        // Activity Log: attachment deleted.
        ActivityLogger::log(
            $user,
            $todo,
            'attachment_deleted',
            $user->name . ' deleted a file: ' . $fileName,
            [
                'attachment_id' => $attachmentId,
                'file_name' => $fileName,
                'file_size' => $fileSize,
                'deleted_by' => $user->id,
                'deleted_by_admin' => $isAdmin,
            ]
        );

        return response()->json([
            'success' => true,
            'message' => 'Attachment deleted successfully.',
        ]);
    }
}
