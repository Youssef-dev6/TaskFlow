<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class TestEmail extends Mailable
{
    use Queueable, SerializesModels;

    public function build()
    {
        return $this->subject('Todo List - SMTP Test')
            ->html('<h1>Gmail SMTP Works!</h1><p>Your Laravel email configuration is working successfully.</p>');
    }
}
