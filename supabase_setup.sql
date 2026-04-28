-- Aurora Orbit: Articles Table Setup
-- Run this in the Supabase SQL Editor: 
-- https://supabase.com/dashboard/project/soulwsjrdhseshvebajy/sql

-- Create articles table
CREATE TABLE IF NOT EXISTS public.articles (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  link TEXT NOT NULL,
  source TEXT NOT NULL,
  summary TEXT DEFAULT '',
  published_at TIMESTAMPTZ DEFAULT now(),
  is_saved BOOLEAN DEFAULT false,
  image_url TEXT DEFAULT ''
);

-- Enable Row Level Security
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read articles (public dashboard)
CREATE POLICY "Allow public read access" ON public.articles
  FOR SELECT USING (true);

-- Allow authenticated or anon inserts (for the fetch script)
CREATE POLICY "Allow anon insert" ON public.articles
  FOR INSERT WITH CHECK (true);

-- Allow anon updates (for saving articles)
CREATE POLICY "Allow anon update" ON public.articles
  FOR UPDATE USING (true);

-- Create saved_articles table for per-user saves
CREATE TABLE IF NOT EXISTS public.saved_articles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  article_id TEXT REFERENCES public.articles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(article_id)
);

ALTER TABLE public.saved_articles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read saved" ON public.saved_articles
  FOR SELECT USING (true);

CREATE POLICY "Allow anon insert saved" ON public.saved_articles
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow anon delete saved" ON public.saved_articles
  FOR DELETE USING (true);
