
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('todos', function (Blueprint $table) {
            $table->string('status')->default('todo');
            $table->softDeletes();
        });

        // Preserve the completion state of existing tasks.
        DB::table('todos')
            ->where('is_completed', 1)
            ->update(['status' => 'done']);
    }

    public function down(): void
    {
        Schema::table('todos', function (Blueprint $table) {
            $table->dropSoftDeletes();
            $table->dropColumn('status');
        });
    }
};
