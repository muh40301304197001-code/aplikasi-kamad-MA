<?php

use App\Http\Controllers\Api\BackupController;
use App\Http\Controllers\Api\SyncController;
use Illuminate\Support\Facades\Route;

Route::prefix('sync')->group(function () {
    Route::post('/push', [SyncController::class, 'push']);
    Route::get('/pull', [SyncController::class, 'pull']);
});

Route::post('/backup', [BackupController::class, 'store']);
