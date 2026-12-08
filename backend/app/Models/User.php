<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'name',
    'last_name',
    'email',
    'password',
    'email_notifications',
])]
#[Hidden([
    'password',
    'remember_token',
])]
class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'email_notifications' => 'array',
        ];
    }

    // Tasks created or owned by this user
    public function todos()
    {
        return $this->hasMany(Todo::class);
    }

    // Projects owned by this user
    public function todoLists()
    {
        return $this->hasMany(TodoList::class, 'user_id');
    }

    // Tasks shared with this user
    public function collaboratedTodos()
    {
        return $this->belongsToMany(
            Todo::class,
            'todo_collaborators'
        )->withTimestamps();
    }

    // Comments written by this user
    public function todoComments()
    {
        return $this->hasMany(TodoComment::class);
    }

    // Check if user is admin
    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    // Broadcast notifications channel
    public function receivesBroadcastNotificationsOn(): string
    {
        return 'user.' . $this->id;
    }

    public function activityLogs(): HasMany
{
    return $this->hasMany(ActivityLog::class);
}
}
