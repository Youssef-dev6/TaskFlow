<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $subject }}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f1fb;font-family:Arial,Helvetica,sans-serif;color:#252039;">

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"
           style="background-color:#f4f1fb;padding:35px 12px;">
        <tr>
            <td align="center">

                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"
                       style="max-width:600px;background-color:#ffffff;border-radius:18px;overflow:hidden;">

                    <!-- Header / Logo -->
                    <tr>
                        <td style="padding:28px 32px;background-color:#6d45d9;">
                            <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                                <tr>
                                    <td style="width:42px;height:42px;background-color:#ffffff;border-radius:12px;text-align:center;vertical-align:middle;">
                                        <span style="font-size:27px;font-weight:bold;color:#6d45d9;line-height:42px;">✓</span>
                                    </td>
                                    <td style="padding-left:12px;">
                                        <span style="font-size:25px;font-weight:bold;color:#ffffff;letter-spacing:-1px;">
                                            TodoFlow
                                        </span>
                                        <br>
                                        <span style="font-size:11px;color:#e8dfff;letter-spacing:1px;">
                                            ORGANIZE YOUR WORK
                                        </span>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding:36px 32px 20px;">

                            <p style="margin:0 0 12px;font-size:15px;color:#77718b;">
                                Hello {{ $recipientName }} 👋
                            </p>

                            <h1 style="margin:0 0 18px;font-size:27px;line-height:1.3;color:#30234f;">
                                {{ $heading }}
                            </h1>

                            <p style="margin:0 0 25px;font-size:15px;line-height:1.8;color:#625d73;">
                                {{ $messageText }}
                            </p>

                            <!-- Details -->
                            @if(!empty($details))
                                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"
                                       style="background-color:#f8f6fd;border:1px solid #eee9fa;border-radius:12px;margin-bottom:28px;">
                                    @foreach($details as $label => $value)
                                        <tr>
                                            <td style="padding:13px 17px;border-bottom:1px solid #eee9fa;font-size:13px;color:#77718b;width:38%;">
                                                {{ $label }}
                                            </td>
                                            <td style="padding:13px 17px;border-bottom:1px solid #eee9fa;font-size:14px;font-weight:bold;color:#30234f;">
                                                {{ $value ?: '—' }}
                                            </td>
                                        </tr>
                                    @endforeach
                                </table>
                            @endif

                            <!-- Button -->
                            <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto 25px;">
                                <tr>
                                    <td align="center" bgcolor="#6d45d9" style="border-radius:10px;">
                                        <a href="{{ $actionUrl }}"
                                           style="display:inline-block;padding:15px 28px;color:#ffffff;text-decoration:none;font-size:14px;font-weight:bold;border-radius:10px;">
                                            Open TodoFlow &nbsp; →
                                        </a>
                                    </td>
                                </tr>
                            </table>

                            <p style="margin:0;font-size:12px;line-height:1.7;color:#9993aa;text-align:center;">
                                You received this email because email notifications are enabled in your TodoFlow account.
                            </p>

                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="padding:22px 30px;background-color:#faf9fd;border-top:1px solid #f0edf6;text-align:center;">
                            <p style="margin:0 0 7px;font-size:13px;font-weight:bold;color:#6d45d9;">
                                TodoFlow
                            </p>
                            <p style="margin:0;font-size:11px;color:#9993aa;line-height:1.6;">
                                Stay organized. Stay productive.<br>
                                © {{ date('Y') }} TodoFlow. All rights reserved.
                            </p>
                        </td>
                    </tr>

                </table>

            </td>
        </tr>
    </table>

</body>
</html>
