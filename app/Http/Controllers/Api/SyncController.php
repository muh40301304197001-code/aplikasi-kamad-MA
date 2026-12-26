<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class SyncController extends Controller
{
    public function push(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'device_id' => ['required', 'string', 'max:64'],
            'batch_id' => ['required', 'uuid'],
            'madrasah_id' => ['required', 'uuid'],
            'changes' => ['required', 'array'],
            'changes.*.entity' => ['required', 'string', 'max:64'],
            'changes.*.id' => ['required', 'uuid'],
            'changes.*.operation' => ['required', 'in:upsert,delete'],
            'changes.*.version' => ['required', 'integer', 'min:1'],
            'changes.*.data' => ['nullable', 'array'],
        ]);

        $idempotencyKey = $request->header('Idempotency-Key') ?? $validated['batch_id'];
        $requestHash = hash('sha256', json_encode($validated));

        $existingKey = DB::table('idempotency_keys')->where('key', $idempotencyKey)->first();
        if ($existingKey) {
            return response()->json(
                json_decode($existingKey->response_body, true) ?? ['success' => true, 'idempotent_replay' => true],
                $existingKey->response_status ?: 200
            );
        }

        $accepted = 0;
        $conflicts = [];

        DB::transaction(function () use ($validated, &$accepted, &$conflicts) {
            foreach ($validated['changes'] as $change) {
                $entity = $change['entity'];
                $entityId = $change['id'];
                $version = $change['version'];

                $latestChange = DB::table('sync_changes')
                    ->where('entity_type', $entity)
                    ->where('entity_id', $entityId)
                    ->orderByDesc('version')
                    ->first();

                if ($latestChange && $latestChange->device_id !== $validated['device_id'] && $latestChange->version >= $version) {
                    $conflicts[] = [
                        'entity' => $entity,
                        'id' => $entityId,
                        'local_version' => $version,
                        'server_version' => $latestChange->version,
                        'reason' => 'version_conflict',
                    ];
                    continue;
                }

                DB::table('sync_changes')->insert([
                    'id' => (string) Str::uuid(),
                    'madrasah_id' => $validated['madrasah_id'],
                    'entity_type' => $entity,
                    'entity_id' => $entityId,
                    'operation' => $change['operation'],
                    'version' => $version,
                    'device_id' => $validated['device_id'],
                    'payload' => json_encode($change['data'] ?? []),
                    'synced_at' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                $accepted++;
            }
        });

        $responsePayload = [
            'success' => true,
            'batch_id' => $validated['batch_id'],
            'accepted' => $accepted,
            'rejected' => count($conflicts),
            'conflicts' => $conflicts,
            'server_cursor' => now()->toIso8601String(),
        ];

        DB::table('idempotency_keys')->insert([
            'id' => (string) Str::uuid(),
            'key' => $idempotencyKey,
            'request_hash' => $requestHash,
            'response_status' => 200,
            'response_body' => json_encode($responsePayload),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json($responsePayload, 200);
    }

    public function pull(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'madrasah_id' => ['required', 'uuid'],
            'cursor' => ['nullable', 'date'],
        ]);

        $query = DB::table('sync_changes')
            ->where('madrasah_id', $validated['madrasah_id'])
            ->orderBy('created_at');

        if (!empty($validated['cursor'])) {
            $query->where('created_at', '>', $validated['cursor']);
        }

        $changes = $query->limit(200)->get();
        $nextCursor = $changes->last()?->created_at ?? ($validated['cursor'] ?? now()->toIso8601String());

        return response()->json([
            'success' => true,
            'changes' => $changes,
            'server_cursor' => $nextCursor,
        ]);
    }
}
