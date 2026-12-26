<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class SimkamadRbacSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            'kepala_madrasah' => 'Akses seluruh modul dan persetujuan akhir',
            'wakil_kepala' => 'Akademik, program kerja, dan supervisi',
            'kepala_tu' => 'Administrasi dan persuratan',
            'operator' => 'Pengelolaan data induk sesuai penugasan',
            'bendahara' => 'Keuangan dan anggaran',
            'guru' => 'Pembelajaran dan absensi sesuai hak akses',
            'wali_kelas' => 'Data kelas dan siswa',
            'pengelola_sarpras' => 'Inventaris dan pemeliharaan aset',
        ];

        $permissions = [
            ['dashboard.view', 'dashboard'],
            ['employees.manage', 'employees'],
            ['students.manage', 'students'],
            ['letters.manage', 'letters'],
            ['finance.create', 'finance'],
            ['finance.approve', 'finance'],
            ['assets.manage', 'assets'],
            ['attendance.manage', 'attendance'],
            ['supervision.manage', 'supervision'],
            ['reports.export', 'reports'],
            ['backup.create', 'settings'],
            ['backup.restore', 'settings'],
            ['devices.revoke', 'settings'],
        ];

        $roleIds = [];
        foreach ($roles as $name => $desc) {
            $existing = DB::table('roles')->where('name', $name)->first();
            $id = $existing?->id ?? (string) Str::uuid();
            if (!$existing) {
                DB::table('roles')->insert([
                    'id' => $id,
                    'name' => $name,
                    'description' => $desc,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
            $roleIds[$name] = $id;
        }

        $permissionIds = [];
        foreach ($permissions as [$name, $module]) {
            $existing = DB::table('permissions')->where('name', $name)->first();
            $id = $existing?->id ?? (string) Str::uuid();
            if (!$existing) {
                DB::table('permissions')->insert([
                    'id' => $id,
                    'name' => $name,
                    'module' => $module,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
            $permissionIds[$name] = $id;
        }

        $matrix = [
            'kepala_madrasah' => array_keys($permissionIds),
            'bendahara' => ['dashboard.view', 'finance.create', 'reports.export'],
            'operator' => ['dashboard.view', 'employees.manage', 'students.manage', 'letters.manage', 'backup.create'],
            'pengelola_sarpras' => ['dashboard.view', 'assets.manage', 'reports.export'],
            'guru' => ['dashboard.view', 'attendance.manage'],
            'wali_kelas' => ['dashboard.view', 'students.manage', 'attendance.manage'],
            'kepala_tu' => ['dashboard.view', 'letters.manage', 'employees.manage', 'reports.export'],
            'wakil_kepala' => ['dashboard.view', 'supervision.manage', 'attendance.manage', 'reports.export'],
        ];

        foreach ($matrix as $roleName => $perms) {
            $roleId = $roleIds[$roleName];
            foreach ($perms as $permName) {
                $permId = $permissionIds[$permName];
                DB::table('permission_role')->updateOrInsert([
                    'role_id' => $roleId,
                    'permission_id' => $permId,
                ]);
            }
        }
    }
}
