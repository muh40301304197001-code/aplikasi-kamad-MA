<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class EnsureDeviceIsAuthorized
{
    public function handle(Request $request, Closure $next): Response
    {
        $deviceId = $request->header('X-Device-Id') ?? $request->input('device_id');

        if (!$deviceId) {
            return response()->json([
                'success' => false,
                'message' => 'Identitas perangkat (X-Device-Id) wajib disertakan.',
            ], 422);
        }

        $device = DB::table('user_devices')
            ->where('device_uuid', $deviceId)
            ->first();

        if ($device && (bool) $device->is_revoked) {
            return response()->json([
                'success' => false,
                'message' => 'Akses perangkat ini telah dicabut.',
            ], 403);
        }

        return $next($request);
    }
}
