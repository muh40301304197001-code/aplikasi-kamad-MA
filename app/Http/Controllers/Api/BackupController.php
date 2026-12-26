<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BackupController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'madrasah_id' => ['required', 'uuid'],
            'device_id' => ['nullable', 'string', 'max:64'],
            'checksum_sha256' => ['nullable', 'string', 'max:128'],
            'total_records' => ['nullable', 'integer', 'min:0'],
        ]);

        $backupId = (string) Str::uuid();
        $filename = sprintf('SIMKAMAD_BACKUP_%s_%s.json', now()->format('Y-m-d_His'), substr($backupId, 0, 8));

        $counts = [
            'employees' => DB::table('employees')->where('madrasah_id', $validated['madrasah_id'])->count(),
            'siswas' => DB::table('siswas')->where('madrasah_id', $validated['madrasah_id'])->count(),
            'financial_transactions' => DB::table('financial_transactions')->where('madrasah_id', $validated['madrasah_id'])->count(),
            'sync_changes' => DB::table('sync_changes')->where('madrasah_id', $validated['madrasah_id'])->count(),
        ];

        $manifest = [
            'id' => $backupId,
            'app' => 'SIMKAMAD',
            'madrasah_id' => $validated['madrasah_id'],
            'device_id' => $validated['device_id'] ?? $request->header('X-Device-Id'),
            'filename' => $filename,
            'created_at' => now()->toIso8601String(),
            'counts' => $counts,
            'total_records' => $validated['total_records'] ?? array_sum($counts),
            'checksum_sha256' => $validated['checksum_sha256'] ?? null,
            'status' => 'recorded',
        ];

        return response()->json([
            'success' => true,
            'backup' => $manifest,
        ], 201);
    }
}
