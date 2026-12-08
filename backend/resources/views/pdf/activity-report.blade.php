
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">

    <title>TASKFLOW - Activity Report</title>

    <style>
        @page {
            margin: 35px 35px 55px 35px;
        }

        body {
            font-family: DejaVu Sans, sans-serif;
            color: #25243a;
            font-size: 10px;
            line-height: 1.5;
        }

        .header {
            background: #211b45;
            color: white;
            padding: 22px;
            border-radius: 10px;
        }

        .brand {
            font-size: 25px;
            font-weight: bold;
            letter-spacing: 2px;
            color: #ffffff;
        }

        .brand span {
            color: #a78bfa;
        }

        .subtitle {
            color: #d6d0f5;
            font-size: 10px;
            margin-top: 4px;
        }

        .report-label {
            color: #c4b5fd;
            font-size: 9px;
            text-transform: uppercase;
            letter-spacing: 1.5px;
            margin-top: 15px;
        }

        .report-title {
            font-size: 20px;
            font-weight: bold;
            margin-top: 3px;
        }

        .meta {
            margin-top: 12px;
            color: #e5e0ff;
            font-size: 9px;
        }

        .section-title {
            color: #30245e;
            font-size: 13px;
            font-weight: bold;
            margin-top: 25px;
            margin-bottom: 10px;
        }

        .stats-table {
            width: 100%;
            border-collapse: separate;
            border-spacing: 7px;
            margin-left: -7px;
        }

        .stat-card {
            background: #f5f2ff;
            border: 1px solid #e6ddff;
            padding: 12px;
            border-radius: 7px;
            width: 25%;
        }

        .stat-label {
            color: #71658f;
            font-size: 8px;
            text-transform: uppercase;
        }

        .stat-value {
            color: #5b35b5;
            font-size: 20px;
            font-weight: bold;
            margin-top: 5px;
        }

        .filter-info {
            background: #f8f7fc;
            border-left: 3px solid #8b5cf6;
            padding: 9px 12px;
            margin-top: 12px;
            color: #625b75;
            font-size: 9px;
        }

        .activity-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 8px;
        }

        .activity-table thead {
            display: table-header-group;
        }

        .activity-table th {
            background: #30245e;
            color: white;
            text-align: left;
            padding: 10px 7px;
            font-size: 8px;
            text-transform: uppercase;
        }

        .activity-table td {
            padding: 9px 7px;
            border-bottom: 1px solid #ece9f4;
            vertical-align: top;
            font-size: 8px;
            word-wrap: break-word;
        }

        .activity-table tr:nth-child(even) {
            background: #f8f7fc;
        }

        .action {
            color: #6d45bd;
            font-weight: bold;
        }

        .description {
            color: #514b61;
        }

        .muted {
            color: #8c8799;
        }

        .empty {
            text-align: center;
            padding: 25px;
            color: #8c8799;
            background: #f8f7fc;
        }

        .footer {
            position: fixed;
            bottom: -35px;
            left: 0;
            right: 0;
            border-top: 1px solid #e7e2f0;
            padding-top: 8px;
            color: #8c8799;
            font-size: 8px;
        }

        .footer-left {
            float: left;
        }

        .footer-right {
            float: right;
        }

        .page-number:after {
            content: counter(page);
        }

        .page-count:after {
            content: counter(pages);
        }
    </style>
</head>

<body>

    {{-- HEADER --}}
    <div class="header">
        <div class="brand">
            TASK<span>FLOW</span>
        </div>

        <div class="subtitle">
            Organize your work. Track your progress.
        </div>

        <div class="report-label">
            Official System Report
        </div>

        <div class="report-title">
            Activity Report
        </div>

        <div class="meta">
            Generated: {{ $generatedAt }}
            &nbsp; | &nbsp;
            Total Records: {{ $activities->count() }}
        </div>
    </div>

    {{-- STATISTICS --}}
    <div class="section-title">
        Activity Overview
    </div>

    <table class="stats-table">
        <tr>
            <td class="stat-card">
                <div class="stat-label">Total Activities</div>
                <div class="stat-value">{{ $stats['total'] }}</div>
            </td>

            <td class="stat-card">
                <div class="stat-label">Comments</div>
                <div class="stat-value">{{ $stats['comments'] }}</div>
            </td>

            <td class="stat-card">
                <div class="stat-label">Tasks Created</div>
                <div class="stat-value">{{ $stats['tasks_created'] }}</div>
            </td>

            <td class="stat-card">
                <div class="stat-label">Progress Updates</div>
                <div class="stat-value">{{ $stats['progress_updates'] }}</div>
            </td>
        </tr>
    </table>

    {{-- FILTERS --}}
    <div class="filter-info">
        <strong>Applied Filters:</strong>

        Type: {{ $filters['type'] }}
        &nbsp; | &nbsp;

        User: {{ $filters['user'] }}
        &nbsp; | &nbsp;

        Search: {{ $filters['search'] ?: 'None' }}
    </div>

    {{-- ACTIVITY TABLE --}}
    <div class="section-title">
        Activity Details
    </div>

    <table class="activity-table">
        <thead>
            <tr>
                <th width="7%">ID</th>
                <th width="17%">User</th>
                <th width="17%">Task</th>
                <th width="16%">Action</th>
                <th width="27%">Description</th>
                <th width="16%">Date</th>
            </tr>
        </thead>

        <tbody>
            @forelse($activities as $activity)
                <tr>
                    <td>#{{ $activity->id }}</td>

                    <td>
                        {{ $activity->user
                            ? trim($activity->user->name . ' ' . $activity->user->last_name)
                            : 'Deleted User' }}
                    </td>

                    <td>
                        {{ $activity->todo?->title ?? 'Deleted Task' }}
                    </td>

                    <td class="action">
                        {{ ucfirst(str_replace('_', ' ', $activity->action)) }}
                    </td>

                    <td class="description">
                        {{ $activity->description }}
                    </td>

                    <td class="muted">
                        {{ $activity->created_at?->format('Y-m-d H:i') }}
                    </td>
                </tr>
            @empty
                <tr>
                    <td colspan="6" class="empty">
                        No activities found for the selected filters.
                    </td>
                </tr>
            @endforelse
        </tbody>
    </table>

    {{-- FOOTER --}}
    <div class="footer">
        <div class="footer-left">
            TASKFLOW &copy; {{ date('Y') }} - Activity Management System
        </div>

        <div class="footer-right">
            Page <span class="page-number"></span>
            of <span class="page-count"></span>
        </div>
    </div>

</body>
</html>
