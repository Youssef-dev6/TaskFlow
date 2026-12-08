<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Todo extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'user_id',
        'list_id',
        'title',
        'description',
        'is_completed',
        'status',
        'progress',
        'priority',
        'due_date',
    ];

    protected $casts = [
        'is_completed' => 'boolean',
        'progress' => 'integer',
        'due_date' => 'date:Y-m-d',
    ];

    // Task owner
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    // Project or List
    public function todoList()
    {
        return $this->belongsTo(TodoList::class, 'list_id');
    }

    // Subtasks
    public function subtasks()
    {
        return $this->hasMany(TodoSubtask::class);
    }

    // Collaborators
    public function collaborators()
    {
        return $this->belongsToMany(
            User::class,
            'todo_collaborators'
        )->withTimestamps();
    }

    // Individual progress for each user
    public function userProgress()
    {
        return $this->hasMany(TodoUserProgress::class);
    }

    // Comments
    public function comments()
    {
        return $this->hasMany(TodoComment::class)->latest();
    }


    // File Attachments
    public function attachments()
    {
        return $this->hasMany(TodoAttachment::class);
    }

    public function activityLogs(): HasMany
{
    return $this->hasMany(ActivityLog::class);
}           

}
