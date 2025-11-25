-- Insert sample data (you'll need to replace the UUID with an actual user ID after creating a user)
-- This is just for demonstration purposes

-- Sample profile (replace with actual user ID)
INSERT INTO profiles (id, name, title, bio, email, location, social_links) VALUES
(
  '00000000-0000-0000-0000-000000000000', -- Replace with actual user ID
  'John Doe',
  'Full Stack Developer & UI/UX Designer',
  'Passionate developer with 5+ years of experience creating beautiful and functional web applications. I love turning complex problems into simple, elegant solutions.',
  'john.doe@example.com',
  'San Francisco, CA',
  '{"github": "https://github.com/johndoe", "linkedin": "https://linkedin.com/in/johndoe", "twitter": "https://twitter.com/johndoe"}'
);

-- Sample projects
INSERT INTO projects (user_id, title, description, technologies, featured, order_index) VALUES
(
  '00000000-0000-0000-0000-000000000000',
  'E-commerce Platform',
  'A full-featured e-commerce platform built with React and Node.js, featuring user authentication, payment processing, and admin dashboard.',
  ARRAY['React', 'Node.js', 'PostgreSQL', 'Stripe'],
  true,
  1
),
(
  '00000000-0000-0000-0000-000000000000',
  'Task Management App',
  'A collaborative task management application with real-time updates and team collaboration features.',
  ARRAY['Vue.js', 'Firebase', 'Tailwind CSS'],
  true,
  2
);

-- Sample skills
INSERT INTO skills (user_id, name, category, proficiency, order_index) VALUES
('00000000-0000-0000-0000-000000000000', 'JavaScript', 'Programming', 5, 1),
('00000000-0000-0000-0000-000000000000', 'React', 'Frontend', 5, 2),
('00000000-0000-0000-0000-000000000000', 'Node.js', 'Backend', 4, 3),
('00000000-0000-0000-0000-000000000000', 'PostgreSQL', 'Database', 4, 4),
('00000000-0000-0000-0000-000000000000', 'UI/UX Design', 'Design', 4, 5);

-- Sample experience
INSERT INTO experience (user_id, role, organization, description, start_date, end_date, current, order_index) VALUES
(
  '00000000-0000-0000-0000-000000000000',
  'Senior Full Stack Developer',
  'Tech Innovations Inc.',
  'Led development of multiple web applications, mentored junior developers, and implemented best practices for code quality and performance.',
  '2022-01-01',
  NULL,
  true,
  1
),
(
  '00000000-0000-0000-0000-000000000000',
  'Frontend Developer',
  'Digital Solutions LLC',
  'Developed responsive web applications using React and Vue.js, collaborated with design team to implement pixel-perfect UIs.',
  '2020-06-01',
  '2021-12-31',
  false,
  2
);

-- Sample theme settings
INSERT INTO theme_settings (user_id, primary_color, accent_color, font_family) VALUES
('00000000-0000-0000-0000-000000000000', '#3b82f6', '#10b981', 'Inter');
