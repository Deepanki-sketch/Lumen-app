
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
  throw new Error('Supabase URL or service key is missing from .env.local');
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

// Replace this with your EXISTING caregiver account's user ID.
const caregiverUserId = '7a07b505-660b-4eae-ace6-d706e21fa17d'

const newEmail = 'lumen.archive.project@gmail.com';

const { data, error } = await supabase.auth.admin.updateUserById(
  caregiverUserId,
  {
    email: newEmail,
    email_confirm: true,
  },
);

if (error) {
  console.error('Email update failed:', error.message);
  process.exit(1);
}

console.log('Caregiver email updated successfully.');
console.log('User ID preserved:', data.user.id);
console.log('New email:', data.user.email);
