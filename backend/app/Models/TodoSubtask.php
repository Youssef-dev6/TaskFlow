<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TodoSubtask extends Model
{
    protected $fillable = [
        'todo_id',
        'title',
        'is_completed',
    ];

    protected $casts = [
        'is_completed' => 'boolean',
    ];

    public function todo()
    {
        return $this->belongsTo(Todo::class);
    }
}
