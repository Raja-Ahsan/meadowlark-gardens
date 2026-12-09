<?php

use App\Services\EmailService;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('settings')) {
            return;
        }

        $exists = DB::table('settings')
            ->where('key', EmailService::ADMIN_NOTIFICATION_SETTING_KEY)
            ->exists();

        if (! $exists) {
            DB::table('settings')->insert([
                'group' => 'smtp',
                'key' => EmailService::ADMIN_NOTIFICATION_SETTING_KEY,
                'value' => EmailService::DEFAULT_ADMIN_NOTIFICATION_EMAIL,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        if (! Schema::hasTable('email_templates')) {
            return;
        }

        $templateExists = DB::table('email_templates')
            ->where('slug', 'contact_form_admin')
            ->exists();

        if (! $templateExists) {
            DB::table('email_templates')->insert([
                'slug' => 'contact_form_admin',
                'name' => 'Contact Form (Admin)',
                'subject' => 'New contact message: {{subject}}',
                'body' => "A new contact form message has been submitted.\n\nName: {{contact_name}}\nEmail: {{email}}\nSubject: {{subject}}\n\nMessage:\n{{message}}\n\nPlease review it in the admin panel.",
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('settings')) {
            DB::table('settings')
                ->where('key', EmailService::ADMIN_NOTIFICATION_SETTING_KEY)
                ->delete();
        }

        if (Schema::hasTable('email_templates')) {
            DB::table('email_templates')
                ->where('slug', 'contact_form_admin')
                ->delete();
        }
    }
};
