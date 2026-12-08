<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('todo_user_progress', function (Blueprint $table) {
            $table->id();

            $table->foreignId('todo_id')
                ->constrained('todos')
                ->cascadeOnDelete();

            $table->foreignId('user_id')
                ->constrained('users')
                ->cascadeOnDelete();

            $table->unsignedTinyInteger('progress')->default(0);

            $table->timestamps();

            $table->unique(['todo_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('todo_user_progress');
    }
};
