<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class SyncApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_push_is_idempotent_and_detects_cross_device_conflict(): void
    {
        $madrasahId = (string) Str::uuid();
        $entityId = (string) Str::uuid();
        $batchId = (string) Str::uuid();
        $deviceA = 'device-kepala-001';
        $deviceB = 'device-operator-002';

        $payload = [
            'device_id' => $deviceA,
            'batch_id' => $batchId,
            'madrasah_id' => $madrasahId,
            'changes' => [
                [
                    'entity' => 'employees',
                    'id' => $entityId,
                    'operation' => 'upsert',
                    'version' => 1,
                    'data' => ['name' => 'Ahmad', 'position' => 'Guru'],
                ],
            ],
        ];

        $first = $this->withHeaders([
            'Idempotency-Key' => $batchId,
            'X-Device-Id' => $deviceA,
        ])->postJson('/api/sync/push', $payload);

        $first->assertStatus(200)
            ->assertJsonPath('accepted', 1)
            ->assertJsonPath('rejected', 0);

        // Kirim ulang batch yang sama: harus idempoten (tidak menambah data ganda)
        $replay = $this->withHeaders([
            'Idempotency-Key' => $batchId,
            'X-Device-Id' => $deviceA,
        ])->postJson('/api/sync/push', $payload);

        $replay->assertStatus(200)
            ->assertJsonPath('accepted', 1)
            ->assertJsonPath('rejected', 0);

        // Perangkat lain mengirim versi yang sama: harus terdeteksi konflik
        $conflict = $this->withHeaders([
            'Idempotency-Key' => (string) Str::uuid(),
            'X-Device-Id' => $deviceB,
        ])->postJson('/api/sync/push', [
            'device_id' => $deviceB,
            'batch_id' => (string) Str::uuid(),
            'madrasah_id' => $madrasahId,
            'changes' => [
                [
                    'entity' => 'employees',
                    'id' => $entityId,
                    'operation' => 'upsert',
                    'version' => 1,
                    'data' => ['name' => 'Ahmad', 'position' => 'Wakil Kepala'],
                ],
            ],
        ]);

        $conflict->assertStatus(200)
            ->assertJsonPath('accepted', 0)
            ->assertJsonPath('rejected', 1);
    }
}
