<?php

namespace App\Services;

use App\Models\ActivityLog;
use App\Models\Todo;
use App\Models\User;

class ActivityLogger
{
    public static function log(
        ?User $user,
        ?Todo $todo,
        string $action,
        string $description,
        array $properties = []
    ): ActivityLog {
        return ActivityLog::create([
            'user_id' => $user?->id,
            'todo_id' => $todo?->id,
            'action' => $action,
            'description' => $description,
            'properties' => $properties ?: null,
        ]);
    }
}
