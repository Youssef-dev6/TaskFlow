<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('project_members', function (Blueprint $table) {
            $table->foreignId('todo_list_id')
                ->after('id')
                ->constrained('todo_lists')
                ->cascadeOnDelete();

            $table->foreignId('user_id')
                ->after('todo_list_id')
                ->constrained('users')
                ->cascadeOnDelete();

            $table->unique(['todo_list_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::table('project_members', function (Blueprint $table) {
            $table->dropUnique(['todo_list_id', 'user_id']);
            $table->dropForeign(['todo_list_id']);
            $table->dropForeign(['user_id']);
            $table->dropColumn(['todo_list_id', 'user_id']);
        });
    }
};
