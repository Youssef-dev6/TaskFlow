<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class EmailPreferenceController extends Controller
{
    /**
     * Default email preferences.
     */
    private function defaultPreferences(): array
    {
        return [
            'task_assigned' => true,
            'new_comment' => true,
            'task_status_changed' => true,
            'project_added' => true,
            'collaborator_added' => true,
        ];
    }

    /**
     * Get authenticated user's email preferences.
     */
    public function index(Request $request)
    {
        $user = $request->user();

        $savedPreferences = $user->email_notifications ?? [];

        if (is_string($savedPreferences)) {
            $savedPreferences = json_decode($savedPreferences, true) ?? [];
        }

        if (!is_array($savedPreferences)) {
            $savedPreferences = [];
        }

        $preferences = array_merge(
            $this->defaultPreferences(),
            $savedPreferences
        );

        return response()->json([
            'success' => true,
            'message' => 'Email settings retrieved successfully.',
            'email_notifications' => $preferences,
        ]);
    }

    /**
     * Update authenticated user's email preferences.
     */
    public function update(Request $request)
    {
        $validated = $request->validate([
            'task_assigned' => ['sometimes', 'boolean'],
            'new_comment' => ['sometimes', 'boolean'],
            'task_status_changed' => ['sometimes', 'boolean'],
            'project_added' => ['sometimes', 'boolean'],
            'collaborator_added' => ['sometimes', 'boolean'],
        ]);

        $user = $request->user();

        $savedPreferences = $user->email_notifications ?? [];

        if (is_string($savedPreferences)) {
            $savedPreferences = json_decode($savedPreferences, true) ?? [];
        }

        if (!is_array($savedPreferences)) {
            $savedPreferences = [];
        }

        $currentPreferences = array_merge(
            $this->defaultPreferences(),
            $savedPreferences
        );

        $updatedPreferences = array_merge(
            $currentPreferences,
            $validated
        );

        // Make sure values are stored as real booleans.
        foreach ($updatedPreferences as $key => $value) {
            $updatedPreferences[$key] = filter_var(
                $value,
                FILTER_VALIDATE_BOOLEAN
            );
        }

        $user->email_notifications = $updatedPreferences;
        $user->save();

        return response()->json([
            'success' => true,
            'message' => 'Email settings updated successfully.',
            'email_notifications' => $updatedPreferences,
        ]);
    }
}
