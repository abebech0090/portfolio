ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS title_am TEXT,
  ADD COLUMN IF NOT EXISTS description_am TEXT,
  ADD COLUMN IF NOT EXISTS project_type_am TEXT;

CREATE TABLE IF NOT EXISTS portfolio_profile (
  id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id = TRUE),
  profile JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO portfolio_profile (id, profile)
VALUES (
  TRUE,
  '{
    "name": "Abebech Tiruye",
    "title": "Full-Stack Developer",
    "email": "abebechtiruye199@gmail.com",
    "phone": "0945510090",
    "gpa": "3.49",
    "university": {"en": "Bule Hora University", "am": "ቡሌ ሆራ ዩኒቨርሲቲ"},
    "degree": {"en": "Bachelor of Science in Information Technology", "am": "የሳይንስ ባችለር በመረጃ ቴክኖሎጂ"},
    "location": {"en": "Ethiopia", "am": "ኢትዮጵያ"},
    "aboutIntro": {
      "en": "I’m an Information Technology graduate from Bule Hora University with a GPA of 3.49. I’m passionate about software engineering and creating practical, user-friendly digital solutions.",
      "am": "ከቡሌ ሆራ ዩኒቨርሲቲ በመረጃ ቴክኖሎጂ የቢ.ኤስ.ሲ. ዲግሪ ያገኘሁ ሲሆን የውጤት አማካይ 3.49 ነው። ለሶፍትዌር ምህንድስና እና ተግባራዊ፣ ለተጠቃሚ ቀላል የዲጂታል መፍትሄዎች ፍላጎት አለኝ።"
    },
    "aboutBody": {
      "en": "I have experience developing frontend and backend applications and collaborating on real-world software projects. I enjoy turning ideas into clear, reliable experiences and continuously learning along the way.",
      "am": "የፊት ገጽታ እና የኋላ ገጽታ መተግበሪያዎችን በማበልጸግ እና በእውነተኛ የሶፍትዌር ፕሮጀክቶች ላይ በትብብር የመስራት ልምድ አለኝ። ሀሳቦችን ወደ ግልጽ እና አስተማማኝ ተሞክሮዎች መቀየርን እወዳለሁ።"
    },
    "skills": {
      "en": ["HTML", "CSS", "JavaScript", "React.js", "Node.js", "Express.js", "PostgreSQL", "REST APIs", "Git & GitHub", "Responsive web design", "Mobile application development"],
      "am": ["HTML", "CSS", "JavaScript", "React.js", "Node.js", "Express.js", "PostgreSQL", "REST APIs", "Git እና GitHub", "ምላሽ ሰጪ የድር ንድፍ", "የሞባይል መተግበሪያ ልማት"]
    },
    "interests": {
      "en": ["Web development", "Mobile application development", "Frontend development", "Backend development", "Database management", "Software engineering", "Team collaboration"],
      "am": ["የድር ልማት", "የሞባይል መተግበሪያ ልማት", "የፊት ገጽታ ልማት", "የኋላ ገጽታ ልማት", "የዳታቤዝ አስተዳደር", "የሶፍትዌር ምህንድስና", "የቡድን ትብብር"]
    }
  }'::jsonb
)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS portfolio_assets (
  asset_key VARCHAR(120) PRIMARY KEY,
  file_name VARCHAR(255) NOT NULL,
  content_type VARCHAR(80) NOT NULL,
  data BYTEA NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS analytics_daily (
  day DATE NOT NULL,
  event_type VARCHAR(32) NOT NULL CHECK (event_type IN ('page_view', 'contact_click')),
  page_path VARCHAR(120) NOT NULL,
  hits BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (day, event_type, page_path)
);

CREATE TABLE IF NOT EXISTS user_sessions (
  sid VARCHAR NOT NULL PRIMARY KEY,
  sess JSON NOT NULL,
  expire TIMESTAMP(6) NOT NULL
);
CREATE INDEX IF NOT EXISTS user_sessions_expire_idx ON user_sessions (expire);
