<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('madrasahs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('nsm', 30)->nullable()->index();
            $table->string('npsn', 30)->nullable()->index();
            $table->string('name');
            $table->text('address')->nullable();
            $table->string('accreditation', 20)->nullable();
            $table->unsignedInteger('version')->default(1);
            $table->string('device_id', 64)->nullable();
            $table->uuid('created_by')->nullable();
            $table->uuid('updated_by')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('employees', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('madrasah_id')->index();
            $table->string('nip', 40)->nullable()->index();
            $table->string('name');
            $table->string('position')->nullable();
            $table->string('employment_status', 50)->nullable();
            $table->unsignedInteger('version')->default(1);
            $table->string('device_id', 64)->nullable();
            $table->uuid('created_by')->nullable();
            $table->uuid('updated_by')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('madrasah_id')->references('id')->on('madrasahs')->cascadeOnDelete();
        });

        Schema::create('siswas', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('madrasah_id')->index();
            $table->string('nis', 40)->nullable()->index();
            $table->string('nisn', 40)->nullable()->index();
            $table->string('name');
            $table->string('gender', 16)->nullable();
            $table->date('birth_date')->nullable();
            $table->string('status', 32)->default('Aktif');
            $table->unsignedInteger('version')->default(1);
            $table->string('device_id', 64)->nullable();
            $table->uuid('created_by')->nullable();
            $table->uuid('updated_by')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('madrasah_id')->references('id')->on('madrasahs')->cascadeOnDelete();
        });

        Schema::create('financial_transactions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('madrasah_id')->index();
            $table->string('transaction_number', 64)->unique();
            $table->date('transaction_date')->index();
            $table->string('type', 16); // income | expense
            $table->decimal('amount', 18, 2);
            $table->text('description')->nullable();
            $table->boolean('is_correction')->default(false);
            $table->uuid('reference_transaction_id')->nullable();
            $table->unsignedInteger('version')->default(1);
            $table->string('device_id', 64)->nullable();
            $table->uuid('created_by')->nullable();
            $table->uuid('updated_by')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('madrasah_id')->references('id')->on('madrasahs')->cascadeOnDelete();
        });

        Schema::create('sync_changes', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('madrasah_id')->index();
            $table->string('entity_type', 64)->index();
            $table->uuid('entity_id')->index();
            $table->string('operation', 24);
            $table->unsignedInteger('version')->default(1);
            $table->string('device_id', 64)->index();
            $table->jsonb('payload')->nullable();
            $table->timestamp('synced_at')->nullable();
            $table->timestamps();
        });

        Schema::create('idempotency_keys', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('key', 128)->unique();
            $table->string('request_hash', 128);
            $table->unsignedSmallInteger('response_status')->default(200);
            $table->jsonb('response_body')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('idempotency_keys');
        Schema::dropIfExists('sync_changes');
        Schema::dropIfExists('financial_transactions');
        Schema::dropIfExists('siswas');
        Schema::dropIfExists('employees');
        Schema::dropIfExists('madrasahs');
    }
};
