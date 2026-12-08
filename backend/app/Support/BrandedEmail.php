<?php

namespace App\Support;

use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use Throwable;

class BrandedEmail
{
    public static function send(
        $recipient,
        string $subject,
        string $heading,
        string $messageText,
        array $details = []
    ): bool {
        if (!$recipient || !$recipient->email) {
            return false;
        }

        try {
            $recipientName = trim(
                $recipient->name . ' ' . ($recipient->last_name ?? '')
            );

            $frontendUrl = rtrim(
                config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:5173')),
                '/'
            );

            Mail::send('emails.branded-notification', [
                'subject' => $subject,
                'recipientName' => $recipientName ?: 'there',
                'heading' => $heading,
                'messageText' => $messageText,
                'details' => $details,
                'actionUrl' => $frontendUrl,
            ], function ($mail) use ($recipient, $subject) {
                $mail->to($recipient->email)
                    ->subject($subject);
            });

            return true;

        } catch (Throwable $e) {
            Log::error('TodoFlow email failed', [
                'recipient' => $recipient->email,
                'subject' => $subject,
                'error' => $e->getMessage(),
            ]);

            report($e);

            return false;
        }
    }
}
