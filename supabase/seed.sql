-- ==============================================================================
-- CAMPUS CONNECT - SEED DATA (DEVELOPMENT / INITIAL CONFIGURATION)
-- ==============================================================================

-- 1. SEED COLLEGES
INSERT INTO public.colleges (name, location, city, state, website, is_verified) VALUES
('Vignan''s Institute of Information Technology', 'Duvvada, Visakhapatnam', 'Visakhapatnam', 'Andhra Pradesh', 'https://vignan.org', true),
('Indian Institute of Technology Madras', 'IIT P.O., Chennai', 'Chennai', 'Tamil Nadu', 'https://iitm.ac.in', true),
('Birla Institute of Technology and Science, Pilani', 'Vidya Vihar, Pilani', 'Pilani', 'Rajasthan', 'https://bits-pilani.ac.in', true),
('National Institute of Technology Warangal', 'Warangal', 'Warangal', 'Telangana', 'https://nitw.ac.in', true),
('Delhi Technological University', 'Shahbad Daulatpur, Delhi', 'New Delhi', 'Delhi', 'https://dtu.ac.in', true),
('Vellore Institute of Technology', 'Katpadi, Vellore', 'Vellore', 'Tamil Nadu', 'https://vit.ac.in', true),
('RV College of Engineering', 'Mysore Road, Bengaluru', 'Bengaluru', 'Karnataka', 'https://rvce.edu.in', true),
('College of Engineering, Pune (COEP)', 'Shivajinagar, Pune', 'Pune', 'Maharashtra', 'https://coep.org.in', true)
ON CONFLICT (name) DO NOTHING;

-- 2. SEED DEFAULT SKILLS (as outlined in Step 2 of onboarding)
INSERT INTO public.skills (name) VALUES
('Python'), ('Java'), ('C'), ('C++'), ('JavaScript'), ('TypeScript'),
('React'), ('Node.js'), ('MongoDB'), ('SQL'), ('PostgreSQL'), ('Data Structures'),
('AI'), ('Machine Learning'), ('Deep Learning'), ('Web Development'), ('App Development'),
('Cloud Computing'), ('Cybersecurity'), ('UI/UX'), ('Figma'), ('Git'), ('GitHub'),
('Data Science'), ('Data Analysis'), ('Public Speaking'), ('Leadership'),
('Photography'), ('Video Editing'), ('Content Creation'), ('Digital Marketing'),
('DevOps'), ('Docker'), ('Kubernetes'), ('Blockchain'), ('Rust'), ('Go'), ('Flutter')
ON CONFLICT (name) DO NOTHING;

-- 3. SEED DEFAULT INTERESTS (as outlined in Step 3 of onboarding)
INSERT INTO public.interests (name) VALUES
('Hackathons'), ('Coding'), ('AI/ML'), ('Web Development'), ('Startups'),
('Entrepreneurship'), ('Robotics'), ('Cybersecurity'), ('Design'), ('UI/UX'),
('Music'), ('Dance'), ('Sports'), ('Photography'), ('Gaming'), ('Public Speaking'),
('Research'), ('Business'), ('Finance'), ('Marketing'), ('Volunteering'),
('Open Source'), ('Cloud Architecture'), ('Product Management'), ('Competitive Programming')
ON CONFLICT (name) DO NOTHING;
