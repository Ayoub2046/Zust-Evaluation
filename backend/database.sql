-- Zamzam University Student Evaluation System Schema (Fully Normalized)

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop existing tables/types if any (in correct dependency order)
DROP TABLE IF EXISTS activity_logs CASCADE;
DROP TABLE IF EXISTS evaluations CASCADE;
DROP TABLE IF EXISTS students CASCADE;
DROP TABLE IF EXISTS schools CASCADE;
DROP TABLE IF EXISTS information_sources CASCADE;
DROP TABLE IF EXISTS departments CASCADE;
DROP TABLE IF EXISTS faculties CASCADE;
DROP TABLE IF EXISTS users CASCADE;

DROP TYPE IF EXISTS user_role_enum CASCADE;
DROP TYPE IF EXISTS shift_enum CASCADE;
DROP TYPE IF EXISTS status_enum CASCADE;

-- Enums setup
CREATE TYPE user_role_enum AS ENUM ('student', 'admin', 'staff');
CREATE TYPE shift_enum AS ENUM ('full_time', 'part_time');
CREATE TYPE status_enum AS ENUM ('pending', 'reviewed', 'contacted', 'enrolled');

-- 1. Users Table (Local Auth)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    password TEXT,
    full_name TEXT NOT NULL,
    role user_role_enum DEFAULT 'student' NOT NULL,
    is_deleted BOOLEAN DEFAULT false NOT NULL,
    deleted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Schools Table
CREATE TABLE schools (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT UNIQUE NOT NULL,
    is_deleted BOOLEAN DEFAULT false NOT NULL,
    deleted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Faculties Table
CREATE TABLE faculties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT UNIQUE NOT NULL,
    is_deleted BOOLEAN DEFAULT false NOT NULL,
    deleted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Departments Table
CREATE TABLE departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    faculty_id UUID REFERENCES faculties(id) ON DELETE CASCADE NOT NULL,
    is_deleted BOOLEAN DEFAULT false NOT NULL,
    deleted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE (name, faculty_id)
);

-- 5. Information Sources Table
CREATE TABLE information_sources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT UNIQUE NOT NULL,
    is_deleted BOOLEAN DEFAULT false NOT NULL,
    deleted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. Students Table
CREATE TABLE students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    phone_number TEXT UNIQUE NOT NULL,
    school_id UUID REFERENCES schools(id) ON DELETE SET NULL,
    graduation_year INTEGER,
    gender TEXT,
    is_deleted BOOLEAN DEFAULT false NOT NULL,
    deleted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 7. Evaluations Table
CREATE TABLE evaluations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES students(id) ON DELETE CASCADE NOT NULL,
    date_of_visit DATE DEFAULT CURRENT_DATE NOT NULL,
    wants_to_study BOOLEAN DEFAULT true NOT NULL,
    yes_reasons TEXT[] DEFAULT '{}'::TEXT[] NOT NULL,
    no_reasons TEXT[] DEFAULT '{}'::TEXT[] NOT NULL,
    other_reason_text TEXT,
    faculty_id UUID REFERENCES faculties(id) ON DELETE SET NULL,
    department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    study_shift shift_enum DEFAULT 'full_time' NOT NULL,
    source_id UUID REFERENCES information_sources(id) ON DELETE SET NULL,
    comments TEXT,
    status status_enum DEFAULT 'pending' NOT NULL,
    submitted_by UUID REFERENCES users(id) ON DELETE SET NULL,
    is_deleted BOOLEAN DEFAULT false NOT NULL,
    deleted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 8. Activity Logs Table (Audit trail)
CREATE TABLE activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,         -- 'CREATE', 'UPDATE', 'DELETE', 'RESTORE', 'PURGE', 'ROLE_CHANGE', 'IMPORT'
    entity_type TEXT NOT NULL,    -- 'evaluation', 'faculty', 'department', 'user', 'school'
    entity_id UUID NOT NULL,
    details TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Performance Indexes
CREATE INDEX idx_evaluations_student_id ON evaluations(student_id);
CREATE INDEX idx_evaluations_faculty_id ON evaluations(faculty_id);
CREATE INDEX idx_evaluations_department_id ON evaluations(department_id);
CREATE INDEX idx_evaluations_source_id ON evaluations(source_id);
CREATE INDEX idx_evaluations_is_deleted ON evaluations(is_deleted);
CREATE INDEX idx_students_school_id ON students(school_id);
CREATE INDEX idx_students_phone ON students(phone_number);
CREATE INDEX idx_schools_name ON schools(name);
CREATE INDEX idx_faculties_name ON faculties(name);
CREATE INDEX idx_departments_name ON departments(name);
CREATE INDEX idx_information_sources_name ON information_sources(name);
