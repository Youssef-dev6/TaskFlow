
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('project_members', function (Blueprint $table) {
            $table->id();

            $table->foreignId('todo_list_id')
                ->constrained('todo_lists')
                ->cascadeOnDelete();

            $table->foreignId('user_id')
                ->constrained('users')
                ->cascadeOnDelete();

            $table->timestamps();

            $table->unique(['todo_list_id', 'user_id']);
        });

        // Keep users already assigned to existing tasks
        // as members of their projects.
        $existingAssignments = DB::table('todos')
            ->select('list_id', 'user_id')
            ->distinct()
            ->get();

        foreach ($existingAssignments as $assignment) {
            DB::table('project_members')->insertOrIgnore([
                'todo_list_id' => $assignment->list_id,
                'user_id' => $assignment->user_id,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('project_members');
    }
};
