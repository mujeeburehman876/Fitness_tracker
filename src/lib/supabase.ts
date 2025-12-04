import { createClient } from '@supabase/supabase-js';


// Initialize database client
const supabaseUrl = 'https://sutueitaqccendlxqyeg.databasepad.com';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6ImJhNmQyMzQ1LTFmNGQtNDVkOC1hNGU3LWVlYTk1NDE1NGViOCJ9.eyJwcm9qZWN0SWQiOiJzdXR1ZWl0YXFjY2VuZGx4cXllZyIsInJvbGUiOiJhbm9uIiwiaWF0IjoxNzY1MTI1MjQ3LCJleHAiOjIwODA0ODUyNDcsImlzcyI6ImZhbW91cy5kYXRhYmFzZXBhZCIsImF1ZCI6ImZhbW91cy5jbGllbnRzIn0.WiFU85iQTvOV_HHrtfvGHaP_4mDiArpS2hydXS3qTU0';
const supabase = createClient(supabaseUrl, supabaseKey);


export { supabase };