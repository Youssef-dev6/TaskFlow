<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TodoUserProgress extends Model
{
    protected $table = 'todo_user_progress';

    protected $fillable = [
        'todo_id',
        'user_id',
        'progress',
    ];

    protected $casts = [
        'progress' => 'integer',
    ];

    public function todo()
    {
        return $this->belongsTo(Todo::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
