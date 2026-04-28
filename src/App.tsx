import React, { useState, useEffect } from 'react';
import {
  Heart,
  RefreshCw,
  LayoutGrid,
  Newspaper,
  Bookmark,
  ArrowUpRight,
  Star,
  Zap,
} from 'lucide-react';
import { supabase } from './lib/supabase';
import './App.css';

interface Article {
  id: string;
  title: string;
  link: string;
  source: string;
  summary: string;
  published_at: string;
  is_saved: boolean;
  image_url: string;
}

const App: React.FC = () => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filter, setFilter] = useState<string>('All Sources');

  const loadData = async () => {
    setLoading(true);
    try {
      const { data: articlesData, error: articlesError } = await supabase
        .from('articles')
        .select('*')
        .order('published_at', { ascending: false });

      if (articlesError) {
        console.error('Supabase articles error:', articlesError);
      } else if (articlesData) {
        setArticles(articlesData);
      }

      const { data: savedData, error: savedError } = await supabase
        .from('saved_articles')
        .select('article_id');

      if (savedError) {
        console.error('Supabase saved error:', savedError);
      } else if (savedData) {
        setSavedIds(new Set(savedData.map((s) => s.article_id)));
      }
    } catch (e) {
      console.error('Failed to load articles', e);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    // Instant refresh from DB
    await loadData();
    try {
      // Scrape in background
      fetch('/api/fetch').then(() => loadData());
    } catch (e) {
      console.error(e);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleSave = async (id: string) => {
    const newSaved = new Set(savedIds);
    if (newSaved.has(id)) {
      newSaved.delete(id);
      await supabase.from('saved_articles').delete().eq('article_id', id);
    } else {
      newSaved.add(id);
      await supabase.from('saved_articles').insert({ article_id: id });
    }
    setSavedIds(newSaved);
  };

  const getTimeAgo = (dateStr: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMin = Math.floor((now.getTime() - date.getTime()) / 1000 / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const hours = Math.floor(diffMin / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const filteredArticles = articles.filter((article) => {
    if (!article.image_url) return false;
    
    const url = article.image_url.toLowerCase();
    // NUCLEAR FILTER: Block the specific blue AI wireframe and common reddit fallbacks
    const isPlaceholder = 
      url.includes('placeholder') || 
      url.includes('external-preview.redd.it') ||
      url.includes('default') ||
      url.includes('self') ||
      url.includes('preview.redd.it') ||
      url.includes('677442136019-21780ecad995') || // THAT SPECIFIC BLUE IMAGE ID
      url.includes('unsplash.com/photo-1677442136019') || // Block the whole Unsplash series of that image
      article.image_url.length < 15;
      
    if (isPlaceholder) return false;
        
    if (filter === 'All Sources') return true;
    if (filter === 'Saved') return savedIds.has(article.id);
    return article.source === filter;
  });

  // Count ONLY articles that pass the image filter for badges
  const sourceCounts: Record<string, number> = {};
  filteredArticles.forEach((a) => {
    sourceCounts[a.source] = (sourceCounts[a.source] || 0) + 1;
  });

  const sources = [
    { key: 'All Sources', icon: <LayoutGrid size={16} />, count: filteredArticles.length },
    { key: 'The Rundown', icon: <Newspaper size={16} />, count: sourceCounts['The Rundown'] || 0 },
    { key: "Ben's Bites", icon: <Zap size={16} />, count: sourceCounts["Ben's Bites"] || 0 },
    { key: 'Reddit', icon: <Star size={16} />, count: sourceCounts['Reddit'] || 0 },
  ];

  // Marquee items — duplicate for seamless loop
  const marqueeArticles = articles.slice(0, 10);
  const marqueeItems = [...marqueeArticles, ...marqueeArticles];

  return (
    <div className="app-layout">
      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <img src="/logo.png" alt="Aurora Orbit" className="sidebar-logo" />

        <div className="sidebar-section-label">Main</div>
        <nav className="sidebar-nav">
          <a 
            href="#" 
            className={filter !== 'Saved' ? 'active' : ''}
            onClick={(e) => { e.preventDefault(); setFilter('All Sources'); }}
          >
            <LayoutGrid size={18} /> Dashboard
          </a>
          <a 
            href="#" 
            className={filter === 'Saved' ? 'active' : ''}
            onClick={(e) => { e.preventDefault(); setFilter('Saved'); }}
          >
            <Bookmark size={18} /> Saved Articles
          </a>
        </nav>
      </aside>

      {/* ── Main Content ── */}
      <main className="main-content">
        {/* Header */}
        <header className="page-header">
          <div className="header-top">
            <div>
              <div className="header-subtitle">Intelligence Aggregator</div>
              <h1 className="header-title">The Latest in AI.</h1>
            </div>
            <div className="stats-row">
              <div className="stat-card">
                <div className="stat-value">{filteredArticles.length}</div>
                <div className="stat-label">Articles</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{savedIds.size}</div>
                <div className="stat-label">Saved</div>
              </div>
            </div>
          </div>
        </header>

        {/* Perspective Marquee */}
        {!loading && marqueeArticles.length > 0 && (
          <div className="marquee-wrapper">
            <div className="marquee-track">
              {marqueeItems.map((article, i) => (
                <a
                  key={`marquee-${i}`}
                  href={article.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="marquee-item"
                >
                  <span className="marquee-source">{article.source}</span>
                  {article.title}
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Filter Bar */}
        <div className="filter-bar">
          <div className="filters">
            {sources.map((s) => (
              <button
                key={s.key}
                className={`filter-pill ${filter === s.key ? 'active' : ''}`}
                onClick={() => setFilter(s.key)}
              >
                {s.icon}
                {s.key}
                <span className="filter-count">{s.count}</span>
              </button>
            ))}
          </div>
          <button className="refresh-btn" onClick={handleRefresh}>
            <RefreshCw size={16} className={isRefreshing ? 'spinning' : ''} />
            {isRefreshing ? 'Fetching New...' : 'Refresh Feed'}
          </button>
        </div>

        {/* Articles */}
        {loading ? (
          <div className="loading-container">
            <div className="loader"></div>
            <p className="loading-text">Fetching the latest AI intelligence…</p>
          </div>
        ) : filteredArticles.length === 0 ? (
          <div className="empty-state">
            <h3>No articles found</h3>
            <p>Try selecting a different source filter or save some articles.</p>
          </div>
        ) : (
          <div className="article-grid">
            {filteredArticles.map((article, index) => (
              <div
                key={article.id}
                className={`article-card ${index === 0 ? 'featured' : ''}`}
              >
                <div className="card-image-wrapper">
                  <img
                    src={article.image_url}
                    alt={article.title}
                    className="card-image"
                  />
                </div>
                <div className="card-body">
                  <div className="card-meta">
                    <span className="source-badge">{article.source}</span>
                    <button
                      className={`save-btn ${savedIds.has(article.id) ? 'saved' : ''}`}
                      onClick={() => toggleSave(article.id)}
                      title={savedIds.has(article.id) ? 'Unsave' : 'Save'}
                    >
                      <Heart
                        size={18}
                        fill={savedIds.has(article.id) ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>
                  <h3 className="card-title">{article.title}</h3>
                  <p className="card-summary">{article.summary}</p>
                  <div className="card-footer">
                    <a
                      href={article.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="read-link"
                    >
                      Read Article <ArrowUpRight size={14} />
                    </a>
                    <span className="card-time">{getTimeAgo(article.published_at)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
