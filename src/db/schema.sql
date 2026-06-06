-- BRAINR PvP Database Schema

-- المستخدمون
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  username VARCHAR(50) UNIQUE NOT NULL,
  brn_balance DECIMAL(18,4) DEFAULT 0,
  total_wins INTEGER DEFAULT 0,
  total_losses INTEGER DEFAULT 0,
  streak_days INTEGER DEFAULT 0,
  last_played DATE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- الأسئلة
CREATE TABLE IF NOT EXISTS questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_en TEXT NOT NULL,
  question_ar TEXT,
  question_fr TEXT,
  question_es TEXT,
  option_a VARCHAR(255) NOT NULL,
  option_b VARCHAR(255) NOT NULL,
  option_c VARCHAR(255) NOT NULL,
  option_d VARCHAR(255) NOT NULL,
  correct_option CHAR(1) NOT NULL,
  category VARCHAR(50),
  difficulty VARCHAR(20) DEFAULT 'medium',
  created_at TIMESTAMP DEFAULT NOW()
);

-- المباريات PvP
CREATE TABLE IF NOT EXISTS matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_a UUID REFERENCES users(id),
  player_b UUID REFERENCES users(id),
  bet_amount DECIMAL(18,4) NOT NULL,
  platform_fee DECIMAL(18,4) NOT NULL,
  winner_id UUID REFERENCES users(id),
  status VARCHAR(20) DEFAULT 'waiting',
  score_a INTEGER DEFAULT 0,
  score_b INTEGER DEFAULT 0,
  started_at TIMESTAMP,
  ended_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- أسئلة كل مباراة
CREATE TABLE IF NOT EXISTS match_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID REFERENCES matches(id),
  question_id UUID REFERENCES questions(id),
  order_num INTEGER NOT NULL
);

-- إجابات اللاعبين
CREATE TABLE IF NOT EXISTS match_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID REFERENCES matches(id),
  player_id UUID REFERENCES users(id),
  question_id UUID REFERENCES questions(id),
  answer CHAR(1),
  is_correct BOOLEAN,
  answered_at TIMESTAMP DEFAULT NOW()
);

-- سجل المعاملات المالية
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  match_id UUID REFERENCES matches(id),
  type VARCHAR(20) NOT NULL,
  amount DECIMAL(18,4) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- أسئلة تجريبية للبداية
INSERT INTO questions 
  (question_en, question_ar, option_a, option_b, option_c, option_d, correct_option, category, difficulty)
VALUES
  ('What is the largest planet?', 'ما أكبر كوكب؟', 'Mars', 'Venus', 'Jupiter', 'Saturn', 'C', 'Science', 'easy'),
  ('Which country has the most lakes?', 'أي دولة لديها أكثر البحيرات؟', 'Brazil', 'Russia', 'Canada', 'USA', 'C', 'Geography', 'medium'),
  ('What does HTTP stand for?', 'ماذا يعني HTTP؟', 'HyperText Transfer Protocol', 'High Tech Transfer', 'HyperText Transmission', 'Hyper Transfer Text', 'A', 'Technology', 'medium'),
  ('In what year did the Berlin Wall fall?', 'في أي عام سقط جدار برلين؟', '1987', '1989', '1991', '1993', 'B', 'History', 'easy'),
  ('What is Pi to 2 decimal places?', 'ما قيمة باي لمنزلتين؟', '3.12', '3.14', '3.16', '3.18', 'B', 'Math', 'easy');
