<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use App\Models\Todo;
use App\Models\User;

class TodoList extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'user_id',
        'title',
        'color_code',
    ];

    public function todos()
    {
        return $this->hasMany(Todo::class, 'list_id');
    }

    // Project Members
    public function members()
    {
        return $this->belongsToMany(
            User::class,
            'project_members',
            'todo_list_id',
            'user_id'
        )->withTimestamps();
    }
}
