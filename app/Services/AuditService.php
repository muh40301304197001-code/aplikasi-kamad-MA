<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AuditService
{
    public function log(
        string $action,
        string $tableName,
        ?string $recordId = null,
        array $oldValues = [],
        array $newValues = [],
        ?string $madrasahId = null,
        ?string $userId = null,
        ?string $deviceId = null,
        ?string $ipAddress = null
    ): void {
        DB::table('audit_logs')->insert([
            'id' => (string) Str::uuid(),
            'madrasah_id' => $madrasahId,
            'user_id' => $userId,
            'device_id' => $deviceId,
            'action' => $action,
            'table_name' => $tableName,
            'record_id' => $recordId,
            'old_values' => empty($oldValues) ? null : json_encode($oldValues),
            'new_values' => empty($newValues) ? null : json_encode($newValues),
            'ip_address' => $ipAddress,
            'created_at' => now(),
        ]);
    }
}
